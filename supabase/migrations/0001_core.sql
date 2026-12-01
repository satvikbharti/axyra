create extension if not exists "pgcrypto";
create type member_role as enum ('owner','admin','agent','viewer');
create type ticket_status as enum ('open','in_progress','waiting_customer','resolved','closed');
create type ticket_priority as enum ('low','medium','high','urgent');

create table organizations (id uuid primary key default gen_random_uuid(), name text not null, created_at timestamptz not null default now());
create table profiles (id uuid primary key references auth.users on delete cascade, full_name text, created_at timestamptz not null default now());
create table memberships (
  org_id uuid not null references organizations on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role member_role not null default 'agent',
  primary key (org_id, user_id));
create index on memberships (user_id);
create table customers (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references organizations on delete cascade,
  name text not null, email text not null, created_at timestamptz not null default now(), unique (org_id, email));
create sequence ticket_number_seq;
create table tickets (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references organizations on delete cascade,
  number bigint not null default nextval('ticket_number_seq'),
  customer_id uuid not null references customers, subject text not null, description text,
  status ticket_status not null default 'open', priority ticket_priority not null default 'medium',
  category text, assignee_id uuid references auth.users,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on tickets (org_id, status, updated_at desc);
create table messages (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references organizations on delete cascade,
  ticket_id uuid not null references tickets on delete cascade, author_id uuid references auth.users,
  body text not null, is_internal boolean not null default false, created_at timestamptz not null default now());
create index on messages (ticket_id, created_at);

-- Tenant helpers (security definer avoids recursive RLS on memberships)
create function is_member(o uuid) returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from memberships where org_id = o and user_id = auth.uid()) $$;
create function can_write(o uuid) returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from memberships where org_id = o and user_id = auth.uid() and role in ('owner','admin','agent')) $$;

alter table organizations enable row level security;
alter table profiles enable row level security;
alter table memberships enable row level security;
alter table customers enable row level security;
alter table tickets enable row level security;
alter table messages enable row level security;

create policy org_read on organizations for select using (is_member(id));
create policy profile_self on profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy mem_read on memberships for select using (is_member(org_id));
create policy cust_read on customers for select using (is_member(org_id));
create policy cust_write on customers for all using (can_write(org_id)) with check (can_write(org_id));
create policy tkt_read on tickets for select using (is_member(org_id));
create policy tkt_write on tickets for all using (can_write(org_id)) with check (can_write(org_id));
create policy msg_read on messages for select using (is_member(org_id));
create policy msg_write on messages for all using (can_write(org_id)) with check (can_write(org_id));

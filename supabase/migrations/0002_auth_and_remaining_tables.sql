-- Profile row on signup
create function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name'); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- Atomic org + owner creation (the only way a user becomes an owner)
create function create_organization(org_name text) returns uuid language plpgsql security definer set search_path = public as $$
declare o uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into organizations (name) values (trim(org_name)) returning id into o;
  insert into memberships (org_id, user_id, role) values (o, auth.uid(), 'owner');
  return o;
end $$;
revoke all on function create_organization(text) from public, anon;
grant execute on function create_organization(text) to authenticated;

create function is_admin(o uuid) returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from memberships where org_id = o and user_id = auth.uid() and role in ('owner','admin')) $$;

create table ai_analyses (id uuid primary key default gen_random_uuid(), org_id uuid not null references organizations on delete cascade,
  ticket_id uuid not null references tickets on delete cascade, category text, priority ticket_priority, sentiment text check (sentiment in ('positive','neutral','negative')),
  summary text, suggested_reply text, model text, created_at timestamptz not null default now());
create table automation_rules (id uuid primary key default gen_random_uuid(), org_id uuid not null references organizations on delete cascade,
  name text not null, trigger text not null, conditions jsonb not null default '[]', actions jsonb not null default '[]',
  enabled boolean not null default true, created_at timestamptz not null default now());
create table automation_runs (id uuid primary key default gen_random_uuid(), org_id uuid not null references organizations on delete cascade,
  rule_id uuid not null references automation_rules on delete cascade, ticket_id uuid references tickets on delete set null,
  idempotency_key text not null, status text not null default 'pending' check (status in ('pending','success','failed')),
  attempts int not null default 0, error text, created_at timestamptz not null default now(), unique (rule_id, idempotency_key));
create table knowledge_articles (id uuid primary key default gen_random_uuid(), org_id uuid not null references organizations on delete cascade,
  title text not null, body text not null, published boolean not null default false,
  search tsvector generated always as (to_tsvector('english', title || ' ' || body)) stored, created_at timestamptz not null default now());
create index on knowledge_articles using gin (search);
create table attachments (id uuid primary key default gen_random_uuid(), org_id uuid not null references organizations on delete cascade,
  message_id uuid not null references messages on delete cascade, storage_path text not null, file_name text not null, size_bytes bigint not null, created_at timestamptz not null default now());
create table notifications (id uuid primary key default gen_random_uuid(), org_id uuid not null references organizations on delete cascade,
  user_id uuid not null references auth.users on delete cascade, title text not null, body text, read_at timestamptz, created_at timestamptz not null default now());
create table audit_logs (id uuid primary key default gen_random_uuid(), org_id uuid not null references organizations on delete cascade,
  actor_id uuid references auth.users, action text not null, entity text, entity_id uuid, meta jsonb, created_at timestamptz not null default now());
create table integrations (id uuid primary key default gen_random_uuid(), org_id uuid not null references organizations on delete cascade,
  provider text not null, config jsonb not null default '{}', created_at timestamptz not null default now(), unique (org_id, provider));
create table ticket_events (id uuid primary key default gen_random_uuid(), org_id uuid not null references organizations on delete cascade,
  ticket_id uuid not null references tickets on delete cascade, actor_id uuid references auth.users, type text not null, data jsonb, created_at timestamptz not null default now());

create index on ai_analyses (ticket_id); create index on automation_runs (org_id, created_at desc);
create index on notifications (user_id, read_at); create index on audit_logs (org_id, created_at desc); create index on ticket_events (ticket_id, created_at);

do $$ declare t text; begin
  foreach t in array array['ai_analyses','automation_rules','automation_runs','knowledge_articles','attachments','notifications','audit_logs','integrations','ticket_events'] loop
    execute format('alter table %I enable row level security', t);
  end loop;
  -- members read; agents write operational data
  foreach t in array array['ai_analyses','knowledge_articles','attachments','ticket_events'] loop
    execute format('create policy %I on %I for select using (is_member(org_id))', t||'_read', t);
    execute format('create policy %I on %I for all using (can_write(org_id)) with check (can_write(org_id))', t||'_write', t);
  end loop;
  -- admins manage config; runs and audit logs are read-only to users (written by service role from jobs)
  foreach t in array array['automation_rules','integrations'] loop
    execute format('create policy %I on %I for select using (is_member(org_id))', t||'_read', t);
    execute format('create policy %I on %I for all using (is_admin(org_id)) with check (is_admin(org_id))', t||'_write', t);
  end loop;
  create policy runs_read on automation_runs for select using (is_member(org_id));
  create policy audit_read on audit_logs for select using (is_admin(org_id));
  create policy notif_own on notifications for all using (user_id = auth.uid() and is_member(org_id)) with check (user_id = auth.uid() and is_member(org_id));
end $$;

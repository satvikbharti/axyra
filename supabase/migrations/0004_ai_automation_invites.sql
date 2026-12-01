alter table tickets add column first_response_at timestamptz, add column resolved_at timestamptz;
alter table ai_analyses add column details jsonb;

create function set_first_response() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not new.is_internal and new.author_id is not null then
    update tickets set first_response_at = now() where id = new.ticket_id and first_response_at is null;
  end if;
  return new;
end $$;
create trigger messages_first_response after insert on messages for each row execute function set_first_response();

create function set_resolved_at() returns trigger language plpgsql as $$
begin
  if new.status in ('resolved','closed') and old.status not in ('resolved','closed') then new.resolved_at := now();
  elsif new.status not in ('resolved','closed') then new.resolved_at := null; end if;
  return new;
end $$;
create trigger tickets_resolved before update on tickets for each row execute function set_resolved_at();

create policy org_admin_update on organizations for update using (is_admin(id)) with check (is_admin(id));
create policy mem_admin_update on memberships for update using (is_admin(org_id) and role <> 'owner') with check (is_admin(org_id) and role <> 'owner');

create table invitations (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references organizations on delete cascade,
  email text not null, role member_role not null check (role in ('admin','agent','viewer')),
  token_hash text not null unique, invited_by uuid references auth.users,
  expires_at timestamptz not null default now() + interval '7 days', accepted_at timestamptz, created_at timestamptz not null default now());
alter table invitations enable row level security;
create policy inv_admin on invitations for all using (is_admin(org_id)) with check (is_admin(org_id));

create function accept_invitation(raw_token text) returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare inv invitations; mail text;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select email into mail from auth.users where id = auth.uid();
  select * into inv from invitations where token_hash = encode(digest(raw_token, 'sha256'), 'hex') and accepted_at is null and expires_at > now();
  if not found or lower(inv.email) <> lower(mail) then raise exception 'invalid invitation'; end if;
  insert into memberships (org_id, user_id, role) values (inv.org_id, auth.uid(), inv.role) on conflict do nothing;
  update invitations set accepted_at = now() where id = inv.id;
  return inv.org_id;
end $$;
revoke all on function accept_invitation(text) from public, anon;
grant execute on function accept_invitation(text) to authenticated;

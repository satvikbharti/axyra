-- Members can see profiles of people in their orgs (names in conversations, assignee picker)
create function shares_org(u uuid) returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from memberships a join memberships b on a.org_id = b.org_id where a.user_id = auth.uid() and b.user_id = u) $$;
create policy profile_teammates on profiles for select using (shares_org(id));

-- Assignees must belong to the ticket's org
create function check_assignee() returns trigger language plpgsql as $$
begin
  if new.assignee_id is not null and not exists (select 1 from memberships where org_id = new.org_id and user_id = new.assignee_id) then
    raise exception 'assignee is not a member of this organization';
  end if;
  return new;
end $$;
create trigger tickets_assignee before insert or update on tickets for each row execute function check_assignee();

alter publication supabase_realtime add table messages;

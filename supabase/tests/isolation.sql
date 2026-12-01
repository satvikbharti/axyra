-- Run in the Supabase SQL editor. Creates two users/orgs, asserts isolation, then ROLLS BACK. Any "FAIL" means a real bug.
begin;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a1', 'a@test.dev'), ('00000000-0000-0000-0000-0000000000b1', 'b@test.dev');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
set local role authenticated;
select set_config('t.org_a', create_organization('Org A')::text, true);
insert into customers (org_id, name, email) values (current_setting('t.org_a')::uuid, 'Cust A', 'c@a.co');
reset role;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
set local role authenticated;
select set_config('t.org_b', create_organization('Org B')::text, true);
do $$ begin
  if (select count(*) from organizations) <> 1 then raise exception 'FAIL: B can see % orgs', (select count(*) from organizations); end if;
  if (select count(*) from customers) <> 0 then raise exception 'FAIL: B can read A customers'; end if;
  if (select count(*) from memberships) <> 1 then raise exception 'FAIL: B can read A memberships'; end if;
  begin
    insert into customers (org_id, name, email) values (current_setting('t.org_a')::uuid, 'x', 'x@x.co');
    raise exception 'FAIL: B inserted into org A';
  exception when sqlstate '42501' then null; end;
  begin
    insert into memberships (org_id, user_id, role) values (current_setting('t.org_a')::uuid, '00000000-0000-0000-0000-0000000000b1', 'owner');
    raise exception 'FAIL: B self-joined org A';
  exception when sqlstate '42501' then null; end;
  raise notice 'PASS: organization isolation holds';
end $$;
reset role;
rollback;

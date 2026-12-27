-- Run once in a new, dedicated ROLLONI Supabase project.
begin;
create table public.rolloni_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table public.rolloni_content (
  id text primary key check (id = 'site'),
  payload jsonb check (payload is null or (jsonb_typeof(payload) = 'object' and payload->>'schema' = '1' and octet_length(payload::text) <= 5000000)),
  revision bigint not null default 0 check (revision >= 0)
);
insert into public.rolloni_content (id) values ('site');
alter table public.rolloni_admins enable row level security;
alter table public.rolloni_content enable row level security;
revoke all on public.rolloni_admins, public.rolloni_content from anon, authenticated;
grant select on public.rolloni_admins to authenticated;
grant select on public.rolloni_content to anon, authenticated;
grant update (payload, revision) on public.rolloni_content to authenticated;
create policy rolloni_admin_self on public.rolloni_admins for select to authenticated using (user_id = (select auth.uid()));
create policy rolloni_content_read on public.rolloni_content for select to anon, authenticated using (true);
create policy rolloni_content_write on public.rolloni_content for update to authenticated
using (exists (select 1 from public.rolloni_admins where user_id = (select auth.uid())))
with check (exists (select 1 from public.rolloni_admins where user_id = (select auth.uid())));
create function public.rolloni_check_revision() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.revision <> old.revision + 1 then raise exception 'Revision must increment by one'; end if;
  return new;
end;
$$;
create trigger rolloni_revision before update on public.rolloni_content for each row execute function public.rolloni_check_revision();
commit;
-- AFTER creating and confirming your own administrator in Auth > Users:
-- insert into public.rolloni_admins(user_id) values ('REPLACE_WITH_AUTH_USER_UUID');

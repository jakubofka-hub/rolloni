-- Run once in Supabase SQL Editor. No changes to existing catalog tables.
begin;
create table if not exists public.rolloni_translation_usage (
  month date primary key,
  used integer not null check (used between 0 and 450000)
);
create table if not exists public.rolloni_translation_cache (
  id text primary key check (length(id)=64),
  translation text not null check (length(translation) between 1 and 4000)
);
alter table public.rolloni_translation_usage enable row level security;
alter table public.rolloni_translation_cache enable row level security;
revoke all on public.rolloni_translation_usage,public.rolloni_translation_cache from public,anon,authenticated;
grant select,insert,update on public.rolloni_translation_usage,public.rolloni_translation_cache to service_role;
create or replace function public.rolloni_reserve_translation(p_chars integer)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare m date := date_trunc('month',now() at time zone 'America/Los_Angeles')::date;
total integer;
begin
  if p_chars is null or p_chars < 1 or p_chars > 5000 then raise exception 'invalid translation count'; end if;
  insert into public.rolloni_translation_usage as u(month,used) values(m,p_chars)
  on conflict(month) do update set used=u.used+excluded.used
    where u.used+excluded.used<=450000
  returning used into total;
  if total is null then return -1; end if;
  return total;
end;
$$;
revoke all on function public.rolloni_reserve_translation(integer) from public,anon,authenticated;
grant execute on function public.rolloni_reserve_translation(integer) to service_role;
commit;

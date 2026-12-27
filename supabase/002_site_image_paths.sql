-- Apply once to the ROLLONI project. Reject embedded image data and external image URLs.
begin;
create function public.rolloni_is_site_image(path text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(path = '' or (length(path) <= 512 and path ~* '^(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_.-]+[.](webp|png|jpe?g)$' and strpos(path, '..') = 0), false);
$$;
create function public.rolloni_images_are_paths(doc jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select doc is null or (
    doc::text !~* 'data:[[:space:]]*image/'
    and coalesce(public.rolloni_is_site_image(doc->'settings'->>'logo'), false)
    and not exists (
      select 1 from jsonb_array_elements(doc->'products') p where not public.rolloni_is_site_image(p->>'image')
    )
    and not exists (
      select 1 from jsonb_array_elements(doc->'banners') b where not public.rolloni_is_site_image(b->>'image')
    )
  );
$$;
alter table public.rolloni_content add constraint rolloni_site_images_only
check (public.rolloni_images_are_paths(payload));
commit;

begin;

create table public.shipping_product_profiles (
  product_id uuid primary key references public.products(id) on delete cascade,
  size_mm integer[] not null,
  weight_g integer not null check (weight_g > 0),
  ships_alone boolean not null default false,
  is_active boolean not null default true,
  constraint shipping_product_size check (
    array_ndims(size_mm) = 1 and array_lower(size_mm, 1) = 1 and cardinality(size_mm) = 3
    and array_position(size_mm, null) is null and 1 <= all(size_mm) and 1000 >= all(size_mm)
  )
);

create table public.shipping_boxes (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(btrim(name)) between 1 and 120),
  inside_mm integer[] not null,
  outside_mm integer[] not null,
  tare_g integer not null check (tare_g > 0),
  max_gross_g integer not null check (max_gross_g > tare_g),
  is_active boolean not null default true,
  constraint shipping_box_inside check (
    array_ndims(inside_mm) = 1 and array_lower(inside_mm, 1) = 1 and cardinality(inside_mm) = 3
    and array_position(inside_mm, null) is null and 1 <= all(inside_mm) and 1000 >= all(inside_mm)
  ),
  constraint shipping_box_outside check (
    array_ndims(outside_mm) = 1 and array_lower(outside_mm, 1) = 1 and cardinality(outside_mm) = 3
    and array_position(outside_mm, null) is null and 1 <= all(outside_mm) and 1000 >= all(outside_mm)
  ),
  constraint shipping_box_fit check (
    inside_mm[1] <= outside_mm[1] and inside_mm[2] <= outside_mm[2] and inside_mm[3] <= outside_mm[3]
  )
);

alter table public.shipping_product_profiles enable row level security;
alter table public.shipping_boxes enable row level security;
revoke all on public.shipping_product_profiles, public.shipping_boxes from public, anon, authenticated, service_role;
grant select, insert, update on public.shipping_product_profiles, public.shipping_boxes to authenticated;
grant select on public.shipping_product_profiles, public.shipping_boxes to service_role;
grant select (id, category_slug, status, is_active, stock, cultural_approval_status) on public.products to service_role;
grant select (slug, is_active) on public.categories to service_role;

create policy shipping_product_profiles_admin on public.shipping_product_profiles
  for all to authenticated using ((select private.has_role('admin')))
  with check ((select private.has_role('admin')));
create policy shipping_boxes_admin on public.shipping_boxes
  for all to authenticated using ((select private.has_role('admin')))
  with check ((select private.has_role('admin')));

create function public.get_shipping_packing(product_ids uuid[])
returns jsonb
language sql stable security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'products', coalesce((
      select jsonb_object_agg(s.product_id, jsonb_build_object(
        'sizeMm', s.size_mm, 'weightG', s.weight_g, 'shipsAlone', s.ships_alone))
      from public.shipping_product_profiles s
      join public.products p on p.id = s.product_id
      join public.categories c on c.slug = p.category_slug and c.is_active
      where s.product_id = any(product_ids) and s.is_active
        and p.status = 'published' and p.is_active and p.stock > 0
        and p.cultural_approval_status = 'approved'
    ), '{}'::jsonb),
    'boxes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'insideMm', b.inside_mm, 'outsideMm', b.outside_mm,
        'tareG', b.tare_g, 'maxGrossG', b.max_gross_g) order by b.id)
      from public.shipping_boxes b where b.is_active
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.get_shipping_packing(uuid[]) from public, anon, authenticated;
grant execute on function public.get_shipping_packing(uuid[]) to service_role;

commit;

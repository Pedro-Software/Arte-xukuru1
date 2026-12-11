-- Os operadores podem consultar todos os produtos na tabela administrativa.
-- A vitrine aplica o mesmo filtro de publicação para qualquer sessão.
create or replace view public.public_products with (security_invoker=true) as
select p.id, p.legacy_id, p.slug, p.title, p.description, p.short_description, p.category_slug,
  c.name as category_name, p.price, p.stock, p.featured, p.artisan, p.village, p.materials,
  p.dimensions, p.weight, p.image_alt, p.sort_order
from public.products p
join public.categories c on c.slug = p.category_slug and c.is_active
where p.status = 'published'
  and p.is_active
  and p.stock > 0
  and p.cultural_approval_status = 'approved';

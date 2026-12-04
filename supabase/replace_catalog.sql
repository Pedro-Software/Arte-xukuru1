-- SUBSTITUIÇÃO DO CATÁLOGO EXISTENTE — executar manualmente no projeto correto.
-- A aplicação usa o Supabase compartilhado: confira o projeto antes de executar.
-- Preencha abaixo o e-mail de uma conta ADMIN ativa do painel.
-- Executar este arquivo confirma a publicação dos seis produtos e fotos fornecidos.
-- Quantidades são TESTES autorizados pelo responsável, não inventário comercial.
-- A transação preserva UUIDs por slug, arquiva outros itens sem apagar históricos
-- e publica os seis cadastros. Não altera credenciais, RLS ou perfis de frete.
-- Execute uma vez. Reexecutar repõe preços e estoques de teste deste arquivo.
begin;
select set_config('app.catalog_admin_email', 'PREENCHA_EMAIL_DO_ADMIN', true);

do $$
declare
  catalog_admin uuid;
begin
  select u.id into catalog_admin
  from auth.users u join public.admin_users a on a.user_id=u.id
  where lower(u.email)=lower(current_setting('app.catalog_admin_email'))
    and a.role='admin' and a.is_active;
  if catalog_admin is null then
    raise exception 'Preencha o e-mail de um administrador ativo do painel. Nenhum dado foi alterado.';
  end if;
  perform set_config('request.jwt.claim.sub', catalog_admin::text, true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub',catalog_admin,'role','authenticated')::text, true);
end $$;

-- O painel pode ter recriado os slugs a partir dos títulos antigos.
-- Normalizar pela identidade legada preserva o UUID usado pela sacola/frete.
-- Se houver outro registro com o slug de destino, a transação falha sem mudanças.
update public.products
set slug=case legacy_id when 5 then 'pomada-jeti-radya' when 3 then 'sabonete-de-aroeira' end
where legacy_id in (3,5)
  and slug is distinct from case legacy_id when 5 then 'pomada-jeti-radya' when 3 then 'sabonete-de-aroeira' end;

insert into public.categories(slug,name,description,sort_order,is_active) values
 ('cuidados-pessoais','Cuidados pessoais','Produtos de cuidado pessoal do catálogo Arte Xukuru.',1,true)
on conflict(slug) do update set name=excluded.name, is_active=true;

insert into public.products(legacy_id,slug,title,description,short_description,category_slug,price,stock,featured,materials,dimensions,weight,image_alt,legacy_image_url,sort_order,status,cultural_approval_status)
values
 (5,'pomada-jeti-radya','Pomada — 80 g','Pomada em pote com 80 g de conteúdo.','Pomada em pote com 80 g de conteúdo.','cuidados-pessoais',35,8,true,'Composição não informada','Não informadas','80 g de conteúdo, sem embalagem','Dois potes de pomada sobre uma folha verde','imgs/Pomada.jpeg',1,'draft','pending'),
 (null,'oleo-de-canelinha','Óleo de canelinha — 5 ml','Óleo de canelinha em frasco de 5 ml.','Óleo de canelinha em frasco de 5 ml.','cuidados-pessoais',60,6,true,'Composição não informada','Não informadas','Não informado','Dois frascos de óleo de canelinha sobre folhas e uma pedra','imgs/oleo_canelinha.jpeg',2,'draft','pending'),
 (null,'hidrolato-de-canelinha','Hidrolato — 100 ml','Hidrolato de canelinha em frasco com válvula spray, com 100 ml de conteúdo.','Hidrolato de canelinha em frasco com válvula spray, com 100 ml de conteúdo.','cuidados-pessoais',35,9,true,'Composição não informada','Não informadas','Não informado','Frascos de hidrolato de canelinha com válvula spray entre folhas','imgs/hidrolato.jpeg',3,'draft','pending'),
 (null,'po-de-jua','Pó de juá — 20 g','Pó de juá em pote com 20 g de conteúdo.','Pó de juá em pote com 20 g de conteúdo.','cuidados-pessoais',20,7,false,'Composição não informada','Não informadas','20 g de conteúdo, sem embalagem','Potes de pó de juá entre flores amarelas','imgs/po_de_jua.jpeg',4,'draft','pending'),
 (null,'protetor-labial','Protetor labial — 3 g','Protetor labial em pote com 3 g de conteúdo.','Protetor labial em pote com 3 g de conteúdo.','cuidados-pessoais',10,11,false,'Composição não informada','Não informadas','3 g de conteúdo, sem embalagem','Dois potes abertos de protetor labial sobre folhas verdes','imgs/protetor_labial.jpeg',5,'draft','pending'),
 (3,'sabonete-de-aroeira','Sabonete de aroeira — 100 g','Sabonete de aroeira em barra com 100 g de conteúdo.','Sabonete de aroeira em barra com 100 g de conteúdo.','cuidados-pessoais',15,5,false,'Composição não informada','Não informadas','100 g de conteúdo, sem embalagem','Barra de sabonete de aroeira com rótulo entre flores amarelas','imgs/sabonete_de_aroeira.jpeg',6,'draft','pending')
on conflict(slug) do update set
 title=excluded.title,
 description=excluded.description,
 short_description=excluded.short_description,
 category_slug=excluded.category_slug,
 price=excluded.price,
 stock=excluded.stock,
 featured=excluded.featured,
 materials=excluded.materials,
 dimensions=excluded.dimensions,
 weight=excluded.weight,
 image_alt=excluded.image_alt,
 legacy_image_url=excluded.legacy_image_url,
 sort_order=excluded.sort_order,
 status=excluded.status,
 is_active=true;

update public.products set status='archived', is_active=false
where slug not in (
 'pomada-jeti-radya',
 'oleo-de-canelinha',
 'hidrolato-de-canelinha',
 'po-de-jua',
 'protetor-labial',
 'sabonete-de-aroeira'
);

update public.products set
 status='published', is_active=true,
 cultural_approval_status='approved',
 cultural_approved_by=auth.uid(), cultural_approved_at=now(),
 cultural_approval_reference='Catálogo de seis produtos e fotos fornecidos pelo responsável em 03/12/2026',
 cultural_approval_notes='Substituição solicitada pelo responsável. Estoques provisórios de teste entre 5 e 11; confirmar antes das vendas.'
where slug in (
 'pomada-jeti-radya',
 'oleo-de-canelinha',
 'hidrolato-de-canelinha',
 'po-de-jua',
 'protetor-labial',
 'sabonete-de-aroeira'
);

commit;

select id, slug, title, price, stock, status from public.products
where status='published' and is_active order by sort_order;

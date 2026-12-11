-- Seis produtos enviados para o catálogo. Estoques de TESTE entre 5 e 11.
-- Seeds aditivos: não substituem edições nem publicam automaticamente.
insert into public.categories(slug,name,description,sort_order,is_active) values
 ('cuidados-pessoais','Cuidados pessoais','Produtos de cuidado pessoal do catálogo Arte Xukuru.',1,true)
on conflict do nothing;

insert into public.products(legacy_id,slug,title,description,short_description,category_slug,price,stock,featured,materials,dimensions,weight,image_alt,legacy_image_url,sort_order,status,cultural_approval_status)
values
 (5,'pomada-jeti-radya','Pomada — 80 g','Pomada em pote com 80 g de conteúdo.','Pomada em pote com 80 g de conteúdo.','cuidados-pessoais',35,8,true,'Composição não informada','Não informadas','80 g de conteúdo, sem embalagem','Dois potes de pomada sobre uma folha verde','imgs/Pomada.jpeg',1,'draft','pending'),
 (null,'oleo-de-canelinha','Óleo de canelinha — 5 ml','Óleo de canelinha em frasco de 5 ml.','Óleo de canelinha em frasco de 5 ml.','cuidados-pessoais',60,6,true,'Composição não informada','Não informadas','Não informado','Dois frascos de óleo de canelinha sobre folhas e uma pedra','imgs/oleo_canelinha.jpeg',2,'draft','pending'),
 (null,'hidrolato-de-canelinha','Hidrolato — 100 ml','Hidrolato de canelinha em frasco com válvula spray, com 100 ml de conteúdo.','Hidrolato de canelinha em frasco com válvula spray, com 100 ml de conteúdo.','cuidados-pessoais',35,9,true,'Composição não informada','Não informadas','Não informado','Frascos de hidrolato de canelinha com válvula spray entre folhas','imgs/hidrolato.jpeg',3,'draft','pending'),
 (null,'po-de-jua','Pó de juá — 20 g','Pó de juá em pote com 20 g de conteúdo.','Pó de juá em pote com 20 g de conteúdo.','cuidados-pessoais',20,7,false,'Composição não informada','Não informadas','20 g de conteúdo, sem embalagem','Potes de pó de juá entre flores amarelas','imgs/po_de_jua.jpeg',4,'draft','pending'),
 (null,'protetor-labial','Protetor labial — 3 g','Protetor labial em pote com 3 g de conteúdo.','Protetor labial em pote com 3 g de conteúdo.','cuidados-pessoais',10,11,false,'Composição não informada','Não informadas','3 g de conteúdo, sem embalagem','Dois potes abertos de protetor labial sobre folhas verdes','imgs/protetor_labial.jpeg',5,'draft','pending'),
 (3,'sabonete-de-aroeira','Sabonete de aroeira — 100 g','Sabonete de aroeira em barra com 100 g de conteúdo.','Sabonete de aroeira em barra com 100 g de conteúdo.','cuidados-pessoais',15,5,false,'Composição não informada','Não informadas','100 g de conteúdo, sem embalagem','Barra de sabonete de aroeira com rótulo entre flores amarelas','imgs/sabonete_de_aroeira.jpeg',6,'draft','pending')
on conflict do nothing;

insert into public.site_pages(slug,title,seo_title,seo_description) values
 ('home','Início','Arte Xukuru do Ororubá','Vitrine cultural em implantação.'),
 ('catalog','Catálogo','Catálogo | Arte Xukuru do Ororubá','Produtos com informações e autorização em validação.'),
 ('cart','Sacola','Sacola demonstrativa | Arte Xukuru do Ororubá','Esta sacola é demonstrativa e não realiza pagamentos.'),
 ('about','Sobre','Sobre | Arte Xukuru do Ororubá','Informações institucionais em revisão.'),
 ('history','História','História | Arte Xukuru do Ororubá','Conteúdo cultural sujeito a validação pelos representantes autorizados.')
on conflict(slug) do nothing;

-- Os textos atuais ficam disponíveis no draft para revisão. Nada é publicado automaticamente.
with section_seed(page_slug,section_key,section_type,sort_order,fields) as (values
 ('home','home.hero','hero',10,jsonb_build_object(
  'home.hero.tag','🌿 Serra do Ororubá · Pesqueira, PE',
  'home.hero.title.prefix','Arte Indígena Viva do','home.hero.title.name','Povo Xukuru',
  'home.hero.description','Peças únicas criadas nas aldeias da Serra do Ororubá — cerâmica, trançados, biojoias e muito mais. Cada compra fortalece diretamente as famílias artesãs e a soberania cultural do povo Xukuru do Nordeste brasileiro.',
  'home.hero.catalog_cta','🛒 Explorar Catálogo','home.hero.history_cta','📖 Nossa História',
  'home.hero.image','')),
 ('home','home.trust','trust_bar',20,jsonb_build_object(
  'home.trust.title.1','100% Artesanato Genuíno','home.trust.text.1','Peças únicas das mãos dos artesãos Xukuru',
  'home.trust.title.2','Comércio Justo e Direto','home.trust.text.2','80% do valor vai direto ao artesão',
  'home.trust.title.3','Frete Grátis acima de R$ 350','home.trust.text.3','Embalagem ecológica com nota de origem',
  'home.trust.title.4','Compra 100% Segura','home.trust.text.4','PIX, Cartão e parcelamento sem juros')),
 ('home','home.featured','cards',30,jsonb_build_object(
  'home.featured.tag','Destaques da Aldeia','home.featured.title','Peças em Destaque',
  'home.featured.subtitle','Selecionadas com carinho pelos artesãos mestres das aldeias Xukuru do Ororubá.','home.featured.cta','Ver Todo o Catálogo →')),
 ('home','home.purpose','image_text',40,jsonb_build_object(
  'home.purpose.tag','🪶 Nossa Missão','home.purpose.title','Arte que Resiste, Memória que Persiste',
  'home.purpose.description','O povo Xukuru do Ororubá é o maior povo indígena de Pernambuco, com mais de 12.000 pessoas vivendo nas aldeias da Serra do Ororubá. Cada peça que adquirimos é um ato político de resistência e um investimento direto na vida e na dignidade dessas famílias.',
  'home.purpose.stat.1.value','12k+','home.purpose.stat.1.label','Pessoas Xukuru',
  'home.purpose.stat.2.value','27','home.purpose.stat.2.label','Aldeias Ativas',
  'home.purpose.stat.3.value','27k','home.purpose.stat.3.label','ha de Território',
  'home.purpose.image','')),
 ('home','home.values','cards',45,jsonb_build_object(
  'home.values.tag','🌱 Nossos Valores','home.values.heading','Por Que Comprar Arte Xukuru?',
  'home.values.1.title','Sustentabilidade Sagrada','home.values.1.text','Matérias-primas coletadas com critérios espirituais e ecológicos tradicionais, respeitando os ciclos da natureza e o território ancestral.',
  'home.values.2.title','Economia Solidária','home.values.2.text','Modelo de comércio justo: 80% do valor pago vai diretamente às mãos do artesão, financiando saúde, educação e cultura nas aldeias.',
  'home.values.3.title','Identidade Cultural Viva','home.values.3.text','Cada grafismo, entalhe e padrão carrega os ensinamentos dos mais velhos e fortalece a identidade das crianças e jovens Xukuru.')),
 ('catalog','catalog.intro','notice',10,jsonb_build_object(
  'catalog.title','Seleção de referências','catalog.disclaimer','As fotos mostram os produtos e as peças do catálogo. As descrições usam informações visíveis nas imagens e nos rótulos. Os valores exibidos são referências e precisam ser confirmados com quem produz; confirme também composição completa, medidas e disponibilidade.')),
 ('cart','cart.disclaimer','notice',10,jsonb_build_object(
  'cart.tag','SUA SELEÇÃO','cart.title','Sua sacola','cart.disclaimer','Esta sacola é uma demonstração. Os valores são indicativos; confirme preço, composição completa, medidas e disponibilidade com quem produz. Nenhuma cobrança ou pedido é gerado.','cart.payment_notice','Checkout demonstrativo: não há meios de pagamento ou cobranças disponíveis.')),
 ('history','history.intro','rich_text',10,jsonb_build_object(
  'history.tag','Identidade e memória','history.title','A História do Povo Xukuru do Ororubá',
  'history.subtitle','Conteúdo cultural em revisão. Os textos, dados históricos e imagens serão publicados após validação com representantes autorizados.',
  'history.wiki.title','Referência externa para pesquisa','history.wiki.description','O conteúdo desta página será revisado. Consulte fontes e representantes autorizados antes de reutilizar informações culturais.')),
 ('history','history.story.territory','image_text',20,jsonb_build_object(
  'history.story.territory.tag','Território','history.story.territory.image','',
  'history.story.territory.title','A Serra do Ororubá: Coração do Povo Xukuru',
  'history.story.territory.p1','A Serra do Ororubá, nos municípios de Pesqueira e Poção em Pernambuco, é muito mais do que uma formação geográfica para o povo Xukuru. É o território sagrado onde vivem os Encantados — espíritos protetores que habitam as florestas, riachos e grutas da serra.',
  'history.story.territory.p2','Com quase 27.555 hectares demarcados e homologados pelo governo federal em 2001, esse território abriga hoje mais de 12.000 indígenas distribuídos em 27 aldeias. A luta por esse reconhecimento custou sangue — mais notavelmente a vida do Cacique Chicão, assassinado em 1998.')),
 ('history','history.story.art','image_text',30,jsonb_build_object(
  'history.story.art.tag','Arte e memória','history.story.art.image','',
  'history.story.art.title','Grafismos, Argila e Sementes: A Linguagem Ancestral',
  'history.story.art.p1','O artesanato Xukuru não é decorativo — é uma forma de narrar, ensinar e resistir. Os grafismos geométricos gravados na cerâmica comunicam cosmologias inteiras: a serpente sagrada, o olho do gavião, as veredas d’água que unem aldeias.',
  'history.story.art.p2','As mulheres artesãs são as grandes guardiãs desse saber. Através da argila modelada à mão, das palhas trançadas em rituais noturnos e das sementes reunidas nos rituais do Toré, a cultura Xukuru se perpetua e se reinventa a cada geração.')),
 ('history','history.story.today','image_text',40,jsonb_build_object(
  'history.story.today.tag','Hoj e e amanhã','history.story.today.image','',
  'history.story.today.title','Autonomia Econômica e Cultural no Século XXI',
  'history.story.today.p1','A nova geração Xukuru une smartphones e trançados, captam projetos de lei de acesso a recursos genéticos enquanto aprendem com as avós nas aldeias.',
  'history.story.today.p2','Ao comprar nesta loja, você integra uma rede de apoio que conecta o território Xukuru ao Brasil e ao mundo, valorizando a produção indígena com preço justo e reconhecimento de autoria.')),
 ('about','about.intro','rich_text',10,jsonb_build_object(
  'about.tag','🏺 Sobre Nós','about.title','Quem Somos e Como Funciona','about.subtitle','Uma plataforma de comércio justo que conecta as aldeias Xukuru a todo o Brasil.')),
 ('about','about.proposal','image_text',15,jsonb_build_object(
  'about.proposal.tag','Nossa proposta','about.proposal.image','',
  'about.proposal.title','Loja Virtual com Propósito Indígena',
  'about.proposal.p1','A Arte Xukuru do Ororubá nasceu da parceria entre artesãos das aldeias e apoiadores da causa indígena para criar um canal de venda online com equidade e transparência.',
  'about.proposal.p2','A loja busca informar autoria, origem e contexto das peças. As informações serão confirmadas com as pessoas envolvidas antes da publicação.',
  'about.proposal.p3','80% do valor de cada produto vai diretamente à família artesã. Os 20% restantes financiam a operação logística, embalagens ecológicas e projetos culturais nas aldeias. Alegação pendente de validação.')),
 ('about','about.values','cards',20,jsonb_build_object(
  'about.values.tag','Princípios','about.values.heading','O que nos guia',
  'about.values.1.title','Soberania Indígena','about.values.1.text','Decisões de publicação respeitam a autorização e a vontade dos titulares das narrativas e imagens.',
  'about.values.2.title','Responsabilidade','about.values.2.text','Informações de materiais, origem, composição e benefícios são publicadas somente após validação.',
  'about.values.3.title','Transparência','about.values.3.text','Condições de preço, disponibilidade e comercialização devem ser confirmadas antes de qualquer oferta.')),
 ('about','about.contact','cta',30,jsonb_build_object(
  'about.contact.title','Quer conversar sobre o projeto?','about.contact.text','Os canais de contato serão publicados após confirmação.',
  'about.contact.button','Entre em contato')),
 ('home','shared.navigation','navigation',0,jsonb_build_object(
  'nav.home','Início','nav.catalog','Catálogo','nav.about','Sobre','nav.history','História',
  'nav.search.placeholder','Buscar produtos e categorias...')),
 ('home','shared.footer','footer',100,jsonb_build_object(
  'footer.brand','Arte Xukuru do Ororubá','footer.description','Vitrine demonstrativa. Informações culturais, comerciais e de contato estão em validação.',
  'footer.policy','Política de Privacidade','footer.terms','Termos de Uso','footer.contact.whatsapp','WhatsApp 5587999999999 (pendente de confirmação)','footer.contact.email','contato@artexukuru.org.br (pendente de confirmação)',
  'footer.payment.heading','Pagamentos','footer.payment.notice','PIX, cartões e boleto. Meios de pagamento pendentes de confirmação.',
  'footer.claims.notice','SSL 256-bit, Loja Verificada FUNAI e Certificado de Origem Indígena — alegações pendentes de comprovação.',
  'footer.copyright','© 2026 Arte Xukuru do Ororubá — informações e direitos sujeitos à validação apropriada.'))
)
insert into public.page_sections(page_id,section_key,section_type,draft_content,published_content,draft_style,published_style,draft_is_visible,published_is_visible,draft_sort_order,published_sort_order)
select p.id,s.section_key,s.section_type,jsonb_build_object('fields',s.fields),'{"fields":{}}'::jsonb,
 jsonb_build_object('layout','standard'),'{"layout":"standard"}'::jsonb,true,true,s.sort_order,s.sort_order
from section_seed s join public.site_pages p on p.slug=s.page_slug
on conflict(page_id,section_key) do nothing;

insert into public.site_settings(key,draft_value,published_value) values
 ('theme','{"primary":"#1F3E2B","secondary":"#C45A35","accent":"#D99B26","background":"#F9F6F0","font":"Outfit","layout":"standard"}'::jsonb,'{}'::jsonb),
 ('identity','{"name":"Arte Xukuru","description":"do Ororubá","logo_url":"","favicon_url":""}'::jsonb,'{}'::jsonb),
 ('seo','{"title":"Arte Xukuru do Ororubá","description":"Vitrine demonstrativa em implantação."}'::jsonb,'{}'::jsonb),
 ('contacts','{"email":"","whatsapp":""}'::jsonb,'{}'::jsonb),
 ('notices','{"checkout":"Demonstração: nenhum pagamento ou pedido é processado.","claims":"Alegações comerciais, culturais, médicas e de certificação pendentes de validação."}'::jsonb,'{}'::jsonb)
on conflict(key) do nothing;


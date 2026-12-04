# Arte Xukuru do Ororubá

Vitrine demonstrativa com catálogo carregado do Supabase e painel administrativo em `/admin.html`. As informações e fotos que ainda aguardam autorização ficam como rascunho. A identidade visual existente, com verde, terracota, ocre e bege, foi preservada.

## Rodar localmente

```powershell
npm install
npm run dev
```

Abra os endereços que o Vite mostrar no terminal. Para gerar a versão estática:

```powershell
npm run build
npm run preview
```

A URL e a publishable key do projeto ficam em `assets/js/lib/supabasePublicConfig.js`, incluído no GitHub e no build. O Live Server também pode abrir `index.html` e `admin.html`; nesse caso, a biblioteca Supabase é carregada pelo import map. Para usar outro projeto com Vite, defina o par `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` em `.env.local` ou nas variáveis da Vercel e gere um novo build. O arquivo `.env.local` não é enviado ao GitHub.

O painel exige conta criada em Authentication e papel ativo na tabela `admin_users`. Veja o [guia de configuração do Supabase](docs/SUPABASE_SETUP.md) e o [guia do painel](docs/PAINEL_ADMIN.md).

## Cotação de frete pela SuperFrete

A sacola consulta /api/shipping-quote para cotar PAC e SEDEX. A rota funciona no servidor local com npm run dev e como função na Vercel. Configure as variáveis locais em .env.local, ignorado pelo Git, e reinicie o servidor após alterações. Na Vercel, configure as variáveis no ambiente do projeto e faça um novo deployment.

Os testes automatizados usam respostas simuladas e podem ser executados com npm run test. A rota do servidor local também é testada por HTTP.

Configure no servidor as variáveis abaixo, sem prefixo VITE_.

| Variável | Conteúdo |
| --- | --- |
| SUPERFRETE_ENVIRONMENT | sandbox (padrão) ou production |
| SUPERFRETE_TOKEN | Chave gerada no painel do ambiente correspondente |
| SHIPPING_CONTACT_EMAIL | E-mail do responsável técnico |
| SHIPPING_ORIGIN_CEP | CEP de origem. Padrão informado pelo projeto, 55200970 |
| SHIPPING_PACKING_JSON | Cadastro de produtos e caixas no formato abaixo |

O exemplo usa medidas fictícias. Os produtos são identificados pelo UUID do catálogo. Informe peso em gramas e medidas em milímetros na ordem comprimento, largura e altura, incluindo a proteção individual.

```json
{
  "products": {
    "00000000-0000-4000-8000-000000000001": {
      "sizeMm": [130, 110, 40],
      "weightG": 300,
      "shipsAlone": true
    }
  },
  "boxes": [
    {
      "insideMm": [140, 120, 85],
      "outsideMm": [155, 135, 95],
      "tareG": 80,
      "maxGrossG": 800
    }
  ]
}
```

O cálculo mantém a orientação informada e agrupa itens por empilhamento. shipsAlone indica uma peça que precisa viajar sozinha. A tara inclui a caixa vazia e os materiais comuns de embalagem. A cotação soma os preços de todos os volumes por serviço e usa o maior prazo retornado. A consulta aceita até 50 itens e 10 volumes.

A sacola identifica respostas do sandbox como simulações. O prazo exibido corresponde ao transporte após a postagem. O prazo de preparo aguarda confirmação da equipe.

Antes da ativação, confirmar medidas, pesos, regras de empilhamento, CEP e ponto de postagem. Conferir também seguro e serviços adicionais configurados na conta, que podem influenciar os preços. Produtos sem cadastro de expedição recebem uma mensagem de cotação indisponível.

Em 03/12/2026, a comunicação com o sandbox foi validada pela rota de cotação com uma embalagem fictícia. PAC e SEDEX retornaram preço e prazo. A configuração das credenciais na hospedagem e a validação dos produtos reais estão pendentes.

Referências oficiais da SuperFrete para [configuração](https://developers.superfrete.com/guias/primeiros-passos) e [cotação](https://developers.superfrete.com/referencia/md/calculateShipping.md).

## Dados e segurança

- A migração fica em `supabase/migrations/20261105000100_cms_core.sql`.
- Os dados iniciais ficam em `supabase/seed.sql` e podem ser reaplicados sem substituir as edições existentes.
- `supabase/admin_bootstrap.sql` é um modelo manual para dar o papel inicial de admin ao UUID correto.
- `xukuru-drafts` é privado; `xukuru-public` só recebe mídia aprovada pelo admin.
- A API pública usa views e RLS para filtrar produtos publicados e separar campos publicados dos rascunhos.
- A chave `service_role`/secret nunca deve ser usada no navegador.

## Verificações

```powershell
npm run test
npm run build
npm audit
```

O teste direto de RLS requer um projeto Supabase configurado e contas de teste: `npm run test:rls`. Instruções estão no guia de configuração.

## Limites atuais

O checkout é apenas demonstrativo: não cria pedidos, não cobra e não processa pagamentos. Os valores do catálogo são referências. Oito registros de produtos são semeados como rascunhos, sem publicação automática. A autorização cultural, a origem de cada imagem, composição, alegações médicas, condições comerciais e demais dados precisam ser confirmados antes da publicação.

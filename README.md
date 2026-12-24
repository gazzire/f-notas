# F-NOTAS

Controle de compras e estoque de restaurante a partir das notas. Feito para o celular, com acesso pelo computador.

**Abra no celular ou no computador:** https://f-notas.bella-deploy.workers.dev

## O que faz

- Fotografa a nota e a IA separa loja, data, valor e itens.
- Estoque, contagem e lista de compras com sugestão de quantidade.
- Equipe por convite, com permissões marcadas por pessoa.
- Guia passo a passo e conquistas.

## Como começar

1. Entre com a sua conta do Google.
2. Em **Mais → Chave da IA**, cole a sua chave gratuita do [Google AI Studio](https://aistudio.google.com/apikey).
3. Toque em **Fotografar nota** e confira os itens.

A chave fica na sua conta: vale no celular e no computador.

## Aplicativos

A cada mudança o GitHub Actions monta Android (APK), Windows (instalador) e iPhone (IPA sem assinatura). Os arquivos ficam em **Actions**, na execução mais recente.

## Situação

| Parte | Estado |
| --- | --- |
| Login Google, sincronização e permissões | Testado no computador |
| App Windows | Instalado e com login testado |
| Leitura da nota por IA | Falta testar |
| Android e iPhone | Falta instalar e testar |

## Publicar no Cloudflare

Ligue este repositório em **Workers & Pages** e use:

- Comando de montagem: `npm run build:web`
- Comando de publicação: `npx wrangler deploy`
- Variável: `ELECTRON_SKIP_BINARY_DOWNLOAD` = `1`

Depois, cadastre o endereço publicado no Supabase, em **Authentication → URL Configuration**.

## Para desenvolver

```bash
npm install
npx vite --config novo/vite.config.ts   # abre em http://localhost:5180
npx tsx --test novo/estoque.test.ts
```

O app está em `novo/`, o banco e a função de leitura usam Supabase (`supabase/`), e o desenho do estoque está em [docs/estoque.md](docs/estoque.md).

Quer o app ajustado ao seu negócio? gazzire@gmail.com

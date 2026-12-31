# F-NOTAS

<a href="README.md"><img src="https://img.shields.io/badge/Read%20in-English-1f6feb?style=for-the-badge" alt="Read in English"></a>

Controle de compras e estoque de restaurante a partir das notas. Feito para o celular, com acesso pelo computador.

## O que faz

- Fotografa a nota e a IA separa loja, data, valor e itens.
- Estoque, contagem e lista de compras com sugestão de quantidade.
- Equipe por convite, com permissões marcadas por pessoa.
- Guia passo a passo e conquistas.

## Tenha o seu

Cada um roda a própria cópia, com as próprias contas: [passo a passo](docs/cada-um-o-seu.md).

## Como começar

1. Entre com a sua conta do Google.
2. Em **Mais → Chave da IA**, cole a sua chave gratuita do [Google AI Studio](https://aistudio.google.com/apikey).
3. Toque em **Fotografar nota** e confira os itens.

A chave fica na sua conta: vale no celular e no computador.

## Aplicativos

Este repositório não publica instaladores prontos: eles ficariam presos ao banco do autor. Na [sua própria cópia](docs/cada-um-o-seu.md), o GitHub Actions monta Android (APK), Windows (instalador) e iPhone (IPA sem assinatura) com as suas contas.

## Situação

| Parte | Estado |
| --- | --- |
| Login Google, sincronização e permissões | Testado no computador |
| App Windows | Instalado e com login testado |
| Leitura da nota por IA | Falta testar |
| No celular, pelo navegador | Login testado |
| Apps instalados de Android e iPhone | Falta instalar e testar |

## Publicação

O Cloudflare Pages publica sozinho a cada Pull Request aceito na `main`:

- Comando de montagem: `npm run build:web`
- Pasta publicada: `novo/dist`

O endereço precisa estar no Supabase, em **Authentication → URL Configuration**.

## Para desenvolver

```bash
npm install
npx vite --config novo/vite.config.ts   # abre em http://localhost:5180
npx tsx --test novo/estoque.test.ts
```

O app está em `novo/`, o banco e a função de leitura usam Supabase (`supabase/`), e o desenho do estoque está em [docs/estoque.md](docs/estoque.md).

## Créditos

- **André Gazire**: ideia, direção e testes.
- **Gemini (Google)**: primeira versão do F-NOTAS.
- **Claude (Anthropic)**: desenvolvimento da versão atual, junto com o André.

Quer o app ajustado ao seu negócio? gazzire@gmail.com

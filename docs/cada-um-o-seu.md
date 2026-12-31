# O seu F-NOTAS

[English](own-copy.md)

Cada cópia usa as contas do próprio dono: o seu GitHub, o seu Supabase, o seu Cloudflare e a sua chave da IA. Nada passa pelas do autor.

1. Faça um **Fork** deste repositório.
2. Crie um projeto grátis no [Supabase](https://supabase.com). No **SQL Editor**, rode cada arquivo de `supabase/migrations/`, na ordem dos nomes.
3. Publique as funções: `supabase functions deploy ler-nota apagar-conta --project-ref SEU_REF`.
4. No Supabase, em **Authentication → Providers**, ligue o Google com o seu próprio cliente Google. Em **URL Configuration**, ponha o endereço do seu site e `br.com.gazire.fnotas://entrar`.
5. Na sua cópia do GitHub, em **Settings → Secrets and variables → Actions → Variables**: `SUPABASE_URL` e `SUPABASE_KEY` (a chave publicável).
6. No [Cloudflare Pages](https://pages.cloudflare.com), ligue a sua cópia: comando `npm run build:web`, pasta `novo/dist`, variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_KEY`.
7. Ponha o seu nome e contato em `novo/public/privacidade`, `novo/public/termos` e `novo/comum.tsx`.
8. Quer os instaladores (Android, Windows e iPhone)? Na sua cópia do GitHub, crie a variável `PUBLICAR_INSTALADORES` com o valor `sim` e rode **Actions > Montar os apps > Run workflow**.
9. Entre primeiro: a primeira pessoa vira dona do restaurante. As outras só entram por convite.

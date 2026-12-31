# Your own F-NOTAS

[Português](cada-um-o-seu.md)

Each copy uses its owner's accounts: your GitHub, your Supabase, your Cloudflare and your AI key. Nothing goes through the author's.

1. **Fork** this repository.
2. Create a free project at [Supabase](https://supabase.com). In **SQL Editor**, run each file of `supabase/migrations/`, in name order.
3. Deploy the functions: `supabase functions deploy ler-nota apagar-conta --project-ref YOUR_REF`.
4. In Supabase, **Authentication → Providers**, turn on Google with your own Google client. Under **URL Configuration**, add your site address and `br.com.gazire.fnotas://entrar`.
5. In your GitHub copy, **Settings → Secrets and variables → Actions → Variables**: `SUPABASE_URL` and `SUPABASE_KEY` (the publishable key).
6. At [Cloudflare Pages](https://pages.cloudflare.com), connect your copy: build command `npm run build:web`, output `novo/dist`, variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY`.
7. Put your name and contact in `novo/public/privacidade`, `novo/public/termos` and `novo/comum.tsx`.
8. Want the installers (Android, Windows and iPhone)? In your GitHub copy, create the variable `PUBLICAR_INSTALADORES` with the value `sim` and run **Actions > Montar os apps > Run workflow**.
9. Sign in first: the first person owns the restaurant. Everyone else gets in only by invitation.

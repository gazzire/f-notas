# F-NOTAS

<a href="README.pt-BR.md"><img src="https://img.shields.io/badge/Ler%20em-Portugu%C3%AAs-2ea44f?style=for-the-badge" alt="Ler em Português"></a>

Restaurant purchase and stock control from receipts. Made for the phone, also usable on a computer. The app is in Portuguese.

## What it does

- Photograph a receipt and AI separates store, date, total and items.
- Stock, counting and a shopping list with suggested quantities.
- Invite your team and choose what each person may do.
- Step-by-step guide and achievements.

## Get your own

Each person runs their own copy, with their own accounts: [step by step](docs/own-copy.md).

## Getting started

1. Sign in with your Google account.
2. In **Mais → Chave da IA**, paste your free key from [Google AI Studio](https://aistudio.google.com/apikey).
3. Tap **Fotografar nota** and check the items.

The key stays in your account: it works on the phone and on the computer.

## Apps

This repository publishes no ready-made installers: they would be tied to the author's database. In [your own copy](docs/own-copy.md), GitHub Actions builds Android (APK), Windows (installer) and iPhone (unsigned IPA) with your accounts.

## Status

| Part | State |
| --- | --- |
| Google sign-in, sync and permissions | Tested on the computer |
| Windows app | Installed, sign-in tested |
| Receipt reading by AI | Not tested yet |
| On the phone, through the browser | Sign-in tested |
| Installed Android and iPhone apps | Not installed or tested yet |

## Publishing

Cloudflare Pages publishes on its own at each Pull Request accepted into `main`:

- Build command: `npm run build:web`
- Published folder: `novo/dist`

The address must be listed in Supabase, under **Authentication → URL Configuration**.

## Development

```bash
npm install
npx vite --config novo/vite.config.ts   # opens at http://localhost:5180
npx tsx --test novo/estoque.test.ts
```

The app is in `novo/`, the database and the reading function use Supabase (`supabase/`), and the stock design is in [docs/estoque.md](docs/estoque.md) (Portuguese).

## Credits

- **André Gazire**: idea, direction and testing.
- **Gemini (Google)**: first version of F-NOTAS.
- **Claude (Anthropic)**: development of the current version, together with André.

Want the app adjusted to your business? gazzire@gmail.com

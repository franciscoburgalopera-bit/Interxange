# Interxange

Language-exchange PWA (React 18 + Vite + TypeScript, react-router). Product brief: `PRODUCT.md`. Design rules there are binding.
The owner talks to Claude in Spanish and is not a developer: explain steps simply, one at a time, and say where to click.

## How work happens
- Changes are made in Claude Code cloud sessions on this repo (environment **interxange**, which allows Supabase and Resend hosts), committed and pushed to `main`.
- **Vercel** deploys every push to `main` automatically: https://interxange.vercel.app (SPA rewrites in `vercel.json`).
- The owner tests on that URL from any laptop or phone. No local install needed.
- Check `npm run build` passes before pushing.

## Backend: Supabase (project ref `zjhxgmxmkmybuooaeguf`, free plan)
- Public settings in `.env.development` / `.env.production` (URL + publishable key, safe to commit). Never commit the secret/service key.
- Schema lives in `supabase/migrations/`. Migrations are applied by the owner pasting the file into Supabase → SQL Editor → Run. They must be idempotent (safe to re-run). Test them locally first on a throwaway Postgres 16 (`/usr/lib/postgresql/16/bin`) with stub `auth`/`storage` schemas.
  - `0001_core.sql`: profiles (auto-created on sign-up), conversations, members, messages, blocks, reports, `avatars` storage bucket. RLS on everything.
  - `0002_forum.sql`: forum_questions / forum_answers / forum_votes + 40 starter questions per language and country, authored by the team (`author_id` null).
- Auth: email one-time code (6 digits) via `signInWithOtp`/`verifyOtp`; the email link also works. Google button exists but the Google provider is not configured yet. Apple removed for now.
- Emails go through **Resend** custom SMTP (`smtp.resend.com`, sender `onboarding@resend.dev`). Without a verified domain Resend only delivers to the owner's own address, so other testers cannot sign up until a domain is added. Templates "Confirm sign up" and "Magic link or OTP" show `{{ .Token }}`.
- Site URL `https://interxange.vercel.app`; redirect URLs include it and `http://localhost:5180/**`.

## App state (`src/store.tsx`)
- One store per account (remounted on sign-in/out), saved in localStorage under `interxange-state-v1:<user id>`.
- Signed-in accounts start clean. Own profile is loaded from / saved to `profiles` (`src/lib/profile.ts`); first sign-in goes to `/onboarding` (EditProfile in onboarding mode).
- Real data: people in Discover/profiles (`fetchPeople`), the whole Forum (`src/lib/community.ts`) and profile photos (`src/lib/photo.ts`, shrunk to 800 px JPEG, uploaded to `avatars/<user id>/`).
- No AI yet (Gemini postponed by the owner): translation opens Google Translate, look-ups open Wiktionary/Wikipedia (`translateUrl`, `wiktionaryUrl`, `wikipediaUrl` in `src/lib.ts`). Do not show text that promises AI.
- Conversation notebook: tap a message → Pin (expression / cultural note / key word) with the sentence it came from; stored per conversation in local state (`Conversation.pins`), to be shared once chat is real.
- Level check (`/practice/level`, `src/screens/Level.tsx`, questions in `src/data/levelTest.ts`): unofficial, 3 sentences per level A1–C1 per language, goes up while 2 of 3 are right; shows a range plus Mastered / To review / To learn topics; can add misses to review and set the profile level. Results kept in local state (`levelChecks`). The owner accepts it is approximate for now.
- Pin is one tap (whole sentence as an expression); the toast's Edit opens the pin editor.
- TEMPORARY test partner (`src/data/testPartner.ts`, flag `TEST_PARTNER_ENABLED`): a local-only profile "Emma/Lucía/Ana/Camille (prueba)" that speaks the owner's learning language, appears in Discover, replies with everyday expressions, sends a voice note and corrects missing capitals/full stops. Never stored in Supabase. Turn it off once real chat works.
- Review and level check share the `.quiz-*` styles: calm and editorial (thin borders, lettered options, accent CTA), deliberately not game-like.
- Hidden until ready: Google sign-in button, voice rooms ("coming soon"), demo reset.
- Design: warm beige page `--bg` #F7F2EA, soft-white `--paper` for cards/sheets/fields; keep text contrast ≥ 4.5:1 on beige.
- Still local or sample-only: chats (no Realtime yet, and no canned replies for real people), voice rooms, events, visitors, flashcards, challenges. Sample people in `src/data/seed.ts` are only used when signed out.

## Next steps (agreed order)
1. Real 1:1 chat with Supabase Realtime (tables already exist); make pins and corrections shared.
2. Safety basics before inviting anyone: report/block wired to Supabase, contact-detail masking server-side.
3. Own domain + verify it in Resend so other people can sign up; then a small beta.
4. Later ideas from the owner: improve the level check (more questions, listening), level insights from real conversations, saving short call audio with both people's consent, AI (any provider) only if testers miss it.

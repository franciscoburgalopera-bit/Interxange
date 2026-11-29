# Interxange

Language exchange PWA: teach your language, learn theirs. Mobile-first React app built from the design canvas.

**Current stage:** front end with sample data. Every button works inside the app; nothing is sent to a server yet. Supabase (accounts, real chat) and Gemini (translation, explanations, moderation) come next.

## Run it

Requires Node.js LTS.

```powershell
npm install
npm run dev
```

Open http://localhost:5180. To try it on your phone on the same Wi-Fi, open the "Network" address Vite prints.

## Where things live

| Path | What it is |
|---|---|
| `src/screens/` | One file per screen: Discover, Messages, Chat, Call, Forum, Practice, Profile, Welcome |
| `src/components/` | Shared pieces: avatar with flag, sheets, tab bar, icons, report / opener / language sheets |
| `src/store.tsx` | App state and every action (send, correct, save card, vote, RSVP…). Saved in the browser (localStorage) |
| `src/data/seed.ts` | Sample people, chats, forum questions, rooms, events and cards |
| `src/locales/` | Interface text in English, Spanish, Portuguese and French |
| `src/styles.css` | Design tokens (colors, type, spacing) and shared styles |
| `public/flags/` | Circular SVG flags from circle-flags (MIT) |
| `public/photos/` | Placeholder photos from Unsplash (see PHOTO-CREDITS.md) |

## What is simulated today

- Partners reply with short canned messages a few seconds after you write.
- Translation shows stored translations for sample messages; new messages say Gemini will translate them later.
- "Listen" uses the browser's built-in voices (real, free).
- Voice notes are really recorded with your microphone but only kept until you reload.
- Calls show the real call screen, timer, language switch and your camera on video calls, but nobody is on the other side.
- Accounts, phone verification and photo upload wait for Supabase.

Settings → "Reset demo data" brings everything back to the starting state.

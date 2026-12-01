# Axyra

AI-powered customer support: shared inbox, AI ticket analysis, automations, reports. Next.js (App Router) + TypeScript + Supabase + Tailwind. AI runs on Google Gemini, server-side only.

## Requirements
- **Node.js 22 or newer** (required by the `@google/genai` SDK). `nvm use` reads `.nvmrc`.
- A Supabase project, and a free Gemini API key.

## Setup
```bash
npm install
cp .env.example .env.local   # then fill it in
```
1. Run `supabase/migrations/0001` to `0004` in the Supabase SQL editor, in order. Then run `supabase/tests/isolation.sql` and expect `PASS`.
2. Fill `.env.local` (see below).
3. Start the app, and in a second terminal the automation worker:
```bash
npm run dev
npx inngest-cli@latest dev   # needs INNGEST_DEV=1 in .env.local
```
Open http://localhost:3000.

## Environment variables
| Variable | Notes |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only. Used by background automations |
| `GEMINI_API_KEY` | Server only. Get one free at https://aistudio.google.com/apikey |
| `GEMINI_MODEL` | Defaults to `gemini-3.5-flash-lite`. Any model your key can use, e.g. `gemini-3.5-flash`, `gemini-2.5-flash` |
| `RESEND_API_KEY`, `EMAIL_FROM` | Invites and automation emails |
| `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY` | Production only |

## AI features (Gemini)
Open a ticket → **Analyze ticket**. You get category, priority, sentiment, summary, unresolved issues, next actions and a suggested reply grounded in your published knowledge-base articles. Replies are never sent automatically; **Use as draft** puts the text in the reply box for the agent to edit. Responses are requested as JSON and validated with Zod; malformed output is retried once, then reported as an error. Rate-limit/quota errors show a clear message.

The free tier has per-minute and per-day limits that depend on the model; check your quota in Google AI Studio.

## Scripts
```bash
npm run typecheck   # TypeScript
npm run lint        # ESLint
npm test            # Vitest
npm run build       # production build
```

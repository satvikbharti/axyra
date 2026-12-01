# Development
Setup: `npm install && npm run dev`. Apply `supabase/migrations/*.sql` to a Supabase project.

## Checklist
- [x] Phase 1: tokens, themes, shell, landing, dashboard skeleton
- [x] Auth (Supabase SSR, middleware fails closed), onboarding, create_organization RPC, all 15 tables + RLS written (NOT yet run against a live DB)
- [ ] Auth, org creation, remaining tables (ai_analyses, automation_*, knowledge_articles, attachments, notifications, audit_logs, integrations, ticket_events)
- [x] Phase 3 (partial): inbox with server-side pagination, search, filters; new ticket; ticket detail with replies, internal notes, status and priority changes
- [ ] Realtime, assignment, customers page, then phases 4-7
- [ ] Missing routes: /pricing /login /signup /inbox /customers /knowledge-base /automations /team /reports /settings (nav links 404 until built)

## Update 3
- Added: real dashboard queries (range filter), customers, knowledge base (create/delete), team (read-only), pricing (placeholder plans), assignment, teammate names, realtime message refresh, security headers, CI.
- Migration 0003 must be run. Run `supabase/tests/isolation.sql` and confirm "PASS" (it rolls back).
- Removed sidebar links for automations, reports, settings until they exist.
- Deploy: push to GitHub, import in Vercel, set NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY, add the Vercel URL to Supabase Auth redirect URLs, re-enable email confirmation.
- Not built: automations, reports, settings, AI, email, invites, rate limiting, error monitoring, Playwright, shadcn/Framer/TanStack/Recharts, first-response metrics.

## Update 4 (run migration 0004)
- AI: analyze ticket (Google Gemini structured JSON output, Zod-validated, grounded in published KB articles, 30/hour/org DB-backed limit). Never auto-sends.
- Automations: rules UI, engine (lib/automation-run.ts), Inngest functions (event + 15-minute SLA cron). Set up: create an Inngest app, add INNGEST_EVENT_KEY and INNGEST_SIGNING_KEY, sync https://YOUR_DOMAIN/api/inngest. Locally: `npx inngest-cli@latest dev`.
- Reports: first response, resolution time, per-agent, category. Settings: rename org, invites (Resend), roles on Team page.
- Update 5: sla_approaching trigger (20h), invites work for new users (login/signup keep ?next=), invite links can be regenerated and copied. Still not built: CSAT, CSP, error monitoring, Upstash-style global rate limiting, Playwright, shadcn/Framer/TanStack/Recharts (deliberately omitted), invite flow for brand-new users (they must sign up, then open the invite link again).

## Update 6: OpenAI -> Gemini
- Replaced the `openai` package with `@google/genai` (requires Node 22+). Env: `GEMINI_API_KEY`, `GEMINI_MODEL`. All calls are server-side (`lib/ai.ts`, `ai-actions.ts`).
- Removed `.npmrc` (`legacy-peer-deps` is no longer needed). Added ESLint (`npm run lint`).
- Live Gemini calls were not tested in the build sandbox (no outbound access); behaviour is covered by mocked unit tests.

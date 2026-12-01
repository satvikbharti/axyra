# Architecture
- Next.js App Router; server components by default, client components only for theme toggle and nav.
- Theming: CSS variables (RGB triplets) -> Tailwind semantic tokens; inline script prevents flicker; light/dark/system persisted in localStorage.
- Multi-tenancy: every tenant table has org_id; RLS via is_member()/can_write() security-definer helpers (avoids recursive policies on memberships).
- Planned: Route Handlers + Zod, Gemini structured JSON outputs (@google/genai, server-side), Inngest for automations/SLA jobs.

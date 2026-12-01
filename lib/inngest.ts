import { Inngest } from "inngest";
import { runAutomations } from "./automation-run";
import { SLA_HOURS, SLA_WARN_HOURS, TRIGGERS, type Trigger } from "./automation";
import { adminClient } from "./supabase/admin";

export const inngest = new Inngest({ id: "axyra" });
type Stub = { id: string; org_id: string };
/** Unanswered open tickets created before `before` (and at/after `after`, if given). */
async function unanswered(before: string, after?: string): Promise<Stub[]> {
  let q = adminClient().from("tickets").select("id, org_id").is("first_response_at", null).in("status", ["open", "in_progress"]).lt("created_at", before);
  if (after) q = q.gte("created_at", after);
  const { data } = await q.limit(200);
  return (data ?? []) as Stub[];
}

export const onTicketChanged = inngest.createFunction(
  { id: "automation-on-ticket-change", retries: 3 },
  { event: "axyra/ticket.changed" },
  async ({ event, step }) => {
    const d = event.data as { orgId: string; ticketId: string; trigger: Trigger };
    if (!TRIGGERS.includes(d.trigger)) return { ran: 0 };
    const key = event.id ?? `${d.ticketId}:${d.trigger}:${event.ts}`;
    return step.run("run-automations", () => runAutomations(d.orgId, d.ticketId, d.trigger, key));
  },
);

export const slaMonitor = inngest.createFunction({ id: "sla-monitor" }, { cron: "*/15 * * * *" }, async ({ step }) => {
  const now = Date.now();
  const breachAt = new Date(now - SLA_HOURS * 36e5).toISOString();
  const warnAt = new Date(now - SLA_WARN_HOURS * 36e5).toISOString();
  const warn = await step.run("find-approaching", () => unanswered(warnAt, breachAt));
  const breached = await step.run("find-breached", () => unanswered(breachAt));
  for (const r of warn) await step.run(`warn-${r.id}`, () => runAutomations(r.org_id, r.id, "sla_approaching", `sla-warn:${r.id}`));
  for (const r of breached) await step.run(`sla-${r.id}`, () => runAutomations(r.org_id, r.id, "sla_breached", `sla:${r.id}`));
  return { approaching: warn.length, breached: breached.length };
});

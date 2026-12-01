import "server-only";
import { z } from "zod";
import { actionSchema, conditionSchema, matches, type Action, type Trigger } from "./automation";
import { sendEmail } from "./email";
import { adminClient } from "./supabase/admin";
import { PRIORITIES } from "./tickets";

type Db = ReturnType<typeof adminClient>;
type Facts = { id: string; number: number; subject: string; priority: string; category: string | null; status: string; assignee_id: string | null };

async function exec(db: Db, orgId: string, t: Facts, a: Action) {
  const upd = async (patch: Record<string, unknown>) => { const { error } = await db.from("tickets").update(patch).eq("id", t.id).eq("org_id", orgId); if (error) throw new Error(error.message); };
  const note = async (body: string) => { const { error } = await db.from("messages").insert({ org_id: orgId, ticket_id: t.id, author_id: null, body, is_internal: true }); if (error) throw new Error(error.message); };
  switch (a.type) {
    case "assign": {
      if (!a.value) throw new Error("assign: no assignee configured");
      return upd({ assignee_id: a.value });
    }
    case "set_priority": {
      const p = z.enum(PRIORITIES).safeParse(a.value);
      if (!p.success) throw new Error("set_priority: invalid priority");
      return upd({ priority: p.data });
    }
    case "escalate": { await upd({ priority: "urgent" }); return note("Escalated by automation."); }
    case "add_note": return note(a.value?.slice(0, 2000) || "Automation note.");
    case "email_managers": {
      const { data: ms } = await db.from("memberships").select("user_id").eq("org_id", orgId).in("role", ["owner", "admin"]);
      for (const m of ms ?? []) {
        const { data } = await db.auth.admin.getUserById(m.user_id as string);
        const to = data.user?.email;
        if (!to) continue;
        const ok = await sendEmail({ to, subject: `Ticket #${t.number} needs attention`, html: `<p>Automation notice for ticket #${t.number}.</p>` });
        if (!ok) throw new Error("email not sent (check RESEND_API_KEY)");
      }
    }
  }
}

/** Runs matching rules for a ticket. Idempotent per (rule, eventKey); failed runs are retried, successful ones never repeat. */
export async function runAutomations(orgId: string, ticketId: string, trigger: Trigger, eventKey: string) {
  const db = adminClient();
  const { data: t } = await db.from("tickets").select("id, number, subject, priority, category, status, assignee_id").eq("id", ticketId).eq("org_id", orgId).maybeSingle();
  if (!t) return { ran: 0 };
  const { data: rules } = await db.from("automation_rules").select("id, conditions, actions").eq("org_id", orgId).eq("trigger", trigger).eq("enabled", true);
  const errors: string[] = [];
  let ran = 0;
  for (const r of rules ?? []) {
    const conds = z.array(conditionSchema).safeParse(r.conditions);
    const acts = z.array(actionSchema).safeParse(r.actions);
    if (!conds.success || !acts.success || !matches(conds.data, t as Facts)) continue;
    let runId: string; let attempts = 0;
    const ins = await db.from("automation_runs").insert({ org_id: orgId, rule_id: r.id, ticket_id: ticketId, idempotency_key: eventKey }).select("id").single();
    if (ins.data) runId = ins.data.id as string;
    else {
      const ex = await db.from("automation_runs").select("id, status, attempts").eq("rule_id", r.id).eq("idempotency_key", eventKey).maybeSingle();
      if (!ex.data || ex.data.status !== "failed") continue; // already handled
      runId = ex.data.id as string; attempts = ex.data.attempts as number;
    }
    try {
      for (const a of acts.data) await exec(db, orgId, t as Facts, a);
      await db.from("automation_runs").update({ status: "success", attempts: attempts + 1, error: null }).eq("id", runId);
      ran++;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      await db.from("automation_runs").update({ status: "failed", attempts: attempts + 1, error: msg.slice(0, 500) }).eq("id", runId);
      errors.push(msg);
    }
  }
  if (errors.length) throw new Error(errors.join("; ")); // lets Inngest retry
  return { ran };
}

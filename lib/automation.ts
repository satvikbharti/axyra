import { z } from "zod";
export const TRIGGERS = ["ticket_created", "ticket_updated", "priority_changed", "new_message", "sla_approaching", "sla_breached"] as const;
export const SLA_HOURS = 24;
export const SLA_WARN_HOURS = 20; // "approaching" = 80% of the SLA window
export type Trigger = (typeof TRIGGERS)[number];
export const triggerLabel: Record<Trigger, string> = { ticket_created: "Ticket created", ticket_updated: "Ticket updated", priority_changed: "Priority changed", new_message: "New message", sla_approaching: `SLA approaching (${SLA_WARN_HOURS}h without reply)`, sla_breached: `SLA breached (${SLA_HOURS}h without reply)` };
export const conditionSchema = z.object({ field: z.enum(["priority", "category", "status", "assignee"]), op: z.enum(["eq", "empty"]), value: z.string().optional() });
export const actionSchema = z.object({ type: z.enum(["assign", "set_priority", "add_note", "email_managers", "escalate"]), value: z.string().optional() });
export type Condition = z.infer<typeof conditionSchema>;
export type Action = z.infer<typeof actionSchema>;
export const actionLabel: Record<Action["type"], string> = { assign: "Assign agent", set_priority: "Change priority", add_note: "Add internal note", email_managers: "Email managers", escalate: "Escalate (urgent + note)" };
export type TicketFacts = { priority: string; category: string | null; status: string; assignee_id: string | null };

/** All conditions must hold (AND). An empty condition list matches every ticket. */
export function matches(conds: Condition[], t: TicketFacts): boolean {
  return conds.every((c) => {
    const actual = c.field === "assignee" ? t.assignee_id : t[c.field];
    return c.op === "empty" ? !actual : actual === c.value;
  });
}

import "server-only";
import { inngest } from "./inngest";
import type { Trigger } from "./automation";
/** Fire-and-forget: a queue outage must never break the user's action. */
export async function emitTicketEvent(orgId: string, ticketId: string, trigger: Trigger) {
  try { await inngest.send({ name: "axyra/ticket.changed", data: { orgId, ticketId, trigger } }); }
  catch (e) { console.error("inngest send failed", e); }
}

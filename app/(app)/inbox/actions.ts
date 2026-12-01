"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { emitTicketEvent } from "@/lib/events";
import { requireOrg } from "@/lib/org";
import { replySchema, ticketSchema, updateSchema } from "@/lib/tickets";

const back = (path: string, msg: string): never => redirect(`${path}?error=${encodeURIComponent(msg)}`);

export async function createTicket(fd: FormData) {
  const p = ticketSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return back("/inbox/new", p.error.issues[0]?.message ?? "Invalid input.");
  const { supabase, user, orgId } = await requireOrg();
  const { data: c, error: ce } = await supabase.from("customers")
    .upsert({ org_id: orgId, name: p.data.name, email: p.data.email.toLowerCase() }, { onConflict: "org_id,email" }).select("id").single();
  if (ce || !c) return back("/inbox/new", "Could not save the customer.");
  const { data: t, error } = await supabase.from("tickets")
    .insert({ org_id: orgId, customer_id: c.id, subject: p.data.subject, description: p.data.description, priority: p.data.priority }).select("id").single();
  if (error || !t) return back("/inbox/new", "Could not create the ticket.");
  await supabase.from("ticket_events").insert({ org_id: orgId, ticket_id: t.id, actor_id: user.id, type: "created" });
  await emitTicketEvent(orgId, t.id, "ticket_created");
  redirect(`/inbox/${t.id}`);
}

export async function addMessage(fd: FormData) {
  const p = replySchema.safeParse(Object.fromEntries(fd));
  const tid = String(fd.get("ticket_id") ?? "");
  if (!p.success) return back(`/inbox/${tid}`, p.error.issues[0]?.message ?? "Invalid input.");
  const { supabase, user, orgId } = await requireOrg();
  const { error } = await supabase.from("messages").insert({ org_id: orgId, ticket_id: p.data.ticket_id, author_id: user.id, body: p.data.body, is_internal: p.data.internal === "on" });
  if (error) return back(`/inbox/${tid}`, "Could not send the message.");
  await supabase.from("tickets").update({ updated_at: new Date().toISOString() }).eq("id", p.data.ticket_id).eq("org_id", orgId);
  if (p.data.internal !== "on") await emitTicketEvent(orgId, p.data.ticket_id, "new_message");
  revalidatePath(`/inbox/${tid}`);
  redirect(`/inbox/${tid}`);
}

export async function updateTicket(fd: FormData) {
  const p = updateSchema.safeParse(Object.fromEntries(fd));
  const tid = String(fd.get("ticket_id") ?? "");
  if (!p.success) return back(`/inbox/${tid}`, "Invalid status or priority.");
  const { supabase, user, orgId } = await requireOrg();
  const { data: prev } = await supabase.from("tickets").select("priority").eq("id", p.data.ticket_id).eq("org_id", orgId).maybeSingle();
  const { error } = await supabase.from("tickets").update({ status: p.data.status, priority: p.data.priority, assignee_id: p.data.assignee || null, updated_at: new Date().toISOString() }).eq("id", p.data.ticket_id).eq("org_id", orgId);
  if (error) return back(`/inbox/${tid}`, "Could not update the ticket.");
  await supabase.from("ticket_events").insert({ org_id: orgId, ticket_id: p.data.ticket_id, actor_id: user.id, type: "updated", data: { status: p.data.status, priority: p.data.priority, assignee: p.data.assignee || null } });
  await emitTicketEvent(orgId, p.data.ticket_id, "ticket_updated");
  if (prev && prev.priority !== p.data.priority) await emitTicketEvent(orgId, p.data.ticket_id, "priority_changed");
  revalidatePath(`/inbox/${tid}`);
  redirect(`/inbox/${tid}`);
}

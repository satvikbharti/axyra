import Link from "next/link";
import { notFound } from "next/navigation";
import { addMessage, updateTicket } from "../actions";
import { AiPanel } from "@/components/ai-panel";
import { TicketRealtime } from "@/components/ticket-realtime";
import { requireOrg } from "@/lib/org";
import { PRIORITIES, STATUSES, priorityLabel, statusLabel, type Priority, type Status } from "@/lib/tickets";

const fmt = (d: string) => new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(d));
const field = "h-9 rounded-btn border border-line bg-surface px-2.5 text-sm";
type Ticket = { id: string; number: number; subject: string; description: string | null; status: Status; priority: Priority; assignee_id: string | null; created_at: string; customers: { name: string; email: string } | null };
type Msg = { id: string; body: string; is_internal: boolean; created_at: string; author_id: string | null };

export default async function TicketPage({ params, searchParams }: { params: Promise<{ ticketId: string }>; searchParams: Promise<{ error?: string; draft?: string; ai_error?: string }> }) {
  const { ticketId } = await params;
  const { error, draft: draftId, ai_error: aiError } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(ticketId)) notFound();
  const { supabase, user, orgId } = await requireOrg();
  const { data } = await supabase.from("tickets").select("id, number, subject, description, status, priority, assignee_id, created_at, customers(name, email)").eq("id", ticketId).eq("org_id", orgId).maybeSingle();
  if (!data) notFound();
  const t = data as unknown as Ticket;
  const { data: ms } = await supabase.from("messages").select("id, body, is_internal, created_at, author_id").eq("ticket_id", ticketId).eq("org_id", orgId).order("created_at", { ascending: true });
  const messages = (ms ?? []) as Msg[];
  const { data: mem } = await supabase.from("memberships").select("user_id").eq("org_id", orgId);
  const memberIds = (mem ?? []).map((x) => x.user_id as string);
  const { data: profs } = await supabase.from("profiles").select("id, full_name").in("id", memberIds);
  const names = new Map((profs ?? []).map((p) => [p.id as string, (p.full_name as string | null) || "Unnamed"]));
  const { data: an } = await supabase.from("ai_analyses").select("id, category, sentiment, summary, suggested_reply, details").eq("ticket_id", ticketId).eq("org_id", orgId).order("created_at", { ascending: false }).limit(1).maybeSingle();
  const draft = draftId && an && an.id === draftId ? ((an.suggested_reply as string | null) ?? "") : "";

  return (
    <div className="mx-auto max-w-3xl">
      <TicketRealtime ticketId={t.id} />
      <Link href="/inbox" className="text-sm text-muted hover:text-fg">← Inbox</Link>
      <h1 className="mt-3 font-display text-xl font-semibold">{t.subject}</h1>
      <p className="mt-1 text-sm text-muted">#{t.number} · {t.customers?.name} ({t.customers?.email}) · {fmt(t.created_at)}</p>
      <form action={updateTicket} className="mt-5 flex flex-wrap items-center gap-2">
        <input type="hidden" name="ticket_id" value={t.id} />
        <select name="status" defaultValue={t.status} aria-label="Status" className={field}>{STATUSES.map((s) => <option key={s} value={s}>{statusLabel[s]}</option>)}</select>
        <select name="priority" defaultValue={t.priority} aria-label="Priority" className={field}>{PRIORITIES.map((p) => <option key={p} value={p}>{priorityLabel[p]}</option>)}</select>
        <select name="assignee" defaultValue={t.assignee_id ?? ""} aria-label="Assignee" className={field}><option value="">Unassigned</option>{memberIds.map((id) => <option key={id} value={id}>{names.get(id) ?? "Unnamed"}</option>)}</select>
        <button className="h-9 rounded-btn border border-line px-3 text-sm">Save</button>
      </form>
      {t.description && <p className="mt-6 whitespace-pre-wrap border-l-2 border-line pl-4 text-sm">{t.description}</p>}
      <ol className="mt-6 space-y-4">
        {messages.map((m) => (
          <li key={m.id} className={m.is_internal ? "rounded-card bg-warning/10 p-3" : "p-1"}>
            <p className="text-xs text-muted">{m.author_id === user.id ? "You" : (m.author_id && names.get(m.author_id)) || "Teammate"}{m.is_internal && " · Internal note"} · {fmt(m.created_at)}</p>
            <p className="mt-1 whitespace-pre-wrap text-sm">{m.body}</p>
          </li>
        ))}
      </ol>
      <AiPanel ticketId={t.id} analysis={an} error={aiError} />
      <form action={addMessage} className="mt-8 space-y-3 border-t border-line pt-5">
        <input type="hidden" name="ticket_id" value={t.id} />
        <textarea name="body" rows={4} required aria-label="Message" defaultValue={draft} placeholder="Write a reply or internal note" className="w-full rounded-btn border border-line bg-surface px-3 py-2 text-sm" />
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" name="internal" /> Internal note</label>
          <button className="h-9 rounded-btn bg-accent px-4 text-sm font-medium text-bg">Send</button>
        </div>
      </form>
    </div>
  );
}

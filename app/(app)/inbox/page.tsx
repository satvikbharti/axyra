import Link from "next/link";
import { PriorityBadge, StatusBadge } from "@/components/badges";
import { requireOrg } from "@/lib/org";
import { PRIORITIES, STATUSES, priorityLabel, statusLabel, type Priority, type Status } from "@/lib/tickets";

export const metadata = { title: "Inbox" };
const PAGE = 25;
type Row = { id: string; number: number; subject: string; status: Status; priority: Priority; updated_at: string; customers: { name: string; email: string } | null };
const field = "h-9 rounded-btn border border-line bg-surface px-2.5 text-sm";

export default async function Inbox({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { supabase, orgId } = await requireOrg();
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const q = (sp.q ?? "").trim().slice(0, 100);
  const status = STATUSES.find((s) => s === sp.status);
  const priority = PRIORITIES.find((p) => p === sp.priority);
  let query = supabase.from("tickets").select("id, number, subject, status, priority, updated_at, customers(name, email)", { count: "exact" })
    .eq("org_id", orgId).order("updated_at", { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1);
  if (status) query = query.eq("status", status);
  if (priority) query = query.eq("priority", priority);
  if (q) query = query.ilike("subject", `%${q.replace(/[%_\\]/g, "\\$&")}%`);
  const { data, count, error } = await query;
  const rows = (data ?? []) as unknown as Row[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const href = (n: number) => { const u = new URLSearchParams(); if (q) u.set("q", q); if (status) u.set("status", status); if (priority) u.set("priority", priority); u.set("page", String(n)); return `/inbox?${u}`; };

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl font-semibold">Inbox</h1>
        <Link href="/inbox/new" className="rounded-btn bg-accent px-3.5 py-2 text-sm font-medium text-bg">New ticket</Link>
      </div>
      <form className="mt-5 flex flex-wrap gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Search subjects" aria-label="Search subjects" className={`${field} min-w-0 flex-1 basis-48`} />
        <select name="status" defaultValue={status ?? ""} aria-label="Status" className={field}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{statusLabel[s]}</option>)}</select>
        <select name="priority" defaultValue={priority ?? ""} aria-label="Priority" className={field}><option value="">All priorities</option>{PRIORITIES.map((p) => <option key={p} value={p}>{priorityLabel[p]}</option>)}</select>
        <button className="h-9 rounded-btn border border-line px-3 text-sm">Apply</button>
      </form>
      {error ? <p className="mt-6 text-sm text-danger">Could not load tickets. Try again.</p> : rows.length === 0 ? (
        <p className="mt-6 rounded-card border border-dashed border-line p-6 text-sm text-muted">{q || status || priority ? "No tickets match these filters." : "No tickets yet. Create the first one."}</p>
      ) : (
        <ul className="mt-5 divide-y divide-line border-y border-line">
          {rows.map((t) => (
            <li key={t.id}>
              <Link href={`/inbox/${t.id}`} className="flex flex-col gap-1 px-1 py-3 hover:bg-subtle sm:flex-row sm:items-center sm:gap-4">
                <span className="w-14 shrink-0 text-xs text-muted">#{t.number}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{t.subject}</span><span className="block truncate text-xs text-muted">{t.customers?.name} · {t.customers?.email}</span></span>
                <span className="flex items-center gap-4"><PriorityBadge value={t.priority} /><StatusBadge value={t.status} /></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <nav className="mt-4 flex items-center justify-between text-sm text-muted" aria-label="Pagination">
        <span>{count ?? 0} tickets · page {page} of {pages}</span>
        <span className="flex gap-3">{page > 1 && <Link href={href(page - 1)} className="hover:text-fg">Previous</Link>}{page < pages && <Link href={href(page + 1)} className="hover:text-fg">Next</Link>}</span>
      </nav>
    </div>
  );
}

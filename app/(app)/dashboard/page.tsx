import Link from "next/link";
import { Bars } from "@/components/bars";
import { requireOrg } from "@/lib/org";
import { PRIORITIES, STATUSES, priorityLabel, statusLabel } from "@/lib/tickets";

export const metadata = { title: "Dashboard" };
const RANGES = [7, 30, 90] as const;
const OPEN = ["open", "in_progress", "waiting_customer"];
type Ev = { id: string; type: string; created_at: string; tickets: { id: string; number: number; subject: string } | null };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const sp = await searchParams;
  const days = RANGES.find((r) => String(r) === sp.range) ?? 30;
  const { supabase, orgId } = await requireOrg();
  const since = new Date(Date.now() - days * 864e5);
  const [tk, ev] = await Promise.all([
    // Distributions use up to 5,000 most recent tickets in range; the total is an exact count.
    supabase.from("tickets").select("created_at, status, priority", { count: "exact" }).eq("org_id", orgId).gte("created_at", since.toISOString()).order("created_at", { ascending: false }).limit(5000),
    supabase.from("ticket_events").select("id, type, created_at, tickets(id, number, subject)").eq("org_id", orgId).order("created_at", { ascending: false }).limit(8),
  ]);
  if (tk.error) return <p className="text-sm text-danger">Could not load the dashboard. Try again.</p>;
  const rows = tk.data ?? [];
  const events = (ev.data ?? []) as unknown as Ev[];
  const total = tk.count ?? rows.length;
  const open = rows.filter((r) => OPEN.includes(r.status)).length;
  const resolved = rows.filter((r) => r.status === "resolved" || r.status === "closed").length;
  const urgent = rows.filter((r) => r.priority === "urgent" && OPEN.includes(r.status)).length;
  const buckets = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) buckets.set(new Date(Date.now() - i * 864e5).toISOString().slice(0, 10), 0);
  for (const r of rows) { const k = String(r.created_at).slice(0, 10); if (buckets.has(k)) buckets.set(k, (buckets.get(k) ?? 0) + 1); }
  const series = [...buckets.entries()];
  const peak = Math.max(1, ...series.map((s) => s[1]));
  const kpis: [string, number][] = [["Tickets", total], ["Open", open], ["Resolved", resolved], ["Urgent open", urgent]];

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl font-semibold">Dashboard</h1>
        <nav aria-label="Date range" className="flex gap-1 text-sm">
          {RANGES.map((r) => <Link key={r} href={`/dashboard?range=${r}`} aria-current={r === days ? "true" : undefined} className={`rounded-btn px-2.5 py-1 ${r === days ? "bg-surface text-fg" : "text-muted hover:text-fg"}`}>{r}d</Link>)}
        </nav>
      </div>
      {total === 0 ? (
        <p className="mt-6 rounded-card border border-dashed border-line p-6 text-sm text-muted">No tickets in the last {days} days. <Link href="/inbox/new" className="text-fg underline">Create a ticket</Link> to see analytics.</p>
      ) : (<>
        <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-4">
          {kpis.map(([k, v]) => <div key={k} className="bg-bg p-4"><dt className="text-xs text-muted">{k}</dt><dd className="mt-1 text-2xl font-semibold tabular-nums">{v}</dd></div>)}
        </dl>
        <section className="mt-8" aria-label="Ticket volume">
          <h2 className="text-sm font-medium">Ticket volume</h2>
          <div className="mt-3 flex h-28 items-end gap-px" role="img" aria-label={`Tickets per day over ${days} days, peak ${peak}`}>
            {series.map(([d, n]) => <span key={d} title={`${d}: ${n}`} className="flex-1 rounded-t-sm bg-accent/70" style={{ height: `${Math.max(n ? 4 : 1, (n / peak) * 100)}%` }} />)}
          </div>
          <div className="mt-1 flex justify-between text-xs text-muted"><span>{series[0]?.[0]}</span><span>{series.at(-1)?.[0]}</span></div>
        </section>
        <div className="mt-8 grid gap-8 md:grid-cols-2">
          <section><h2 className="mb-3 text-sm font-medium">By status</h2><Bars rows={STATUSES.map((s) => [statusLabel[s], rows.filter((r) => r.status === s).length])} /></section>
          <section><h2 className="mb-3 text-sm font-medium">By priority</h2><Bars rows={PRIORITIES.map((p) => [priorityLabel[p], rows.filter((r) => r.priority === p).length])} /></section>
        </div>
      </>)}
      <section className="mt-8">
        <h2 className="text-sm font-medium">Recent activity</h2>
        {events.length === 0 ? <p className="mt-2 text-sm text-muted">Nothing yet.</p> : (
          <ul className="mt-2 divide-y divide-line border-y border-line text-sm">
            {events.map((e) => (
              <li key={e.id} className="flex justify-between gap-4 py-2.5">
                <span className="min-w-0 truncate">{e.tickets ? <Link href={`/inbox/${e.tickets.id}`} className="hover:underline">#{e.tickets.number} {e.tickets.subject}</Link> : "Ticket"} <span className="text-muted">{e.type}</span></span>
                <time dateTime={e.created_at} className="shrink-0 text-xs text-muted">{new Intl.DateTimeFormat("en-US", { dateStyle: "short", timeStyle: "short" }).format(new Date(e.created_at))}</time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

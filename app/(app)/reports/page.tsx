import Link from "next/link";
import { Bars } from "@/components/bars";
import { fmtDuration } from "@/lib/format";
import { requireOrg } from "@/lib/org";
export const metadata = { title: "Reports" };
const RANGES = [7, 30, 90] as const;
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
type Row = { created_at: string; status: string; category: string | null; assignee_id: string | null; first_response_at: string | null; resolved_at: string | null };

export default async function Reports({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const sp = await searchParams;
  const days = RANGES.find((r) => String(r) === sp.range) ?? 30;
  const { supabase, orgId } = await requireOrg();
  const since = new Date(Date.now() - days * 864e5).toISOString();
  const { data, error } = await supabase.from("tickets").select("created_at, status, category, assignee_id, first_response_at, resolved_at").eq("org_id", orgId).gte("created_at", since).limit(5000);
  if (error) return <p className="text-sm text-danger">Could not load reports.</p>;
  const rows = (data ?? []) as Row[];
  const ms = (a: string, b: string) => new Date(b).getTime() - new Date(a).getTime();
  const frt = rows.filter((r) => r.first_response_at).map((r) => ms(r.created_at, r.first_response_at!));
  const res = rows.filter((r) => r.resolved_at).map((r) => ms(r.created_at, r.resolved_at!));
  const agents = new Map<string, { assigned: number; resolved: number; frt: number[] }>();
  for (const r of rows) {
    if (!r.assignee_id) continue;
    const a = agents.get(r.assignee_id) ?? { assigned: 0, resolved: 0, frt: [] };
    a.assigned++; if (r.resolved_at) a.resolved++; if (r.first_response_at) a.frt.push(ms(r.created_at, r.first_response_at));
    agents.set(r.assignee_id, a);
  }
  const { data: profs } = await supabase.from("profiles").select("id, full_name").in("id", [...agents.keys()]);
  const names = new Map((profs ?? []).map((p) => [p.id as string, (p.full_name as string | null) || "Unnamed"]));
  const cats = new Map<string, number>();
  for (const r of rows) { const k = r.category ?? "Unclassified"; cats.set(k, (cats.get(k) ?? 0) + 1); }
  const kpis: [string, string][] = [["Tickets", String(rows.length)], ["Avg first response", fmtDuration(avg(frt))], ["Avg resolution", fmtDuration(avg(res))]];

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl font-semibold">Reports</h1>
        <nav aria-label="Date range" className="flex gap-1 text-sm">{RANGES.map((r) => <Link key={r} href={`/reports?range=${r}`} className={`rounded-btn px-2.5 py-1 ${r === days ? "bg-surface text-fg" : "text-muted hover:text-fg"}`}>{r}d</Link>)}</nav>
      </div>
      <dl className="mt-6 grid grid-cols-3 gap-px overflow-hidden rounded-card border border-line bg-line">
        {kpis.map(([k, v]) => <div key={k} className="bg-bg p-4"><dt className="text-xs text-muted">{k}</dt><dd className="mt-1 text-2xl font-semibold tabular-nums">{v}</dd></div>)}
      </dl>
      <p className="mt-2 text-xs text-muted">First response = first non-internal reply by an agent. Customer satisfaction is not measured yet (needs a survey flow).</p>
      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <section><h2 className="mb-3 text-sm font-medium">By category</h2>{rows.length ? <Bars rows={[...cats.entries()]} /> : <p className="text-sm text-muted">No data.</p>}</section>
        <section>
          <h2 className="mb-3 text-sm font-medium">Agents</h2>
          {agents.size === 0 ? <p className="text-sm text-muted">No assigned tickets in this period.</p> : (
            <table className="w-full text-sm"><thead className="text-left text-xs text-muted"><tr><th className="pb-2 font-normal">Agent</th><th className="pb-2 font-normal">Assigned</th><th className="pb-2 font-normal">Resolved</th><th className="pb-2 font-normal">Avg reply</th></tr></thead>
              <tbody className="divide-y divide-line">{[...agents.entries()].map(([id, a]) => <tr key={id}><td className="py-2">{names.get(id) ?? "Unnamed"}</td><td className="tabular-nums">{a.assigned}</td><td className="tabular-nums">{a.resolved}</td><td className="tabular-nums">{fmtDuration(avg(a.frt))}</td></tr>)}</tbody></table>
          )}
        </section>
      </div>
    </div>
  );
}

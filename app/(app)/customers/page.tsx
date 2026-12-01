import Link from "next/link";
import { requireOrg } from "@/lib/org";
export const metadata = { title: "Customers" };
const PAGE = 25;
export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams;
  const { supabase, orgId } = await requireOrg();
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const q = (sp.q ?? "").replace(/[,()%_\\*"]/g, "").trim().slice(0, 80);
  let query = supabase.from("customers").select("id, name, email, created_at", { count: "exact" }).eq("org_id", orgId).order("created_at", { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1);
  if (q) query = query.or(`name.ilike.%${q}%,email.ilike.%${q}%`);
  const { data, count, error } = await query;
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const href = (n: number) => `/customers?${new URLSearchParams({ ...(q ? { q } : {}), page: String(n) })}`;
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-display text-xl font-semibold">Customers</h1>
      <form className="mt-5 flex gap-2" role="search"><input name="q" defaultValue={q} placeholder="Search name or email" aria-label="Search customers" className="h-9 min-w-0 flex-1 rounded-btn border border-line bg-surface px-2.5 text-sm" /><button className="h-9 rounded-btn border border-line px-3 text-sm">Search</button></form>
      {error ? <p className="mt-6 text-sm text-danger">Could not load customers.</p> : !data?.length ? (
        <p className="mt-6 rounded-card border border-dashed border-line p-6 text-sm text-muted">{q ? "No customers match." : "Customers appear here when you create tickets."}</p>
      ) : (
        <ul className="mt-5 divide-y divide-line border-y border-line text-sm">
          {data.map((c) => <li key={c.id} className="flex flex-col py-3 sm:flex-row sm:justify-between"><span className="font-medium">{c.name}</span><span className="text-muted">{c.email}</span></li>)}
        </ul>
      )}
      <nav className="mt-4 flex justify-between text-sm text-muted" aria-label="Pagination"><span>{count ?? 0} customers · page {page} of {pages}</span><span className="flex gap-3">{page > 1 && <Link href={href(page - 1)}>Previous</Link>}{page < pages && <Link href={href(page + 1)}>Next</Link>}</span></nav>
    </div>
  );
}

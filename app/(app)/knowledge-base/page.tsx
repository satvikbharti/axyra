import { requireOrg } from "@/lib/org";
import { createArticle, deleteArticle } from "./actions";
export const metadata = { title: "Knowledge base" };
const input = "mt-1.5 w-full rounded-btn border border-line bg-surface px-3 text-sm";
export default async function KnowledgeBase({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { supabase, orgId } = await requireOrg();
  const { data, error: qe } = await supabase.from("knowledge_articles").select("id, title, body, published").eq("org_id", orgId).order("created_at", { ascending: false }).limit(100);
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-xl font-semibold">Knowledge base</h1>
      <p className="mt-1 text-sm text-muted">Published articles are what AI replies will be grounded in.</p>
      {qe ? <p className="mt-6 text-sm text-danger">Could not load articles.</p> : !data?.length ? <p className="mt-6 rounded-card border border-dashed border-line p-6 text-sm text-muted">No articles yet.</p> : (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {data.map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-4 py-3">
              <div className="min-w-0"><p className="text-sm font-medium">{a.title} <span className="ml-1 text-xs font-normal text-muted">{a.published ? "Published" : "Draft"}</span></p><p className="mt-1 line-clamp-2 text-sm text-muted">{a.body}</p></div>
              <form action={deleteArticle}><input type="hidden" name="id" value={a.id} /><button className="text-sm text-muted hover:text-danger">Delete</button></form>
            </li>
          ))}
        </ul>
      )}
      <form action={createArticle} className="mt-10 space-y-4">
        <h2 className="text-sm font-medium">New article</h2>
        <label className="block text-sm font-medium">Title<input name="title" required className={`${input} h-10`} /></label>
        <label className="block text-sm font-medium">Content<textarea name="body" rows={8} required className={`${input} py-2`} /></label>
        <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" name="published" /> Publish</label>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <button className="h-10 rounded-btn bg-accent px-4 text-sm font-medium text-bg">Save article</button>
      </form>
    </div>
  );
}

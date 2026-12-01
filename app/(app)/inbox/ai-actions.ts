"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { AiError, analyze, classifyError, getModel, isAiConfigured, type Analysis } from "@/lib/ai";
import { requireOrg } from "@/lib/org";

const HOURLY_LIMIT = 30; // app-level guard; Gemini's own free-tier limits are usually lower and surface as a "quota" error

export async function runAnalysis(fd: FormData) {
  const id = z.string().uuid().safeParse(fd.get("ticket_id"));
  if (!id.success) return;
  const path = `/inbox/${id.data}`;
  const fail = (m: string): never => redirect(`${path}?ai_error=${encodeURIComponent(m)}`);
  if (!isAiConfigured()) return fail(new AiError("not_configured").message);
  const { supabase, orgId } = await requireOrg();
  const since = new Date(Date.now() - 36e5).toISOString();
  const { count } = await supabase.from("ai_analyses").select("id", { count: "exact", head: true }).eq("org_id", orgId).gte("created_at", since);
  if ((count ?? 0) >= HOURLY_LIMIT) return fail("Hourly AI limit reached. Try again later.");
  const { data: t } = await supabase.from("tickets").select("subject, description").eq("id", id.data).eq("org_id", orgId).maybeSingle();
  if (!t) return fail("Ticket not found.");
  const { data: ms } = await supabase.from("messages").select("body, is_internal").eq("ticket_id", id.data).eq("org_id", orgId).order("created_at").limit(50);
  const query = String(t.subject).split(/\s+/).filter((w) => /^[\p{L}\p{N}]{3,}$/u.test(w)).slice(0, 8).join(" or ");
  const { data: arts } = query
    ? await supabase.from("knowledge_articles").select("id, title, body").eq("org_id", orgId).eq("published", true).textSearch("search", query, { type: "websearch", config: "english" }).limit(3)
    : { data: [] };

  let result: Analysis | null = null;
  let errorMessage: string | null = null;
  try {
    result = await analyze({ subject: t.subject as string, description: (t.description as string | null) ?? "", messages: (ms ?? []).map((m) => `${m.is_internal ? "[internal] " : ""}${m.body as string}`), articles: (arts ?? []) as { id: string; title: string; body: string }[] });
  } catch (e) {
    const err = classifyError(e);
    console.error("[ai] analysis failed:", err.code, err.detail ?? "");
    errorMessage = err.message;
  }
  if (!result) return fail(errorMessage ?? new AiError("unknown").message);

  const { error } = await supabase.from("ai_analyses").insert({ org_id: orgId, ticket_id: id.data, category: result.category, priority: result.priority, sentiment: result.sentiment, summary: result.summary, suggested_reply: result.suggested_reply, model: getModel(), details: { unresolved: result.unresolved, next_actions: result.next_actions, used_article_ids: result.used_article_ids } });
  if (error) return fail("Could not save the analysis.");
  await supabase.from("tickets").update({ category: result.category }).eq("id", id.data).eq("org_id", orgId);
  redirect(path);
}

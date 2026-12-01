"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireOrg } from "@/lib/org";

const schema = z.object({ title: z.string().trim().min(3, "Title is too short.").max(200), body: z.string().trim().min(10, "Write a bit more.").max(50000), published: z.string().optional() });

export async function createArticle(fd: FormData) {
  const p = schema.safeParse(Object.fromEntries(fd));
  if (!p.success) redirect(`/knowledge-base?error=${encodeURIComponent(p.error.issues[0]?.message ?? "Invalid input.")}`);
  const { supabase, orgId } = await requireOrg();
  const { error } = await supabase.from("knowledge_articles").insert({ org_id: orgId, title: p.data.title, body: p.data.body, published: p.data.published === "on" });
  if (error) redirect("/knowledge-base?error=Could%20not%20save%20the%20article.");
  revalidatePath("/knowledge-base");
  redirect("/knowledge-base");
}

export async function deleteArticle(fd: FormData) {
  const id = z.string().uuid().safeParse(fd.get("id"));
  if (!id.success) return;
  const { supabase, orgId } = await requireOrg();
  await supabase.from("knowledge_articles").delete().eq("id", id.data).eq("org_id", orgId);
  revalidatePath("/knowledge-base");
}

"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOrg } from "@/lib/org";
const schema = z.object({ user_id: z.string().uuid(), role: z.enum(["admin", "agent", "viewer"]) });
export async function changeRole(fd: FormData) {
  const p = schema.safeParse(Object.fromEntries(fd));
  if (!p.success) return;
  const { supabase, orgId } = await requireOrg();
  await supabase.from("memberships").update({ role: p.data.role }).eq("org_id", orgId).eq("user_id", p.data.user_id); // RLS: admins only, never owners
  revalidatePath("/team");
}

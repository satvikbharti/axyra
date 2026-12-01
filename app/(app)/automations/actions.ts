"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { TRIGGERS, conditionSchema, actionSchema } from "@/lib/automation";
import { requireOrg } from "@/lib/org";

const form = z.object({
  name: z.string().trim().min(2, "Name is too short.").max(100),
  trigger: z.enum(TRIGGERS),
  c_field: z.string().optional(), c_op: z.string().optional(), c_value: z.string().trim().optional(),
  a_type: z.string(), a_assignee: z.string().optional(), a_priority: z.string().optional(), a_note: z.string().trim().max(2000).optional(),
});
const fail = (m: string): never => redirect(`/automations?error=${encodeURIComponent(m)}`);

export async function createRule(fd: FormData) {
  const p = form.safeParse(Object.fromEntries(fd));
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Invalid input.");
  const d = p.data;
  const conditions = d.c_field ? [conditionSchema.safeParse({ field: d.c_field, op: d.c_op, value: d.c_op === "eq" ? d.c_value : undefined })] : [];
  const value = d.a_type === "assign" ? d.a_assignee : d.a_type === "set_priority" ? d.a_priority : d.a_type === "add_note" ? d.a_note : undefined;
  const action = actionSchema.safeParse({ type: d.a_type, value: value || undefined });
  if (!action.success || conditions.some((c) => !c.success)) return fail("Check the condition and action.");
  if (d.a_type === "assign" && !value) return fail("Choose who to assign.");
  if (d.a_type === "set_priority" && !value) return fail("Choose a priority.");
  const { supabase, orgId, role } = await requireOrg();
  if (role !== "owner" && role !== "admin") return fail("Only admins can manage automations.");
  const { error } = await supabase.from("automation_rules").insert({ org_id: orgId, name: d.name, trigger: d.trigger, conditions: conditions.map((c) => (c.success ? c.data : null)), actions: [action.data] });
  if (error) return fail("Could not save the rule.");
  revalidatePath("/automations");
  redirect("/automations");
}

export async function toggleRule(fd: FormData) {
  const id = z.string().uuid().safeParse(fd.get("id"));
  if (!id.success) return;
  const { supabase, orgId } = await requireOrg();
  await supabase.from("automation_rules").update({ enabled: fd.get("enabled") === "true" }).eq("id", id.data).eq("org_id", orgId);
  revalidatePath("/automations");
}

export async function deleteRule(fd: FormData) {
  const id = z.string().uuid().safeParse(fd.get("id"));
  if (!id.success) return;
  const { supabase, orgId } = await requireOrg();
  await supabase.from("automation_rules").delete().eq("id", id.data).eq("org_id", orgId);
  revalidatePath("/automations");
}

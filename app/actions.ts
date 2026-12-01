"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/redirect";
import { loginSchema, orgSchema, signupSchema } from "@/lib/validation";

export type FormState = { error?: string; message?: string } | undefined;

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const p = loginSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0]?.message };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(p.data);
  if (error) return { error: "Invalid email or password." };
  redirect(safeNext(fd.get("next")) ?? "/dashboard");
}

export async function signup(_: FormState, fd: FormData): Promise<FormState> {
  const p = signupSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0]?.message };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email: p.data.email, password: p.data.password, options: { data: { full_name: p.data.full_name } } });
  if (error) return { error: error.message };
  if (!data.session) return { message: "Check your email to confirm your account, then log in." };
  redirect(safeNext(fd.get("next")) ?? "/onboarding");
}

export async function createOrganization(_: FormState, fd: FormData): Promise<FormState> {
  const p = orgSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0]?.message };
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_organization", { org_name: p.data.name });
  if (error) return { error: "Could not create the workspace." };
  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

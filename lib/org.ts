import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Resolves the signed-in user and their organization, or redirects. RLS still enforces isolation in the database. */
export async function requireOrg() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("memberships").select("org_id, role").limit(1).maybeSingle();
  if (!data) redirect("/onboarding");
  return { supabase, user, orgId: data.org_id as string, role: data.role as string };
}

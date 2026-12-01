export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { createOrganization } from "@/app/actions";
import { createClient } from "@/lib/supabase/server";
export const metadata = { title: "Create workspace" };
export default async function Onboarding() {
  const supabase = await createClient();
  const { data } = await supabase.from("memberships").select("org_id").limit(1);
  if (data?.length) redirect("/dashboard");
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4">
      <h1 className="font-display text-xl font-semibold">Name your workspace</h1>
      <p className="mt-1 text-sm text-muted">Usually your company or team name.</p>
      <div className="mt-6"><AuthForm action={createOrganization} submit="Continue" fields={[{ name: "name", label: "Workspace name" }]} /></div>
    </main>
  );
}

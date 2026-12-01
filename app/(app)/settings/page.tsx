import { InviteManager } from "@/components/invite-manager";
import { requireOrg } from "@/lib/org";
import { renameOrg } from "./actions";
export const metadata = { title: "Settings" };
const input = "mt-1.5 h-10 w-full rounded-btn border border-line bg-surface px-3 text-sm";
export default async function Settings({ searchParams }: { searchParams: Promise<{ error?: string; message?: string }> }) {
  const { error, message } = await searchParams;
  const { supabase, orgId, role } = await requireOrg();
  const admin = role === "owner" || role === "admin";
  const { data: org } = await supabase.from("organizations").select("name").eq("id", orgId).maybeSingle();
  const { data: invites } = admin ? await supabase.from("invitations").select("id, email, role").eq("org_id", orgId).is("accepted_at", null).order("created_at", { ascending: false }) : { data: [] };
  return (
    <div className="mx-auto max-w-xl space-y-10">
      <h1 className="font-display text-xl font-semibold">Settings</h1>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {message && <p role="status" className="text-sm text-success">{message}</p>}
      <section>
        <h2 className="text-sm font-medium">Workspace</h2>
        <form action={renameOrg} className="mt-3 flex items-end gap-2">
          <label className="flex-1 text-sm">Name<input name="name" defaultValue={(org?.name as string | undefined) ?? ""} disabled={!admin} className={input} /></label>
          {admin && <button className="h-10 rounded-btn border border-line px-4 text-sm">Save</button>}
        </form>
      </section>
      {admin ? <InviteManager invites={(invites ?? []).map((i) => ({ id: i.id as string, email: i.email as string, role: i.role as string }))} /> : <p className="text-sm text-muted">Only admins can change workspace settings.</p>}
    </div>
  );
}

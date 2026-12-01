import { changeRole } from "./actions";
import { requireOrg } from "@/lib/org";
export const metadata = { title: "Team" };
export default async function Team() {
  const { supabase, orgId, user, role } = await requireOrg();
  const canManage = role === "owner" || role === "admin";
  const { data: mem, error } = await supabase.from("memberships").select("user_id, role").eq("org_id", orgId);
  const { data: profs } = await supabase.from("profiles").select("id, full_name").in("id", (mem ?? []).map((m) => m.user_id as string));
  const names = new Map((profs ?? []).map((p) => [p.id as string, (p.full_name as string | null) || "Unnamed"]));
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-xl font-semibold">Team</h1>
      {error ? <p className="mt-6 text-sm text-danger">Could not load the team.</p> : (
        <ul className="mt-6 divide-y divide-line border-y border-line text-sm">
          {(mem ?? []).map((m) => <li key={m.user_id as string} className="flex justify-between py-3"><span>{names.get(m.user_id as string)}{m.user_id === user.id && <span className="text-muted"> (you)</span>}</span>{canManage && m.user_id !== user.id && m.role !== "owner" ? (
            <form action={changeRole} className="flex gap-2"><input type="hidden" name="user_id" value={m.user_id as string} /><select name="role" defaultValue={m.role as string} aria-label="Role" className="h-8 rounded-btn border border-line bg-surface px-2 text-xs">{["admin", "agent", "viewer"].map((r) => <option key={r} value={r}>{r}</option>)}</select><button className="text-xs text-muted hover:text-fg">Save</button></form>
          ) : <span className="capitalize text-muted">{m.role as string}</span>}</li>)}
        </ul>
      )}
      <p className="mt-6 text-sm text-muted">Invite teammates from Settings.</p>
    </div>
  );
}

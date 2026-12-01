import { TRIGGERS, actionLabel, triggerLabel, type Action, type Condition, type Trigger } from "@/lib/automation";
import { requireOrg } from "@/lib/org";
import { PRIORITIES, priorityLabel } from "@/lib/tickets";
import { createRule, deleteRule, toggleRule } from "./actions";
export const metadata = { title: "Automations" };
const input = "mt-1.5 h-10 w-full rounded-btn border border-line bg-surface px-3 text-sm";
type Rule = { id: string; name: string; trigger: Trigger; conditions: Condition[]; actions: Action[]; enabled: boolean };
type Run = { id: string; status: string; error: string | null; attempts: number; created_at: string; automation_rules: { name: string } | null };

export default async function Automations({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { supabase, orgId, role } = await requireOrg();
  const admin = role === "owner" || role === "admin";
  const [rules, runs, mem] = await Promise.all([
    supabase.from("automation_rules").select("id, name, trigger, conditions, actions, enabled").eq("org_id", orgId).order("created_at", { ascending: false }),
    supabase.from("automation_runs").select("id, status, error, attempts, created_at, automation_rules(name)").eq("org_id", orgId).order("created_at", { ascending: false }).limit(10),
    supabase.from("memberships").select("user_id").eq("org_id", orgId),
  ]);
  const ids = (mem.data ?? []).map((m) => m.user_id as string);
  const { data: profs } = await supabase.from("profiles").select("id, full_name").in("id", ids);
  const names = new Map((profs ?? []).map((p) => [p.id as string, (p.full_name as string | null) || "Unnamed"]));
  const list = (rules.data ?? []) as unknown as Rule[];
  const history = (runs.data ?? []) as unknown as Run[];
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-xl font-semibold">Automations</h1>
      <p className="mt-1 text-sm text-muted">When a trigger fires and conditions match, actions run in the background with retries.</p>
      {rules.error ? <p className="mt-6 text-sm text-danger">Could not load rules.</p> : list.length === 0 ? <p className="mt-6 rounded-card border border-dashed border-line p-6 text-sm text-muted">No rules yet.</p> : (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {list.map((r) => (
            <li key={r.id} className="flex items-start justify-between gap-4 py-3 text-sm">
              <div className="min-w-0"><p className="font-medium">{r.name}{!r.enabled && <span className="ml-2 text-xs font-normal text-muted">Disabled</span>}</p>
                <p className="mt-1 text-xs text-muted">{triggerLabel[r.trigger]} → {r.actions.map((a) => actionLabel[a.type]).join(", ")}{r.conditions.length ? ` · ${r.conditions.length} condition(s)` : ""}</p></div>
              {admin && <div className="flex shrink-0 gap-3 text-xs">
                <form action={toggleRule}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="enabled" value={String(!r.enabled)} /><button className="text-muted hover:text-fg">{r.enabled ? "Disable" : "Enable"}</button></form>
                <form action={deleteRule}><input type="hidden" name="id" value={r.id} /><button className="text-muted hover:text-danger">Delete</button></form></div>}
            </li>
          ))}
        </ul>
      )}
      {admin && (
        <form action={createRule} className="mt-10 space-y-4">
          <h2 className="text-sm font-medium">New rule</h2>
          <label className="block text-sm font-medium">Name<input name="name" required className={input} /></label>
          <label className="block text-sm font-medium">When<select name="trigger" className={input}>{TRIGGERS.map((t) => <option key={t} value={t}>{triggerLabel[t]}</option>)}</select></label>
          <fieldset className="grid gap-2 sm:grid-cols-3"><legend className="mb-1 text-sm font-medium">Only if (optional)</legend>
            <select name="c_field" aria-label="Field" className={input}><option value="">Always</option><option value="priority">Priority</option><option value="category">Category</option><option value="status">Status</option><option value="assignee">Assignee</option></select>
            <select name="c_op" aria-label="Operator" className={input}><option value="eq">equals</option><option value="empty">is empty</option></select>
            <input name="c_value" aria-label="Value" placeholder="e.g. urgent, billing, open" className={input} /></fieldset>
          <fieldset className="grid gap-2 sm:grid-cols-2"><legend className="mb-1 text-sm font-medium">Then</legend>
            <select name="a_type" aria-label="Action" className={`${input} sm:col-span-2`}>{(Object.keys(actionLabel) as Action["type"][]).map((a) => <option key={a} value={a}>{actionLabel[a]}</option>)}</select>
            <select name="a_assignee" aria-label="Assign to" className={input}><option value="">Assign to…</option>{ids.map((id) => <option key={id} value={id}>{names.get(id) ?? "Unnamed"}</option>)}</select>
            <select name="a_priority" aria-label="Priority" className={input}><option value="">Priority…</option>{PRIORITIES.map((p) => <option key={p} value={p}>{priorityLabel[p]}</option>)}</select>
            <input name="a_note" aria-label="Note text" placeholder="Note text (for Add internal note)" className={`${input} sm:col-span-2`} /></fieldset>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <button className="h-10 rounded-btn bg-accent px-4 text-sm font-medium text-bg">Create rule</button>
        </form>
      )}
      <section className="mt-10"><h2 className="text-sm font-medium">Recent runs</h2>
        {history.length === 0 ? <p className="mt-2 text-sm text-muted">No runs yet.</p> : (
          <ul className="mt-2 divide-y divide-line border-y border-line text-sm">
            {history.map((h) => <li key={h.id} className="flex justify-between gap-4 py-2.5"><span className="min-w-0 truncate">{h.automation_rules?.name ?? "Rule"} {h.error && <span className="text-danger">· {h.error}</span>}</span><span className={`shrink-0 text-xs ${h.status === "failed" ? "text-danger" : h.status === "success" ? "text-success" : "text-muted"}`}>{h.status} · {h.attempts} attempt(s)</span></li>)}
          </ul>)}
      </section>
    </div>
  );
}

"use client";
import { useActionState, useState } from "react";
import { manageInvite, revokeInvite } from "@/app/(app)/settings/actions";

type Invite = { id: string; email: string; role: string };
const input = "mt-1.5 h-10 w-full rounded-btn border border-line bg-surface px-3 text-sm";

export function InviteManager({ invites }: { invites: Invite[] }) {
  const [state, action, pending] = useActionState(manageInvite, undefined);
  const [copied, setCopied] = useState(false);
  const copy = async (text: string) => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* user can select the text */ } };
  return (
    <section>
      <h2 className="text-sm font-medium">Invite a teammate</h2>
      <form action={action} className="mt-3 flex flex-wrap items-end gap-2">
        <input type="hidden" name="intent" value="create" />
        <label className="min-w-0 flex-1 basis-48 text-sm">Email<input name="email" type="email" required className={input} /></label>
        <label className="text-sm">Role<select name="role" defaultValue="agent" className={`${input} w-auto`}><option value="admin">Admin</option><option value="agent">Agent</option><option value="viewer">Viewer</option></select></label>
        <button disabled={pending} className="h-10 rounded-btn bg-accent px-4 text-sm font-medium text-bg disabled:opacity-60">{pending ? "Sending…" : "Send invite"}</button>
      </form>
      <div aria-live="polite">
        {state?.error && <p role="alert" className="mt-3 text-sm text-danger">{state.error}</p>}
        {state?.message && <p className="mt-3 text-sm text-success">{state.message}</p>}
        {state?.link && (
          <div className="mt-2 flex gap-2">
            <input readOnly value={state.link} aria-label="Invitation link" onFocus={(e) => e.currentTarget.select()} className="h-9 min-w-0 flex-1 rounded-btn border border-line bg-surface px-2.5 text-xs" />
            <button type="button" onClick={() => copy(state.link!)} className="h-9 rounded-btn border border-line px-3 text-sm">{copied ? "Copied" : "Copy"}</button>
          </div>
        )}
      </div>
      {invites.length > 0 && (
        <ul className="mt-5 divide-y divide-line border-y border-line text-sm">
          {invites.map((i) => (
            <li key={i.id} className="flex items-center justify-between gap-3 py-2.5">
              <span className="min-w-0 truncate">{i.email} <span className="text-muted">· {i.role}</span></span>
              <span className="flex shrink-0 gap-3 text-xs">
                <form action={action}><input type="hidden" name="intent" value="link" /><input type="hidden" name="id" value={i.id} /><button className="text-muted hover:text-fg">Get new link</button></form>
                <form action={revokeInvite}><input type="hidden" name="id" value={i.id} /><button className="text-muted hover:text-danger">Revoke</button></form>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

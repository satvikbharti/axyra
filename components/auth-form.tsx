"use client";
import { useActionState } from "react";
import type { FormState } from "@/app/actions";

type Field = { name: string; label: string; type?: string; autoComplete?: string };
const input = "mt-1.5 h-10 w-full rounded-btn border border-line bg-surface px-3 text-sm placeholder:text-muted";

export function AuthForm({ action, fields, submit, hidden }: { action: (s: FormState, f: FormData) => Promise<FormState>; fields: Field[]; submit: string; hidden?: Record<string, string> }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-4" noValidate>
      {Object.entries(hidden ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {fields.map((f) => (
        <label key={f.name} className="block text-sm font-medium">
          {f.label}
          <input name={f.name} type={f.type ?? "text"} autoComplete={f.autoComplete} required className={input} />
        </label>
      ))}
      <p role="status" aria-live="polite" className={`min-h-5 text-sm ${state?.error ? "text-danger" : "text-muted"}`}>{state?.error ?? state?.message}</p>
      <button disabled={pending} className="h-10 w-full rounded-btn bg-accent text-sm font-medium text-bg disabled:opacity-60">{pending ? "Please wait…" : submit}</button>
    </form>
  );
}

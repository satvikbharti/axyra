"use client";
import { useFormStatus } from "react-dom";

/** Submit button with a loading state for the AI server action. */
export function AnalyzeButton({ label, disabled }: { label: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <>
      <button disabled={pending || disabled} aria-busy={pending} className="h-8 rounded-btn border border-line px-3 text-xs disabled:opacity-60">{pending ? "Analyzing…" : label}</button>
      {pending && <span role="status" className="sr-only">Analyzing ticket with Gemini</span>}
    </>
  );
}

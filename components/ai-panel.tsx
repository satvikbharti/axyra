import { runAnalysis } from "@/app/(app)/inbox/ai-actions";
import { AnalyzeButton } from "@/components/analyze-button";
import { isAiConfigured } from "@/lib/ai";

type A = { id: string; category: string | null; sentiment: string | null; summary: string | null; suggested_reply: string | null; details: { unresolved?: string[]; next_actions?: string[]; used_article_ids?: string[] } | null };

export function AiPanel({ ticketId, analysis, error }: { ticketId: string; analysis: A | null; error?: string }) {
  const configured = isAiConfigured();
  return (
    <section className="mt-8 border-t border-line pt-5" aria-label="AI assist">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">AI assist</h2>
        <form action={runAnalysis}><input type="hidden" name="ticket_id" value={ticketId} /><AnalyzeButton label={analysis ? "Re-analyze" : "Analyze ticket"} disabled={!configured} /></form>
      </div>
      {!configured && <p className="mt-2 text-sm text-muted">AI is not configured. Add GEMINI_API_KEY to .env.local and restart the server.</p>}
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      {analysis ? (
        <div className="mt-3 space-y-3 text-sm">
          <p className="text-xs text-muted">{analysis.category} · {analysis.sentiment} sentiment · AI-generated, review before use</p>
          <p>{analysis.summary}</p>
          {!!analysis.details?.unresolved?.length && <div><p className="text-xs text-muted">Unresolved</p><ul className="list-disc pl-5">{analysis.details.unresolved.map((u) => <li key={u}>{u}</li>)}</ul></div>}
          {!!analysis.details?.next_actions?.length && <div><p className="text-xs text-muted">Suggested next actions</p><ul className="list-disc pl-5">{analysis.details.next_actions.map((u) => <li key={u}>{u}</li>)}</ul></div>}
          <div><p className="text-xs text-muted">Suggested reply{analysis.details?.used_article_ids?.length ? ` · grounded in ${analysis.details.used_article_ids.length} article(s)` : " · not grounded in any article, verify facts"}</p><p className="mt-1 whitespace-pre-wrap rounded-card bg-subtle p-3">{analysis.suggested_reply}</p>
            <a href={`?draft=${analysis.id}`} className="mt-2 inline-block text-xs underline">Use as draft</a></div>
        </div>
      ) : configured && !error && <p className="mt-2 text-sm text-muted">Classify, summarize and draft a reply. Nothing is sent to customers automatically.</p>}
    </section>
  );
}

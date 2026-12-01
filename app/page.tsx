import Link from "next/link";
import { MarketingHeader } from "@/components/marketing-header";

const features = [
  ["Shared inbox", "Every customer conversation in one fast, searchable workspace."],
  ["AI triage", "Category, priority and sentiment detected on arrival, with validated output."],
  ["Grounded replies", "Suggestions drawn from your knowledge base. Agents approve before anything is sent."],
  ["Automations", "Trigger, condition, action rules with run history and SLA monitoring."],
] as const;

export default function Home() {
  return (
    <div className="min-h-dvh">
      <MarketingHeader />
      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        <section className="py-20 sm:py-28">
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
            Intelligent support.<br />Effortlessly resolved.
          </h1>
          <p className="mt-5 max-w-xl text-base text-muted sm:text-lg">
            Axyra triages tickets, drafts grounded replies and automates routine work, so your team can focus on the customers who need a human.
          </p>
          <div className="mt-8 flex gap-3">
            <Link href="/signup" className="rounded-btn bg-accent px-5 py-2.5 text-sm font-medium text-bg">Start free</Link>
            <Link href="/dashboard" className="rounded-btn border border-line px-5 py-2.5 text-sm">View dashboard</Link>
          </div>
        </section>
        <section className="grid gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-2">
          {features.map(([t, d]) => (
            <div key={t} className="bg-bg p-6">
              <h2 className="text-sm font-medium">{t}</h2>
              <p className="mt-1.5 text-sm text-muted">{d}</p>
            </div>
          ))}
        </section>
      </main>
      <footer className="mx-auto max-w-6xl px-4 py-12 text-xs text-muted sm:px-6">© Axyra</footer>
    </div>
  );
}

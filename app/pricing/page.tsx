import Link from "next/link";
import { MarketingHeader } from "@/components/marketing-header";
export const metadata = { title: "Pricing", description: "Simple pricing for support teams of every size." };
// Placeholder plans and prices: edit before launch. Billing is not implemented.
const plans = [
  { name: "Starter", price: "$0", note: "For trying Axyra", items: ["1 workspace", "Up to 3 agents", "Shared inbox", "Knowledge base"] },
  { name: "Team", price: "$29", note: "per agent / month", items: ["Unlimited agents", "AI triage and suggestions", "Automations", "Reports"] },
  { name: "Business", price: "Custom", note: "For larger teams", items: ["SLA monitoring", "Audit logs", "Priority support", "Custom integrations"] },
];
export default function Pricing() {
  return (
    <div className="min-h-dvh">
      <MarketingHeader />
      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Pricing</h1>
        <p className="mt-3 text-muted">Start free. Upgrade when your team grows.</p>
        <div className="mt-10 grid gap-px overflow-hidden rounded-card border border-line bg-line md:grid-cols-3">
          {plans.map((p) => (
            <section key={p.name} className="bg-bg p-6">
              <h2 className="text-sm font-medium">{p.name}</h2>
              <p className="mt-3 text-3xl font-semibold">{p.price}</p><p className="text-xs text-muted">{p.note}</p>
              <ul className="mt-5 space-y-2 text-sm text-muted">{p.items.map((i) => <li key={i}>{i}</li>)}</ul>
              <Link href="/signup" className="mt-6 inline-block rounded-btn border border-line px-4 py-2 text-sm">Get started</Link>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}

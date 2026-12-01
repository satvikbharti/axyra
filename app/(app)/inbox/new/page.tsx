import { createTicket } from "../actions";
import { PRIORITIES, priorityLabel } from "@/lib/tickets";
export const metadata = { title: "New ticket" };
const input = "mt-1.5 w-full rounded-btn border border-line bg-surface px-3 text-sm";
export default async function NewTicket({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-display text-xl font-semibold">New ticket</h1>
      <form action={createTicket} className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">Customer name<input name="name" required className={`${input} h-10`} /></label>
          <label className="block text-sm font-medium">Customer email<input name="email" type="email" required className={`${input} h-10`} /></label>
        </div>
        <label className="block text-sm font-medium">Subject<input name="subject" required className={`${input} h-10`} /></label>
        <label className="block text-sm font-medium">Description<textarea name="description" rows={6} className={`${input} py-2`} /></label>
        <label className="block text-sm font-medium">Priority<select name="priority" defaultValue="medium" className={`${input} h-10`}>{PRIORITIES.map((p) => <option key={p} value={p}>{priorityLabel[p]}</option>)}</select></label>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <button className="h-10 rounded-btn bg-accent px-4 text-sm font-medium text-bg">Create ticket</button>
      </form>
    </div>
  );
}

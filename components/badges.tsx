import { priorityLabel, statusLabel, type Priority, type Status } from "@/lib/tickets";
const prio: Record<Priority, string> = { low: "text-muted", medium: "text-fg", high: "text-warning", urgent: "text-danger" };
export const PriorityBadge = ({ value }: { value: Priority }) => <span className={`text-xs font-medium ${prio[value]}`}>{priorityLabel[value]}</span>;
const dot: Record<Status, string> = { open: "bg-accent", in_progress: "bg-accent2", waiting_customer: "bg-warning", resolved: "bg-success", closed: "bg-muted" };
export const StatusBadge = ({ value }: { value: Status }) => (
  <span className="inline-flex items-center gap-1.5 text-xs text-muted"><span className={`h-1.5 w-1.5 rounded-full ${dot[value]}`} />{statusLabel[value]}</span>
);

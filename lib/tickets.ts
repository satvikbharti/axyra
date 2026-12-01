import { z } from "zod";
export const STATUSES = ["open", "in_progress", "waiting_customer", "resolved", "closed"] as const;
export const PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export type Status = (typeof STATUSES)[number];
export type Priority = (typeof PRIORITIES)[number];
export const statusLabel: Record<Status, string> = { open: "Open", in_progress: "In progress", waiting_customer: "Waiting for customer", resolved: "Resolved", closed: "Closed" };
export const priorityLabel: Record<Priority, string> = { low: "Low", medium: "Medium", high: "High", urgent: "Urgent" };
const id = z.string().uuid();
export const ticketSchema = z.object({
  name: z.string().trim().min(1, "Enter the customer's name.").max(80),
  email: z.string().trim().email("Enter a valid customer email."),
  subject: z.string().trim().min(3, "Subject is too short.").max(200),
  description: z.string().trim().max(10000).default(""),
  priority: z.enum(PRIORITIES),
});
export const replySchema = z.object({ ticket_id: id, body: z.string().trim().min(1, "Write a message first.").max(10000), internal: z.string().optional() });
export const updateSchema = z.object({ ticket_id: id, status: z.enum(STATUSES), priority: z.enum(PRIORITIES), assignee: z.union([id, z.literal("")]).default("") });

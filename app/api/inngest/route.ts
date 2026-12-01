import { serve } from "inngest/next";
import { inngest, onTicketChanged, slaMonitor } from "@/lib/inngest";
export const { GET, POST, PUT } = serve({ client: inngest, functions: [onTicketChanged, slaMonitor] });

"use server";
import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { sendEmail } from "@/lib/email";
import { requireOrg } from "@/lib/org";
import { orgSchema } from "@/lib/validation";

export type InviteState = { message?: string; error?: string; link?: string } | undefined;
const to = (k: "message" | "error", v: string): never => redirect(`/settings?${k}=${encodeURIComponent(v)}`);
const isAdmin = (r: string) => r === "owner" || r === "admin";
const hash = (t: string) => createHash("sha256").update(t).digest("hex");
const linkFor = (t: string) => `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/invite/${t}`;

export async function renameOrg(fd: FormData) {
  const p = orgSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return to("error", p.error.issues[0]?.message ?? "Invalid name.");
  const { supabase, orgId, role } = await requireOrg();
  if (!isAdmin(role)) return to("error", "Only admins can change settings.");
  const { error } = await supabase.from("organizations").update({ name: p.data.name }).eq("id", orgId);
  if (error) return to("error", "Could not save.");
  revalidatePath("/", "layout");
  return to("message", "Saved.");
}

/** intent=create: new invite (emails it). intent=link: issue a fresh link for a pending invite. Both return the link so admins can share it manually. */
export async function manageInvite(_: InviteState, fd: FormData): Promise<InviteState> {
  const { supabase, user, orgId, role } = await requireOrg();
  if (!isAdmin(role)) return { error: "Only admins can invite." };
  const token = randomBytes(32).toString("hex");
  if (fd.get("intent") === "link") {
    const id = z.string().uuid().safeParse(fd.get("id"));
    if (!id.success) return { error: "Invalid invitation." };
    const { data, error } = await supabase.from("invitations").update({ token_hash: hash(token), expires_at: new Date(Date.now() + 7 * 864e5).toISOString() }).eq("id", id.data).eq("org_id", orgId).is("accepted_at", null).select("email").maybeSingle();
    if (error || !data) return { error: "Could not create a new link." };
    return { message: `New link for ${data.email as string}. Any earlier link for this invite no longer works.`, link: linkFor(token) };
  }
  const p = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email."), role: z.enum(["admin", "agent", "viewer"]) }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Invalid input." };
  const { error } = await supabase.from("invitations").insert({ org_id: orgId, email: p.data.email, role: p.data.role, token_hash: hash(token), invited_by: user.id });
  if (error) return { error: "Could not create the invitation." };
  const link = linkFor(token);
  const ok = await sendEmail({ to: p.data.email, subject: "You're invited to Axyra", html: `<p>You've been invited to join a workspace on Axyra.</p><p><a href="${link}">Accept invitation</a> (expires in 7 days)</p>` });
  revalidatePath("/settings");
  return ok ? { message: "Invitation sent. You can also share the link below.", link } : { error: "The email could not be sent (check RESEND_API_KEY). Share this link with them instead.", link };
}

export async function revokeInvite(fd: FormData) {
  const id = z.string().uuid().safeParse(fd.get("id"));
  if (!id.success) return;
  const { supabase, orgId } = await requireOrg();
  await supabase.from("invitations").delete().eq("id", id.data).eq("org_id", orgId);
  revalidatePath("/settings");
}

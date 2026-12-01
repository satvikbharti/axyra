import "server-only";
/** Sends via Resend's REST API. Returns false (never throws) if not configured or rejected. */
export async function sendEmail({ to, subject, html }: { to: string; subject: string; html: string }): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM ?? "Axyra <onboarding@resend.dev>", to, subject, html }),
    });
    return res.ok;
  } catch { return false; }
}

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export const metadata = { title: "Join workspace" };

export default async function Invite({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ error?: string }> }) {
  const { token } = await params;
  const { error } = await searchParams;
  if (!/^[0-9a-f]{64}$/.test(token)) notFound();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const next = encodeURIComponent(`/invite/${token}`);
  async function accept() {
    "use server";
    const sb = await createClient();
    const { error: e } = await sb.rpc("accept_invitation", { raw_token: token });
    redirect(e ? `/invite/${token}?error=1` : "/dashboard");
  }
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4">
      <h1 className="font-display text-xl font-semibold">Join workspace</h1>
      {error && <p role="alert" className="mt-4 text-sm text-danger">This invitation is invalid, expired, or was sent to a different email address.</p>}
      {user ? (
        <>
          <p className="mt-1 text-sm text-muted">Signed in as {user.email}. The invitation must have been sent to this address.</p>
          <form action={accept} className="mt-6"><button className="h-10 w-full rounded-btn bg-accent text-sm font-medium text-bg">Accept invitation</button></form>
        </>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted">Create an account or log in with the email address that received the invitation.</p>
          <div className="mt-6 flex gap-2">
            <Link href={`/signup?next=${next}`} className="flex h-10 flex-1 items-center justify-center rounded-btn bg-accent text-sm font-medium text-bg">Sign up</Link>
            <Link href={`/login?next=${next}`} className="flex h-10 flex-1 items-center justify-center rounded-btn border border-line text-sm">Log in</Link>
          </div>
          <p className="mt-4 text-xs text-muted">If your project requires email confirmation, confirm your email, then open this invitation link again.</p>
        </>
      )}
    </main>
  );
}

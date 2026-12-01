import Link from "next/link";
import { safeNext } from "@/lib/redirect";
import { AuthForm } from "@/components/auth-form";
import { signup } from "@/app/actions";
export const metadata = { title: "Sign up" };
export default async function Signup({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  return (<>
    <h1 className="font-display text-xl font-semibold">Create your account</h1>
    <div className="mt-6"><AuthForm hidden={next ? { next } : undefined} action={signup} submit="Create account" fields={[{ name: "full_name", label: "Full name", autoComplete: "name" }, { name: "email", label: "Email", type: "email", autoComplete: "email" }, { name: "password", label: "Password", type: "password", autoComplete: "new-password" }]} /></div>
    <p className="mt-6 text-sm text-muted">Already have an account? <Link href={`/login${q}`} className="text-fg underline">Log in</Link></p>
  </>);
}

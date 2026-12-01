import Link from "next/link";
import { safeNext } from "@/lib/redirect";
import { AuthForm } from "@/components/auth-form";
import { login } from "@/app/actions";
export const metadata = { title: "Log in" };
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  return (<>
    <h1 className="font-display text-xl font-semibold">Welcome back</h1>
    <div className="mt-6"><AuthForm hidden={next ? { next } : undefined} action={login} submit="Log in" fields={[{ name: "email", label: "Email", type: "email", autoComplete: "email" }, { name: "password", label: "Password", type: "password", autoComplete: "current-password" }]} /></div>
    <p className="mt-6 text-sm text-muted">New to Axyra? <Link href={`/signup${q}`} className="text-fg underline">Create an account</Link></p>
  </>);
}

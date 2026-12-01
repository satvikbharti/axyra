import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
export function MarketingHeader() {
  return (
    <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
      <Link href="/" className="font-display text-lg font-semibold tracking-tight">Axyra</Link>
      <nav className="flex items-center gap-2 text-sm">
        <Link href="/pricing" className="hidden px-3 text-muted hover:text-fg sm:inline">Pricing</Link>
        <Link href="/login" className="px-3 text-muted hover:text-fg">Log in</Link>
        <Link href="/signup" className="rounded-btn bg-accent px-3.5 py-2 font-medium text-bg">Get started</Link>
        <ThemeToggle />
      </nav>
    </header>
  );
}

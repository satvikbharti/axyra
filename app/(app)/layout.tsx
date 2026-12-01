export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: m } = await supabase.from("memberships").select("organizations(name)").limit(1).maybeSingle();
  if (!m) redirect("/onboarding");
  const org = (m.organizations as unknown as { name: string } | null)?.name;
  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col pb-16 md:pb-0">
        <header className="flex h-14 items-center justify-between border-b border-line px-4">
          <span className="truncate text-sm text-muted">{org}</span>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <form action={signOut}><button className="h-9 rounded-btn border border-line px-3 text-sm text-muted hover:text-fg">Sign out</button></form>
          </div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-8">{children}</main>
      </div>
    </div>
  );
}

"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, BookOpen, Inbox, LayoutDashboard, Settings, Users, Workflow, UserRound } from "lucide-react";

const items = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/inbox", label: "Inbox", icon: Inbox },
  { href: "/customers", label: "Customers", icon: UserRound },
  { href: "/knowledge-base", label: "Knowledge base", icon: BookOpen },
  { href: "/automations", label: "Automations", icon: Workflow },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/team", label: "Team", icon: Users },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const path = usePathname();
  return (
    <>
      <aside className="hidden w-56 shrink-0 border-r border-line bg-subtle md:flex md:flex-col">
        <div className="flex h-14 items-center px-4 font-display font-semibold">Axyra</div>
        <nav className="flex flex-col gap-0.5 px-2" aria-label="Main">
          {items.map(({ href, label, icon: Icon }) => {
            const active = path.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined}
                className={`flex h-9 items-center gap-2.5 rounded-btn px-2.5 text-sm ${active ? "bg-surface text-fg" : "text-muted hover:text-fg"}`}>
                <Icon size={16} />{label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <nav aria-label="Main mobile" className="fixed inset-x-0 bottom-0 z-10 flex overflow-x-auto border-t border-line bg-subtle py-1.5 md:hidden">
        {items.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={`flex min-h-11 min-w-16 shrink-0 flex-col items-center justify-center text-[10px] ${path.startsWith(href) ? "text-accent" : "text-muted"}`}>
            <Icon size={18} />{label}
          </Link>
        ))}
      </nav>
    </>
  );
}

"use client";
import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

type Theme = "light" | "dark" | "system";
const order: Theme[] = ["light", "dark", "system"];

export function applyTheme(t: Theme) {
  const dark = t === "dark" || (t === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("system");
  useEffect(() => {
    const saved = localStorage.getItem("theme") as Theme | null;
    if (saved && order.includes(saved)) setTheme(saved);
  }, []);
  useEffect(() => {
    if (theme !== "system") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const on = () => applyTheme("system");
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [theme]);
  const next = () => {
    const n = order[(order.indexOf(theme) + 1) % order.length] ?? "system";
    localStorage.setItem("theme", n);
    setTheme(n);
    applyTheme(n);
  };
  const Icon = theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;
  return (
    <button onClick={next} aria-label={`Theme: ${theme}. Click to change`}
      className="inline-flex h-9 w-9 items-center justify-center rounded-btn border border-line text-muted hover:text-fg">
      <Icon size={16} />
    </button>
  );
}

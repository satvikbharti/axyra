import type { Config } from "tailwindcss";
const v = (n: string) => `rgb(var(--${n}) / <alpha-value>)`;
const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: v("bg"), subtle: v("subtle"), surface: v("surface"), line: v("line"),
        fg: v("fg"), muted: v("muted"), accent: v("accent"), accent2: v("accent2"),
        success: v("success"), warning: v("warning"), danger: v("danger"),
      },
      fontFamily: { sans: ["var(--font-inter)", "Inter", "ui-sans-serif", "system-ui", "sans-serif"], display: ["var(--font-display)", "Space Grotesk", "Inter", "system-ui", "sans-serif"] },
      borderRadius: { btn: "8px", card: "12px", modal: "16px" },
    },
  },
  plugins: [],
};
export default config;

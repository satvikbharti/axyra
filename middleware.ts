import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = ["/dashboard", "/inbox", "/customers", "/knowledge-base", "/automations", "/team", "/reports", "/settings", "/onboarding"];

export async function middleware(req: NextRequest) {
  const needsAuth = PROTECTED.some((p) => req.nextUrl.pathname.startsWith(p));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const toLogin = (q = "") => NextResponse.redirect(new URL(`/login${q}`, req.url));
  if (!url || !key) return needsAuth ? toLogin("?error=config") : NextResponse.next(); // fail closed
  let res = NextResponse.next({ request: req });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const { data: { user } } = await supabase.auth.getUser();
  if (needsAuth && !user) return toLogin();
  return res;
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };

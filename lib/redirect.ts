/** Allows only same-site path redirects (no scheme, no //host, no query/hash). */
export function safeNext(v: unknown): string | null {
  return typeof v === "string" && /^\/[A-Za-z0-9\-._~/]*$/.test(v) && !v.startsWith("//") ? v : null;
}

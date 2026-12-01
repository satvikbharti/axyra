import { describe, expect, it } from "vitest";
import { safeNext } from "./redirect";
describe("safeNext", () => {
  it("allows internal paths", () => { expect(safeNext("/invite/abc123")).toBe("/invite/abc123"); });
  it("rejects external and protocol-relative URLs", () => {
    for (const v of ["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", "/a?x=1", undefined, 5]) expect(safeNext(v)).toBeNull();
  });
});

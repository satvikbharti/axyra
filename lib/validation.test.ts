import { describe, expect, it } from "vitest";
import { orgSchema, signupSchema } from "./validation";
describe("validation", () => {
  it("rejects short passwords", () => {
    expect(signupSchema.safeParse({ full_name: "Ada", email: "a@b.co", password: "short" }).success).toBe(false);
  });
  it("accepts valid signup", () => {
    expect(signupSchema.safeParse({ full_name: "Ada L", email: "a@b.co", password: "longenough1" }).success).toBe(true);
  });
  it("trims org names", () => {
    expect(orgSchema.parse({ name: "  Acme  " }).name).toBe("Acme");
  });
});

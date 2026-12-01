import { describe, expect, it } from "vitest";
import { matches } from "./automation";
const t = { priority: "urgent", category: "billing", status: "open", assignee_id: null };
describe("matches", () => {
  it("matches equality and empty", () => {
    expect(matches([{ field: "priority", op: "eq", value: "urgent" }, { field: "assignee", op: "empty" }], t)).toBe(true);
  });
  it("fails when any condition fails", () => {
    expect(matches([{ field: "category", op: "eq", value: "technical" }], t)).toBe(false);
  });
  it("empty conditions match everything", () => { expect(matches([], t)).toBe(true); });
});

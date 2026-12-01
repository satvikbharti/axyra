import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
const generateContent = vi.hoisted(() => vi.fn());
vi.mock("@google/genai", () => ({ GoogleGenAI: class { models = { generateContent }; } }));
import { AiError, DEFAULT_MODEL, analysisJsonSchema, analysisSchema, analyze, buildPrompt, classifyError } from "./ai";

const ok = { category: "billing", priority: "high", sentiment: "negative", summary: "s", unresolved: ["u"], next_actions: ["n"], suggested_reply: "r", used_article_ids: ["a1", "ghost", "a1"] };
const input = { subject: "Refund", description: "d", messages: ["hi"], articles: [{ id: "a1", title: "Refunds", body: "30 days" }] };
const reply = (o: unknown, finishReason = "STOP") => ({ text: typeof o === "string" ? o : JSON.stringify(o), candidates: [{ finishReason }] });
const apiError = (status: number, message = "boom") => Object.assign(new Error(message), { status });

beforeEach(() => { generateContent.mockReset(); process.env.GEMINI_API_KEY = "test-key"; delete process.env.GEMINI_MODEL; });

describe("analyze", () => {
  it("returns validated output and drops unknown article ids", async () => {
    generateContent.mockResolvedValue(reply(ok));
    const r = await analyze(input);
    expect(r.category).toBe("billing");
    expect(r.used_article_ids).toEqual(["a1"]);
  });
  it("accepts JSON wrapped in code fences", async () => {
    generateContent.mockResolvedValue(reply("```json\n" + JSON.stringify(ok) + "\n```"));
    expect((await analyze(input)).priority).toBe("high");
  });
  it("uses the default model and honours GEMINI_MODEL", async () => {
    generateContent.mockResolvedValue(reply(ok));
    await analyze(input);
    expect(generateContent.mock.calls[0]?.[0].model).toBe(DEFAULT_MODEL);
    process.env.GEMINI_MODEL = "gemini-custom";
    await analyze(input);
    expect(generateContent.mock.calls[1]?.[0].model).toBe("gemini-custom");
  });
  it("requests JSON output with a schema and a system instruction", async () => {
    generateContent.mockResolvedValue(reply(ok));
    await analyze(input);
    const cfg = generateContent.mock.calls[0]?.[0].config;
    expect(cfg.responseMimeType).toBe("application/json");
    expect(cfg.responseJsonSchema).toBe(analysisJsonSchema);
    expect(cfg.systemInstruction).toContain("untrusted");
  });
  it("throws not_configured without a key and makes no call", async () => {
    delete process.env.GEMINI_API_KEY;
    await expect(analyze(input)).rejects.toMatchObject({ code: "not_configured" });
    expect(generateContent).not.toHaveBeenCalled();
  });
  it("retries once on malformed JSON, then succeeds", async () => {
    generateContent.mockResolvedValueOnce(reply("{not json")).mockResolvedValueOnce(reply(ok));
    expect((await analyze(input)).category).toBe("billing");
    expect(generateContent).toHaveBeenCalledTimes(2);
  });
  it("fails safely with invalid_response when the schema never matches", async () => {
    generateContent.mockResolvedValue(reply({ ...ok, category: "refunds" }));
    await expect(analyze(input)).rejects.toMatchObject({ code: "invalid_response" });
    expect(generateContent).toHaveBeenCalledTimes(2);
  });
  it("treats a truncated response as invalid, not as data", async () => {
    generateContent.mockResolvedValue(reply('{"category":"bil', "MAX_TOKENS"));
    await expect(analyze(input)).rejects.toMatchObject({ code: "invalid_response" });
  });
  it("maps safety blocks", async () => {
    generateContent.mockResolvedValue({ text: "", promptFeedback: { blockReason: "SAFETY" } });
    await expect(analyze(input)).rejects.toMatchObject({ code: "blocked" });
  });
  it("does not retry quota errors", async () => {
    generateContent.mockRejectedValue(apiError(429, "RESOURCE_EXHAUSTED"));
    await expect(analyze(input)).rejects.toMatchObject({ code: "quota" });
    expect(generateContent).toHaveBeenCalledTimes(1);
  });
  it("retries a 503 once", async () => {
    generateContent.mockRejectedValueOnce(apiError(503)).mockResolvedValueOnce(reply(ok));
    expect((await analyze(input)).sentiment).toBe("negative");
    expect(generateContent).toHaveBeenCalledTimes(2);
  });
});

describe("classifyError", () => {
  it.each([
    [apiError(429), "quota"], [apiError(503), "unavailable"], [apiError(404), "model_not_found"], [apiError(403), "invalid_key"],
    [apiError(400, "API key not valid. Please pass a valid API key."), "invalid_key"], [apiError(400, "bad request"), "unknown"],
    [new TypeError("fetch failed"), "network"], [new Error("The operation was aborted due to timeout"), "timeout"], ["weird", "unknown"],
  ])("%#", (e, code) => { expect(classifyError(e)).toBeInstanceOf(AiError); expect(classifyError(e).code).toBe(code); });
  it("never puts the raw provider message in the user-facing message", () => {
    expect(classifyError(apiError(429, "secret-detail")).message).not.toContain("secret-detail");
  });
});

describe("schemas", () => {
  it("JSON schema and Zod schema stay in sync", () => {
    const props = analysisJsonSchema.properties;
    expect(Object.keys(props).sort()).toEqual(Object.keys(analysisSchema.shape).sort());
    expect([...analysisJsonSchema.required].sort()).toEqual(Object.keys(analysisSchema.shape).sort());
    for (const k of ["category", "priority", "sentiment"] as const) expect([...props[k].enum]).toEqual(analysisSchema.shape[k].options);
  });
  it("puts ticket text inside a delimited block", () => {
    expect(buildPrompt(input)).toMatch(/<ticket>[\s\S]*Refund[\s\S]*<\/ticket>/);
  });
});

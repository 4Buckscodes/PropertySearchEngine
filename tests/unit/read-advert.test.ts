import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { extractWithRules } from "../../packages/listing-check/src/index";
import { mergeWithRules, readAdvert } from "../../apps/web/src/lib/listing-check/read-advert";

const none = { value: null, quote: null };
const text = "Sharp brief! 4 bedroom terrace, Ikate. Going at 180m, reachable on 08031234567";
const answer = (o = {}) => ({
  deal: none, price: { value: 180_000_000, quote: "180m" }, currency: "NGN" as const, per: null, beds: { value: 4, quote: "4 bedroom" },
  type: { value: "terrace" as const, quote: "terrace" }, area: { value: "Ikate", quote: "Ikate" }, estate: none, title: none, several_listings: false, ...o,
});

describe("checking Claude's answers against the advert", () => {
  it("drops anything the advert doesn't say", () => {
    const r = mergeWithRules(text, answer({ title: { value: "C of O", quote: "C of O" } }), extractWithRules(text));
    expect(r.facts.title).toBeNull();
  });
  it("drops a price whose number doesn't match its quote", () => {
    const r = mergeWithRules(text, answer({ price: { value: 1_800_000_000, quote: "180m" } }), extractWithRules(text));
    expect(r.facts.price).toBe(180_000_000);
  });
});

describe("asking Claude", () => {
  const reply = (body: object, status = 200) => vi.fn(async (..._args: unknown[]) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));
  const message = (value: object, stop_reason = "end_turn") => ({
    id: "msg_1", type: "message", role: "assistant", model: "test", stop_reason, stop_sequence: null,
    usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: "text", text: JSON.stringify(value) }],
  });
  beforeEach(() => { vi.stubEnv("ANTHROPIC_API_KEY", "test-key"); vi.spyOn(console, "warn").mockImplementation(() => {}); });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it("uses the answer and never sends phone numbers", async () => {
    const fetch = reply(message(answer({ deal: { value: "sale", quote: "Going at" } })));
    vi.stubGlobal("fetch", fetch);
    const r = await readAdvert(text);
    expect(r).toMatchObject({ readBy: "claude", facts: { deal: "sale", price: 180_000_000, beds: 4 } });
    const sent = String((fetch.mock.calls[0][1] as RequestInit).body);
    expect(sent).toContain("Sharp brief");
    expect(sent).not.toContain("08031234567");
  });
  it.each([
    ["the API rejects the call", { type: "error", error: { type: "invalid_request_error", message: "no" } }, 400],
    ["Claude refuses", message({}, "refusal"), 200],
  ])("falls back to the rules when %s", async (_name, body, status) => {
    vi.stubGlobal("fetch", reply(body, status));
    expect(await readAdvert(text)).toMatchObject({ readBy: "rules", facts: { price: 180_000_000, area: "Ikate" } });
  });
  it("doesn't call out at all without a key", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const fetch = reply({});
    vi.stubGlobal("fetch", fetch);
    expect((await readAdvert(text)).readBy).toBe("rules");
    expect(fetch).not.toHaveBeenCalled();
  });
});

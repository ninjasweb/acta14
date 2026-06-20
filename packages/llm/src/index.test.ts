import { describe, expect, it } from "vitest";
import { LlmEngine } from "./index";

const validInput = {
  task: "diff_analysis",
  observation_a: { sha256: "a".repeat(64) },
  observation_b: { sha256: "b".repeat(64) },
  rubric: { levels: [0, 1, 2, 3, 4, 5] },
  allowed_evidence_ids: ["obs_a", "obs_b"],
};

function mockFetch(content: string): typeof fetch {
  return (async () =>
    new Response(JSON.stringify({ choices: [{ message: { content } }] }), {
      status: 200,
      headers: { "content-type": "application/json" },
    })) as unknown as typeof fetch;
}

describe("LlmEngine.analyzeDiff", () => {
  it("acepta una salida válida y adjunta meta con inputHash", async () => {
    const good = JSON.stringify({
      summary: "Diferencia de hash entre obs_a y obs_b.",
      detected_differences: ["sha256 distinto"],
      possible_explanations: ["recompresión"],
      risk_level: 1,
      confidence: "medium",
      requires_human_review: false,
      recommended_next_step: "Comparar render.",
      do_not_conclude: ["no afirmar intención"],
    });
    const engine = new LlmEngine({ apiKey: "x", model: "test/model" }, mockFetch(good));
    const r = await engine.analyzeDiff(validInput);
    expect(r.ok).toBe(true);
    expect(r.meta.inputHash).toHaveLength(64);
    expect(r.meta.promptVersion).toBe("diff_analysis@1");
  });

  it("rechaza salida que no es JSON", async () => {
    const engine = new LlmEngine({ apiKey: "x", model: "test/model" }, mockFetch("no soy json"));
    const r = await engine.analyzeDiff(validInput);
    expect(r.ok).toBe(false);
  });

  it("rechaza salida con lenguaje acusatorio", async () => {
    const bad = JSON.stringify({
      summary: "Hubo fraude.",
      detected_differences: [],
      possible_explanations: [],
      risk_level: 5,
      confidence: "high",
      requires_human_review: true,
      recommended_next_step: "x",
      do_not_conclude: [],
    });
    const engine = new LlmEngine({ apiKey: "x", model: "test/model" }, mockFetch(bad));
    const r = await engine.analyzeDiff(validInput);
    expect(r.ok).toBe(false);
  });
});

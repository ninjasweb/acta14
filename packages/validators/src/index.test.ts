import { describe, expect, it } from "vitest";
import { checkNeutralLanguage, validateLlmOutput } from "./index";

describe("checkNeutralLanguage (P6)", () => {
  it("bloquea términos prohibidos (con y sin acento)", () => {
    expect(checkNeutralLanguage("Hubo fraude en la mesa").ok).toBe(false);
    expect(checkNeutralLanguage("manipulación comprobada").ok).toBe(false);
  });

  it("permite lenguaje técnico neutral", () => {
    expect(checkNeutralLanguage("Cambio de hash detectado; requiere revisión humana").ok).toBe(true);
  });
});

const baseOutput = {
  summary: "Se detecta diferencia de hash entre obs_a1 y obs_b2.",
  detected_differences: ["sha256 distinto"],
  possible_explanations: ["recompresión del PDF"],
  risk_level: 1,
  confidence: "medium",
  requires_human_review: false,
  recommended_next_step: "Comparar render visual.",
  do_not_conclude: ["no se puede afirmar intención"],
};

describe("validateLlmOutput (RF-13)", () => {
  it("acepta salida válida con IDs permitidos", () => {
    const r = validateLlmOutput(baseOutput, { allowed_evidence_ids: ["obs_a1", "obs_b2"] });
    expect(r.ok).toBe(true);
  });

  it("rechaza nivel sensible sin revisión humana", () => {
    const r = validateLlmOutput(
      { ...baseOutput, risk_level: 4, requires_human_review: false },
      { allowed_evidence_ids: ["obs_a1", "obs_b2"] },
    );
    expect(r.ok).toBe(false);
  });

  it("rechaza IDs no permitidos (no inventar)", () => {
    const r = validateLlmOutput(
      { ...baseOutput, summary: "ver obs_zzz999" },
      { allowed_evidence_ids: ["obs_a1"] },
    );
    expect(r.ok).toBe(false);
  });

  it("rechaza lenguaje acusatorio", () => {
    const r = validateLlmOutput(
      { ...baseOutput, summary: "Esto es un fraude evidente." },
      { allowed_evidence_ids: [] },
    );
    expect(r.ok).toBe(false);
  });

  it("rechaza campos extra (strict)", () => {
    const r = validateLlmOutput(
      { ...baseOutput, verdict: "guilty" },
      { allowed_evidence_ids: ["obs_a1", "obs_b2"] },
    );
    expect(r.ok).toBe(false);
  });
});

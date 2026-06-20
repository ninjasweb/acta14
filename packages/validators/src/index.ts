import {
  LlmDiffAnalysisOutput,
  type LlmDiffAnalysisInput,
} from "@vigia/schemas";

// ===========================================================================
// Validador de lenguaje neutral (P6 / RNF-09 / legal-notes §4)
// ===========================================================================

/**
 * Léxico prohibido en TODO texto público y en salidas LLM. La lista busca
 * raíces; se hace match por palabra normalizada (sin acentos, minúsculas).
 */
export const PROHIBITED_TERMS = [
  "fraude",
  "fraudulent",
  "robo",
  "robaron",
  "robar",
  "carrusel",
  "manipulacion comprobada",
  "manipulado",
  "alteracion dolosa",
  "dolo",
  "trampa",
  "hurto",
  "estafa",
] as const;

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

export type LexiconResult = {
  ok: boolean;
  violations: string[];
};

/** Devuelve los términos prohibidos encontrados. `ok=true` si no hay ninguno. */
export function checkNeutralLanguage(text: string): LexiconResult {
  const haystack = normalize(text);
  const violations = PROHIBITED_TERMS.filter((term) => {
    const needle = normalize(term);
    // límites de palabra para evitar falsos positivos parciales
    const re = new RegExp(`(^|[^a-z])${needle.replace(/ /g, "[^a-z]+")}([^a-z]|$)`, "u");
    return re.test(haystack);
  });
  return { ok: violations.length === 0, violations };
}

// ===========================================================================
// Validación de salida del LLM (los 6 validadores — SDD RF-13 / doc §11.5)
// ===========================================================================

export type LlmValidationResult =
  | { ok: true; output: LlmDiffAnalysisOutput }
  | { ok: false; errors: string[] };

const SENSITIVE_LEVEL = 3; // niveles >= 3 exigen revisión humana

/**
 * Valida la salida cruda del LLM contra los 6 controles obligatorios:
 *  1. JSON válido (el caller ya parseó; si no, pasar el error).
 *  2. Conforme al esquema (zod strict).
 *  3. Sin lenguaje acusatorio (P6) en summary/explicaciones/next_step.
 *  4. Solo cita IDs de evidencia existentes (allowed_evidence_ids).
 *  5. No inventa mesas/votos/URLs (heurística: sin URLs y sin IDs no permitidos).
 *  6. requires_human_review=true cuando risk_level >= 3.
 */
export function validateLlmOutput(
  raw: unknown,
  input: Pick<LlmDiffAnalysisInput, "allowed_evidence_ids">,
): LlmValidationResult {
  const errors: string[] = [];

  // (2) Esquema
  const parsed = LlmDiffAnalysisOutput.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, errors: ["schema: " + parsed.error.issues.map((i) => i.message).join("; ")] };
  }
  const out = parsed.data;

  const textBlobs = [
    out.summary,
    out.recommended_next_step,
    ...out.detected_differences,
    ...out.possible_explanations,
    ...out.do_not_conclude,
  ].join("\n");

  // (3) Lenguaje neutral
  const lex = checkNeutralLanguage(textBlobs);
  if (!lex.ok) errors.push(`lenguaje_acusatorio: ${lex.violations.join(", ")}`);

  // (4)+(5) Citas de evidencia y no-invención de IDs/URLs
  const allowed = new Set(input.allowed_evidence_ids);
  const citedIds = textBlobs.match(/\b(obs|diff|manifest)_[a-z0-9]+/gi) ?? [];
  for (const id of citedIds) {
    if (!allowed.has(id)) errors.push(`cita_id_inexistente: ${id}`);
  }
  if (/https?:\/\//i.test(textBlobs)) errors.push("url_inventada: la salida no debe contener URLs");

  // (6) Revisión humana obligatoria en niveles sensibles
  if (out.risk_level >= SENSITIVE_LEVEL && !out.requires_human_review) {
    errors.push(`revision_humana_requerida: risk_level=${out.risk_level} exige requires_human_review=true`);
  }

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, output: out };
}

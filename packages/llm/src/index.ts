import { sha256 } from "@vigia/crypto";
import { LlmDiffAnalysisInput, type LlmDiffAnalysisOutput } from "@vigia/schemas";
import { validateLlmOutput } from "@vigia/validators";
import { DIFF_ANALYSIS_V1, PROMPTS, type Prompt } from "./prompts";

export * from "./prompts";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

export type OpenRouterConfig = {
  apiKey: string;
  model: string;
  temperature?: number;
  /** Para los headers de cortesía recomendados por OpenRouter. */
  referer?: string;
  title?: string;
};

export type DiffAnalysisResult =
  | {
      ok: true;
      output: LlmDiffAnalysisOutput;
      meta: { promptVersion: string; inputHash: string; model: string };
    }
  | {
      ok: false;
      errors: string[];
      meta: { promptVersion: string; inputHash: string; model: string };
    };

/** Hash determinista del payload enviado (RF-12 CA-12.2 / mitigación de costo RNF-10). */
export function inputHash(prompt: Prompt, input: LlmDiffAnalysisInput): string {
  return sha256(new TextEncoder().encode(prompt.version + "\n" + JSON.stringify(input)));
}

/**
 * Cliente del LLM Analysis Engine vía OpenRouter. El LLM es asistente, no
 * autoridad: toda salida pasa por los validadores antes de aceptarse (RF-13).
 *
 * `fetchImpl` se inyecta para poder testear sin red.
 */
export class LlmEngine {
  constructor(
    private readonly config: OpenRouterConfig,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async analyzeDiff(rawInput: unknown): Promise<DiffAnalysisResult> {
    const input = LlmDiffAnalysisInput.parse(rawInput);
    const prompt = PROMPTS[DIFF_ANALYSIS_V1.version] ?? DIFF_ANALYSIS_V1;
    const hash = inputHash(prompt, input);
    const meta = { promptVersion: prompt.version, inputHash: hash, model: this.config.model };

    let content: string;
    try {
      content = await this.call(prompt, input);
    } catch (err) {
      return { ok: false, errors: [`llm_call_failed: ${(err as Error).message}`], meta };
    }

    // (1) JSON válido
    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      return { ok: false, errors: ["json_invalido: la salida no es JSON válido"], meta };
    }

    // (2..6) Validadores
    const result = validateLlmOutput(parsed, { allowed_evidence_ids: input.allowed_evidence_ids });
    if (!result.ok) return { ok: false, errors: result.errors, meta };
    return { ok: true, output: result.output, meta };
  }

  private async call(prompt: Prompt, input: LlmDiffAnalysisInput): Promise<string> {
    const res = await this.fetchImpl(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.config.apiKey}`,
        "Content-Type": "application/json",
        ...(this.config.referer ? { "HTTP-Referer": this.config.referer } : {}),
        ...(this.config.title ? { "X-Title": this.config.title } : {}),
      },
      body: JSON.stringify({
        model: this.config.model,
        temperature: this.config.temperature ?? 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: prompt.body },
          { role: "user", content: JSON.stringify(input) },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`OpenRouter HTTP ${res.status}`);
    }
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error("respuesta vacía del modelo");
    return content;
  }
}

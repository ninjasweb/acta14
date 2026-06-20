import { z } from "zod";

// ===========================================================================
// Enumeraciones de dominio
// ===========================================================================

export const FormType = z.enum([
  "E14_transmision",
  "E14_delegados",
  "E14_claveros",
  "E14C",
  "copia_ciudadana",
  "foto_mesa",
]);
export type FormType = z.infer<typeof FormType>;

export const SourceType = z.enum(["official", "witness", "observer", "media", "citizen_unverified"]);
export type SourceType = z.infer<typeof SourceType>;

/** Escala canónica de severidad 0–5 (SDD RF-14 / founding-document §8). */
export const Severity = z.number().int().min(0).max(5);

// ===========================================================================
// Paquete de evidencia por archivo (SDD §9 / documento-tecnico §9)
// ===========================================================================

export const EvidencePackage = z.object({
  schema_version: z.literal("0.1"),
  election_id: z.string(),
  observation_id: z.string(),
  source: z.object({
    type: SourceType,
    name: z.string(),
    url: z.string(),
    retrieved_at_utc: z.string(),
    retrieved_at_local: z.string(),
  }),
  territory: z.object({
    department: z.string(),
    municipality: z.string(),
    zone: z.string(),
    post: z.string(),
    table: z.string(),
  }),
  form: z.object({
    type: FormType,
    original_filename: z.string(),
    content_type: z.string(),
    size_bytes: z.number(),
  }),
  hashes: z.object({
    sha256: z.string(),
    sha512: z.string().optional(),
    blake3: z.string().optional(),
  }),
  http: z.object({
    status: z.number(),
    etag: z.string().optional(),
    last_modified: z.string().optional(),
    content_length: z.union([z.string(), z.number()]).optional(),
  }),
  storage: z.object({ bucket: z.string(), key: z.string() }),
  provenance: z.object({ agent: z.string(), agent_version: z.string(), run_id: z.string() }),
});
export type EvidencePackage = z.infer<typeof EvidencePackage>;

// ===========================================================================
// API pública — respuesta de observación (SDD §7.4 / RF-17)
// ===========================================================================

export const ObservationResponse = z.object({
  id: z.string(),
  election_id: z.string(),
  mesa_id: z.string(),
  form_type: z.string(),
  source_type: SourceType,
  source_url: z.string(),
  downloaded_at_utc: z.string(),
  sha256: z.string(),
  file_size_bytes: z.number(),
  manifest_id: z.string().nullable(),
  timestamp_proof: z.string().nullable(),
  public_file_url: z.string().nullable(),
  status: z.string(),
});
export type ObservationResponse = z.infer<typeof ObservationResponse>;

// ===========================================================================
// LLM Analysis Engine (SDD §9 / documento-tecnico §11.3)
// ===========================================================================

export const LlmConfidence = z.enum(["low", "medium", "high"]);

/** Entrada al motor de análisis de diferencias. */
export const LlmDiffAnalysisInput = z.object({
  task: z.literal("diff_analysis"),
  observation_a: z.object({
    sha256: z.string(),
    ocr_json: z.record(z.unknown()).optional(),
    image_pages: z.array(z.string()).optional(),
  }),
  observation_b: z.object({
    sha256: z.string(),
    ocr_json: z.record(z.unknown()).optional(),
    image_pages: z.array(z.string()).optional(),
  }),
  diff_artifacts: z
    .object({
      visual_diff: z.string().optional(),
      ocr_diff: z.record(z.unknown()).optional(),
    })
    .optional(),
  rubric: z.object({ levels: z.array(z.number()) }),
  /** IDs de evidencia válidos que el modelo puede citar (RF-13 validador #4). */
  allowed_evidence_ids: z.array(z.string()).default([]),
});
export type LlmDiffAnalysisInput = z.infer<typeof LlmDiffAnalysisInput>;

/** Salida OBLIGATORIA y estricta del LLM (SDD §9 / RF-12 CA-12.1). */
export const LlmDiffAnalysisOutput = z
  .object({
    summary: z.string(),
    detected_differences: z.array(z.string()),
    possible_explanations: z.array(z.string()),
    risk_level: Severity,
    confidence: LlmConfidence,
    requires_human_review: z.boolean(),
    recommended_next_step: z.string(),
    do_not_conclude: z.array(z.string()),
  })
  .strict();
export type LlmDiffAnalysisOutput = z.infer<typeof LlmDiffAnalysisOutput>;

// ===========================================================================
// Payloads de cola (pgmq) — SDD §3.3
// ===========================================================================

export const QueuePayloads = {
  q_discover: z.object({ source_id: z.string() }),
  q_download: z.object({ table_id: z.string(), form_type: FormType, source_id: z.string() }),
  q_hash: z.object({ observation_id: z.string() }),
  q_render: z.object({ observation_id: z.string() }),
  q_ocr: z.object({ observation_id: z.string() }),
  q_diff: z.object({ observation_a_id: z.string(), observation_b_id: z.string() }),
  q_llm: z.object({ diff_id: z.string() }),
  q_alert: z.object({ diff_id: z.string() }),
  q_manifest: z.object({ batch_id: z.string() }),
  q_timestamp: z.object({ manifest_id: z.string() }),
} as const;

export type QueueName = keyof typeof QueuePayloads;

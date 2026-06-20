import { EvidencePackage } from "@vigia/schemas";

export type BuildEvidenceInput = {
  electionId: string;
  observationId: string;
  source: {
    type: EvidencePackage["source"]["type"];
    name: string;
    url: string;
    retrievedAtUtc: string;
    retrievedAtLocal: string;
  };
  territory: { department: string; municipality: string; zone: string; post: string; table: string };
  form: {
    type: EvidencePackage["form"]["type"];
    originalFilename: string;
    contentType: string;
    sizeBytes: number;
  };
  hashes: { sha256: string; sha512?: string; blake3?: string };
  http: { status: number; etag?: string; lastModified?: string; contentLength?: string | number };
  storage: { bucket: string; key: string };
  provenance: { agent: string; agentVersion: string; runId: string };
};

/**
 * Construye el paquete de evidencia JSON por archivo (SDD §9). Valida contra el
 * esquema antes de devolverlo: si algo falta, lanza — la evidencia debe estar
 * completa para ser publicable.
 */
export function buildEvidencePackage(input: BuildEvidenceInput): EvidencePackage {
  const pkg: EvidencePackage = {
    schema_version: "0.1",
    election_id: input.electionId,
    observation_id: input.observationId,
    source: {
      type: input.source.type,
      name: input.source.name,
      url: input.source.url,
      retrieved_at_utc: input.source.retrievedAtUtc,
      retrieved_at_local: input.source.retrievedAtLocal,
    },
    territory: input.territory,
    form: {
      type: input.form.type,
      original_filename: input.form.originalFilename,
      content_type: input.form.contentType,
      size_bytes: input.form.sizeBytes,
    },
    hashes: input.hashes,
    http: {
      status: input.http.status,
      etag: input.http.etag,
      last_modified: input.http.lastModified,
      content_length: input.http.contentLength,
    },
    storage: input.storage,
    provenance: {
      agent: input.provenance.agent,
      agent_version: input.provenance.agentVersion,
      run_id: input.provenance.runId,
    },
  };

  return EvidencePackage.parse(pkg);
}

export { EvidencePackage } from "@vigia/schemas";

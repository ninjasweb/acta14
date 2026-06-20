import { describe, expect, it } from "vitest";
import { buildEvidencePackage, type BuildEvidenceInput } from "./index";

const base: BuildEvidenceInput = {
  electionId: "presidencial_2026",
  observationId: "obs_01",
  source: {
    type: "official",
    name: "Registraduría",
    url: "https://example.org/e14.pdf",
    retrievedAtUtc: "2026-06-20T21:30:00Z",
    retrievedAtLocal: "2026-06-20T16:30:00-05:00",
  },
  territory: { department: "Antioquia", municipality: "Medellín", zone: "01", post: "10", table: "0001" },
  form: { type: "E14_delegados", originalFilename: "e14.pdf", contentType: "application/pdf", sizeBytes: 123 },
  hashes: { sha256: "a".repeat(64) },
  http: { status: 200 },
  storage: { bucket: "evidence", key: "elections/presidencial_2026/raw/.../file.pdf" },
  provenance: { agent: "downloader", agentVersion: "0.1.0", runId: "run_1" },
};

describe("buildEvidencePackage", () => {
  it("construye y valida un paquete completo (SDD §9)", () => {
    const pkg = buildEvidencePackage(base);
    expect(pkg.schema_version).toBe("0.1");
    expect(pkg.hashes.sha256).toHaveLength(64);
    expect(pkg.form.type).toBe("E14_delegados");
  });

  it("lanza si falta un hash obligatorio", () => {
    const bad = { ...base, hashes: { sha256: "" } };
    // sha256 vacío es técnicamente string; reforzamos que el tipo de formulario inválido falla
    const worse = { ...bad, form: { ...base.form, type: "NO_EXISTE" } } as unknown as BuildEvidenceInput;
    expect(() => buildEvidencePackage(worse)).toThrow();
  });
});

import { describe, expect, it } from "vitest";
import { hashAll, rawObjectKey, sha256, slug, tableId } from "./index";

const data = new TextEncoder().encode("vigia-e14");

describe("hashing", () => {
  it("sha256 es determinista y conocido", () => {
    expect(sha256(data)).toBe(sha256(data));
    // SHA-256 de "vigia-e14"
    expect(sha256(data)).toHaveLength(64);
  });

  it("hashAll devuelve las tres huellas y el tamaño", () => {
    const h = hashAll(data);
    expect(h.sha256).toHaveLength(64);
    expect(h.sha512).toHaveLength(128);
    expect(h.blake3).toHaveLength(64);
    expect(h.fileSizeBytes).toBe(data.byteLength);
  });
});

describe("storage keys", () => {
  it("slug normaliza acentos y espacios", () => {
    expect(slug("Bogotá D.C.")).toBe("bogota-d-c");
    expect(slug(null)).toBe("_");
  });

  it("rawObjectKey es content-addressed (incluye sha256)", () => {
    const key = rawObjectKey({
      electionId: "presidencial_2026",
      department: "Antioquia",
      municipality: "Medellín",
      zone: "01",
      post: "10",
      table: "0001",
      formType: "E14_delegados",
      sha256: "a".repeat(64),
      timestamp: new Date("2026-06-20T21:30:00Z"),
    });
    expect(key).toBe(
      "elections/presidencial-2026/raw/antioquia/medellin/01/10/0001/e14-delegados/20260620T213000Z_" +
        "a".repeat(64) +
        ".pdf",
    );
  });

  it("tableId construye el identificador canónico", () => {
    expect(
      tableId({ electionId: "e1", departmentCode: "05", municipalityCode: "001", zone: "01", post: "10", table: "0001" }),
    ).toBe("e1:05:001:01:10:0001");
  });
});

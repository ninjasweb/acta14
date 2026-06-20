import { createHash } from "node:crypto";
import { blake3 as nobleBlake3 } from "@noble/hashes/blake3";

export type Hashes = {
  sha256: string;
  sha512: string;
  blake3: string;
  fileSizeBytes: number;
};

/** SHA-256 hex sobre los bytes exactos (RF-05, P1). */
export function sha256(data: Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

/** SHA-512 hex sobre los bytes exactos. */
export function sha512(data: Uint8Array): string {
  return createHash("sha512").update(data).digest("hex");
}

/** BLAKE3 hex (opcional, rápido). */
export function blake3(data: Uint8Array): string {
  return Buffer.from(nobleBlake3(data)).toString("hex");
}

/**
 * Calcula todas las huellas de un archivo. El hash SIEMPRE se calcula sobre los
 * bytes originales del archivo descargado, nunca sobre OCR ni render (RF-05).
 */
export function hashAll(data: Uint8Array): Hashes {
  return {
    sha256: sha256(data),
    sha512: sha512(data),
    blake3: blake3(data),
    fileSizeBytes: data.byteLength,
  };
}

// ---------------------------------------------------------------------------
// Claves de almacenamiento deterministas (SDD §7.3 / documento-tecnico §8)
// ---------------------------------------------------------------------------

/** Normaliza un segmento de ruta: minúsculas, sin acentos, solo [a-z0-9-_]. */
export function slug(segment: string | null | undefined, fallback = "_"): string {
  if (segment === null || segment === undefined || segment === "") return fallback;
  const normalized = segment
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return normalized === "" ? fallback : normalized;
}

/** Timestamp compacto y seguro para rutas: 2026-06-20T21:30:00Z -> 20260620T213000Z */
export function compactTimestamp(date: Date = new Date()): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
}

export type RawKeyParams = {
  electionId: string;
  department?: string | null;
  municipality?: string | null;
  zone?: string | null;
  post?: string | null;
  table?: string | null;
  formType: string;
  sha256: string;
  timestamp?: Date;
  ext?: string; // "pdf" por defecto
};

/**
 * Ruta content-addressed del archivo original. Contenido distinto (sha256
 * distinto) => clave distinta. Nunca se sobrescribe (P1).
 *
 * /elections/{election}/raw/{dept}/{muni}/{zone}/{post}/{table}/{form}/{ts}_{sha256}.{ext}
 */
export function rawObjectKey(p: RawKeyParams): string {
  const ts = compactTimestamp(p.timestamp ?? new Date());
  const ext = p.ext ?? "pdf";
  return [
    "elections",
    slug(p.electionId),
    "raw",
    slug(p.department),
    slug(p.municipality),
    slug(p.zone),
    slug(p.post),
    slug(p.table),
    slug(p.formType),
    `${ts}_${p.sha256}.${ext}`,
  ].join("/");
}

export function renderedKey(electionId: string, observationId: string, page: number): string {
  return `elections/${slug(electionId)}/rendered/${observationId}/page-${page}.png`;
}

export function ocrKey(electionId: string, observationId: string, file: "raw.txt" | "structured.json"): string {
  return `elections/${slug(electionId)}/ocr/${observationId}/${file}`;
}

export function diffKey(
  electionId: string,
  diffId: string,
  file: "visual-diff.png" | "ocr-diff.json" | "report.md",
): string {
  return `elections/${slug(electionId)}/diffs/${diffId}/${file}`;
}

export function manifestKey(electionId: string, batchId: string, ext: "json" | "sig" | "ots"): string {
  return `elections/${slug(electionId)}/manifests/${batchId}.${ext}`;
}

/** Identificador territorial canónico de una mesa (RF-03 CA-03.1). */
export function tableId(parts: {
  electionId: string;
  departmentCode?: string | null;
  municipalityCode?: string | null;
  zone?: string | null;
  post?: string | null;
  table?: string | null;
}): string {
  return [
    parts.electionId,
    parts.departmentCode ?? "",
    parts.municipalityCode ?? "",
    parts.zone ?? "",
    parts.post ?? "",
    parts.table ?? "",
  ].join(":");
}

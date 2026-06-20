/**
 * Seed de una elección de prueba + catálogo territorial mínimo (SDD §11 Fase 0).
 * Idempotente: re-ejecutar no duplica (upsert por claves naturales).
 *
 *   pnpm seed
 */
import { prisma } from "@vigia/db";
import { tableId } from "@vigia/crypto";

const ELECTION_ID = "presidencial_2026_segunda_vuelta";

async function main() {
  const election = await prisma.election.upsert({
    where: { id: ELECTION_ID },
    update: {},
    create: {
      id: ELECTION_ID,
      name: "Presidencial 2026 — Segunda vuelta",
      country: "CO",
      electionType: "presidencial",
      electionDate: new Date("2026-06-21"),
      round: "segunda_vuelta",
      status: "active",
    },
  });
  console.log(`✓ elección: ${election.id}`);

  const source = await prisma.source.upsert({
    where: { id: "src_registraduria_oficial" },
    update: {},
    create: {
      id: "src_registraduria_oficial",
      electionId: election.id,
      sourceType: "official",
      name: "Registraduría Nacional del Estado Civil",
      baseUrl: "https://www.registraduria.gov.co",
      description: "Fuente oficial de publicación de formularios E-14.",
      isOfficial: true,
      active: true,
    },
  });
  console.log(`✓ fuente: ${source.id}`);

  // Catálogo de prueba: 3 mesas en Antioquia / Medellín.
  const sample = [
    { dept: "05", deptName: "Antioquia", muni: "001", muniName: "Medellín", zone: "01", post: "10", table: "0001" },
    { dept: "05", deptName: "Antioquia", muni: "001", muniName: "Medellín", zone: "01", post: "10", table: "0002" },
    { dept: "05", deptName: "Antioquia", muni: "001", muniName: "Medellín", zone: "01", post: "11", table: "0001" },
  ];

  for (const t of sample) {
    const canonical = tableId({
      electionId: election.id,
      departmentCode: t.dept,
      municipalityCode: t.muni,
      zone: t.zone,
      post: t.post,
      table: t.table,
    });
    const territory = await prisma.territory.upsert({
      where: {
        uq_territory: {
          electionId: election.id,
          departmentCode: t.dept,
          municipalityCode: t.muni,
          zoneCode: t.zone,
          postCode: t.post,
          tableNumber: t.table,
        },
      },
      update: {},
      create: {
        electionId: election.id,
        departmentCode: t.dept,
        departmentName: t.deptName,
        municipalityCode: t.muni,
        municipalityName: t.muniName,
        zoneCode: t.zone,
        postCode: t.post,
        postName: `Puesto ${t.post}`,
        tableNumber: t.table,
      },
    });
    console.log(`  ✓ mesa ${canonical} -> ${territory.id}`);
  }

  // Prompt LLM versionado (RF-12) registrado en BD.
  await prisma.promptVersion.upsert({
    where: { version: "diff_analysis@1" },
    update: {},
    create: {
      version: "diff_analysis@1",
      task: "diff_analysis",
      body: "Prompt base de análisis de diferencias (ver packages/llm/src/prompts.ts).",
      model: null,
    },
  });
  console.log("✓ prompt: diff_analysis@1");

  console.log("\nSeed completado.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

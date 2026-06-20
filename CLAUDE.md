# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Qué es

Vigía E-14 preserva, verifica y compara formularios electorales E-14 oficiales para producir **evidencia técnica verificable** (no declara resultados ni fraude). Monorepo pnpm + Turborepo. La fuente de verdad del diseño es `docs/SDD-vigia-e14-v1.md`; las decisiones de despliegue/costo están en `docs/adr-001-costos-y-despliegue.md`. Idioma del proyecto y la comunicación: **español**.

## Principios inviolables (P1–P6) — NO violar nunca

Rechaza/replantea cualquier cambio que los incumpla. Detalle en `docs/SDD-vigia-e14-v1.md` §2.

- **P1 Inmutabilidad:** nunca sobrescribir ni borrar evidencia descargada. Cada descarga = observación nueva. Claves de storage content-addressed (incluyen `sha256`).
- **P2 Reproducibilidad:** hashes/manifiestos/diffs deterministas; prompts versionados; inputs hasheados.
- **P3 Separación dato/análisis/opinión:** capas separadas (dato crudo, OCR, análisis, LLM, revisión humana, conclusión).
- **P4 Human-in-the-loop:** `alerts.public=false` por defecto; alertas nivel ≥3 solo se publican tras revisión humana.
- **P5 Seguridad/legalidad:** solo fuentes públicas/autorizadas; rate-limit saliente; sin scraping abusivo.
- **P6 Lenguaje neutral:** prohibido "fraude/robo/manipulación..." en todo texto público y salidas LLM. Validar con `@vigia/validators` (`checkNeutralLanguage`).

## Comandos (gotchas no obvios)

- **Prisma exige `DATABASE_URL` aunque sea dummy** para `generate`/`build`/`typecheck`. Si no hay BD real:
  `export DATABASE_URL="postgresql://user:pass@localhost:5432/vigia?schema=public"`
- Genera el cliente Prisma **antes** de build/typecheck la primera vez: `pnpm db:generate`.
- Build / typecheck / test de todo el monorepo: `pnpm build` · `pnpm typecheck` · `pnpm test` (turbo).
- Test de un solo paquete: `pnpm --filter @vigia/crypto test`.
- BD local (target MVP): `docker compose -f infra/local/docker-compose.yml up -d`, luego `pnpm db:migrate`, `psql "$DATABASE_URL" -f infra/local/post-migrate.sql`, `pnpm seed`. Ver `infra/local/README.md`.
- pnpm vía corepack (`corepack enable pnpm`); Node ≥ 20.

## Arquitectura y convenciones

- **Despliegue MVP (ADR-001): LOCAL + Cloudflare R2 (evidencia) + backup B2.** NO usar Supabase Storage por defecto; el storage es **S3-compatible** (R2). `infra/supabase/` es solo la ruta de escalamiento gestionada.
- **Colas = `pgmq` sobre Postgres** (no Redis). Nombres y payloads en `@vigia/schemas` (`QueuePayloads`). worker-node y worker-python consumen colas distintas (ver `apps/*/`).
- Paquetes compartidos bajo scope `@vigia/*` con deps `workspace:*`; compilan a `dist/` (CommonJS) con `tsc`. `apps/web` es Next.js 15 (App Router).
- **El esquema Prisma (`packages/db/prisma/schema.prisma`) es la fuente del modelo de datos.** Lo que Prisma no expresa (CHECK de severidad 0–5, RLS, extensiones, FKs a `auth.users`) vive en SQL aparte (`infra/local/post-migrate.sql`, `infra/supabase/`).
- **LLM solo vía OpenRouter** (`@vigia/llm`), temperatura ≤0.2, salida JSON estricta validada por los 6 validadores de `@vigia/validators` antes de aceptarse. Solo se envían diffs `severity ≥ 2`.
- Severidad: escala canónica **0–5** (única en todo el repo).
- Commits: mensajes en español, estilo Conventional Commits (`feat:`, `docs:`, `chore:`...). Rama principal: `main`.

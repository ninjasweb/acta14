# Vigía E-14

Red ciudadana de **preservación, trazabilidad y análisis técnico** de formularios electorales E-14.
No declara resultados ni fraude: produce **evidencia técnica verificable** sobre existencia, integridad y cambios de actas.

> 📚 Documentación en [`docs/`](./docs): documento fundacional, técnico, **SDD** (diseño), metodología, notas legales y modelo de amenazas.

## Estado

**Fase 0 — Preparación** (scaffolding del monorepo). Ver `docs/SDD-vigia-e14-v1.md` §11.

## Arquitectura (resumen)

- **Todo sobre Supabase** (Postgres + Storage + Auth + colas `pgmq`/`pg_cron`, sin Redis).
- **Next.js 15** (dashboard público + panel privado + API) en Vercel.
- **worker-node (TS)**: downloader, hashing, manifest, timestamp (OpenTimestamps), LLM, alert.
- **worker-python (FastAPI)**: render, OCR, visual diff.
- **OpenRouter** como gateway LLM único.

## Estructura

```
apps/
  web/            Next.js: dashboard público + panel + API
  worker-node/    Agentes en TypeScript
  worker-python/  Agentes en Python (render/OCR/diff visual)
packages/
  db/             Prisma schema + cliente
  schemas/        Zod: API, LLM in/out, paquete de evidencia
  crypto/         Hashing (sha256/512/blake3) + claves de storage deterministas
  evidence/       Generación del paquete de evidencia
  llm/            Cliente OpenRouter + prompts versionados
  validators/     Validador de lenguaje neutral + validadores de salida LLM
infra/
  supabase/       SQL de extensiones (pgmq, pg_cron), colas y políticas RLS
scripts/          seed, descarga de muestra, hashing, manifiestos, etc.
docs/             Documentación del proyecto
```

## Requisitos

- Node ≥ 20 (ver `.nvmrc`)
- pnpm 9 (`corepack enable pnpm`)
- Python ≥ 3.11 (para `worker-python`)
- Un proyecto Supabase (DB + Storage + Auth)

## Puesta en marcha (Fase 0)

```bash
corepack enable pnpm
pnpm install

cp .env.example .env          # completa DATABASE_URL y claves de Supabase

# Cliente Prisma
pnpm db:generate

# Aplicar el esquema a tu base Supabase (requiere DATABASE_URL)
pnpm db:migrate

# Extensiones, colas y políticas (ejecutar en el SQL editor de Supabase
# o con psql): infra/supabase/migrations/*.sql

# Seed de una elección de prueba + catálogo
pnpm seed

# Build de todo el monorepo
pnpm build
```

### Workers (dev)

```bash
# worker-node
pnpm --filter @vigia/worker-node run dev      # healthcheck en :8081/health

# worker-python
cd apps/worker-python
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8082     # healthcheck en :8082/health
```

## Principios inviolables (no negociables)

P1 Inmutabilidad · P2 Reproducibilidad · P3 Separación dato/análisis/opinión ·
P4 Human-in-the-loop · P5 Seguridad y legalidad · P6 Lenguaje neutral.

Ver `docs/SDD-vigia-e14-v1.md` §2.

## Licencia

Por definir (recomendado: MIT / Apache-2.0 / AGPL). Ver `docs/legal-notes.md` §7.

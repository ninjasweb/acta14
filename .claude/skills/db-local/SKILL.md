---
name: db-local
description: Levanta la base de datos local (Postgres + pgmq en Docker), aplica el esquema Prisma, las CHECK constraints y el seed de prueba. Flujo de desarrollo local del MVP (ADR-001).
disable-model-invocation: true
---

Pon en marcha el entorno de datos local de Vigía E-14 (target MVP: local + R2/B2).
Requiere Docker corriendo. Detalle en `infra/local/README.md`.

```bash
# 1. Postgres local con pgmq
docker compose -f infra/local/docker-compose.yml up -d

# 2. Asegura DATABASE_URL apuntando a la BD local
export DATABASE_URL="${DATABASE_URL:-postgresql://vigia:vigia@localhost:5432/vigia?schema=public}"

# 3. Espera a que la BD esté lista, luego aplica esquema + constraints + seed
pnpm db:migrate
psql "$DATABASE_URL" -f infra/local/post-migrate.sql
pnpm seed
```

Verifica que `pgmq` y las colas existen:

```bash
docker exec vigia-db psql -U vigia -d vigia -c "select queue_name from pgmq.list_queues();"
```

Si la imagen no trae `pgmq`, cambia el `image:` en `infra/local/docker-compose.yml`
a `supabase/postgres` y reinicia. No apliques RLS ni FKs a `auth.users` en local
(eso es solo del despliegue gestionado, `infra/supabase/`).

# infra/local

Target de despliegue **local** del MVP (ADR-001): Postgres + pgmq en Docker, en
la máquina de Ali. Cómputo $0; la evidencia va a Cloudflare R2 + backup B2.

## Arranque

```bash
# 1. Postgres local con pgmq
docker compose -f infra/local/docker-compose.yml up -d

# 2. Esquema (desde la raíz, con DATABASE_URL apuntando a localhost)
pnpm db:migrate

# 3. CHECK constraints (post-migración)
psql "$DATABASE_URL" -f infra/local/post-migrate.sql

# 4. Seed de prueba
pnpm seed
```

`DATABASE_URL` para local (ver `.env.example`):

```
postgresql://vigia:vigia@localhost:5432/vigia?schema=public
```

## Verificar que pgmq está disponible

```bash
docker exec vigia-db psql -U vigia -d vigia -c "select extname from pg_extension;"
docker exec vigia-db psql -U vigia -d vigia -c "select queue_name from pgmq.list_queues();"
```

Si la imagen no trae `pgmq`, cambia el `image:` del compose a `supabase/postgres`
(también lo incluye) y vuelve a levantar.

## Diferencias con el despliegue gestionado (`infra/supabase`)

| | local | gestionado (Supabase) |
|---|---|---|
| Postgres | Docker | Supabase |
| pgmq | sí | sí |
| pg_cron | no (scheduler en worker) | sí |
| RLS / Auth | no | sí |
| Storage | R2 / B2 (S3-compatible) | R2 / B2 o Supabase Storage |

La app y los workers son los mismos en ambos targets (código portable).

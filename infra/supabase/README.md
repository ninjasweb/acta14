# infra/supabase

SQL específico de Supabase que **complementa** al esquema Prisma (`packages/db`).

## Orden de aplicación

1. **Esquema base (tablas):** `pnpm db:migrate` (Prisma) contra tu `DATABASE_URL`.
2. **Extensiones, colas, constraints y RLS:** ejecutar
   `migrations/0001_extensions_queues_policies.sql` en el SQL editor de Supabase
   o con `psql "$DATABASE_URL" -f migrations/0001_extensions_queues_policies.sql`.

## Qué hace `0001_extensions_queues_policies.sql`

- Habilita `pgmq` (colas) y `pg_cron` (scheduling).
- Crea las 10 colas del pipeline (SDD §3.3).
- Añade CHECK constraints de severidad/nivel (0–5).
- Vincula `users_profile` y `audit_log` a `auth.users`.
- Activa **RLS** con lectura pública del catálogo/evidencia y reglas de alertas
  (solo públicas para anónimos; staff ve todo — P4).
- Hace `audit_log` append-only.
- Crea el bucket privado `evidence` (inmutabilidad operada por convención de
  claves + uso de `service_role` solo en workers, SDD §3.4).

> Las escrituras de evidencia las hacen los workers con `SUPABASE_SERVICE_ROLE_KEY`,
> que bypassa RLS. Nunca expongas esa clave en el cliente.

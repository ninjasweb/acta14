-- Ejecutar DESPUÉS de `pnpm db:migrate` (cuando ya existen las tablas).
--   psql "$DATABASE_URL" -f infra/local/post-migrate.sql
--
-- En local NO se aplican RLS ni FKs a auth.users (no hay Supabase Auth):
-- eso corresponde al despliegue gestionado (infra/supabase). Aquí solo las
-- CHECK constraints de rango que Prisma no expresa (SDD §7.1).

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'ck_diff_severity') then
    alter table diffs add constraint ck_diff_severity check (severity between 0 and 5);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'ck_alert_level') then
    alter table alerts add constraint ck_alert_level check (alert_level between 0 and 5);
  end if;
end $$;

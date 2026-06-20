-- =============================================================================
-- Vigía E-14 — Infra Supabase (SDD §3.3, §3.4, §8)
-- Ejecutar DESPUÉS de aplicar el esquema Prisma (`prisma migrate deploy`),
-- en el SQL editor de Supabase o con psql. Idempotente donde es posible.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Extensiones: colas (pgmq) y scheduling (pg_cron)
-- ---------------------------------------------------------------------------
create extension if not exists pgmq cascade;
create extension if not exists pg_cron cascade;

-- ---------------------------------------------------------------------------
-- 2. Colas del pipeline (SDD §3.3). pgmq.create es idempotente.
-- ---------------------------------------------------------------------------
select pgmq.create('q_discover');
select pgmq.create('q_download');
select pgmq.create('q_hash');
select pgmq.create('q_render');
select pgmq.create('q_ocr');
select pgmq.create('q_diff');
select pgmq.create('q_llm');
select pgmq.create('q_alert');
select pgmq.create('q_manifest');
select pgmq.create('q_timestamp');

-- ---------------------------------------------------------------------------
-- 3. CHECK constraints de rango que Prisma no expresa (SDD §7.1)
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'ck_diff_severity') then
    alter table diffs add constraint ck_diff_severity check (severity between 0 and 5);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'ck_alert_level') then
    alter table alerts add constraint ck_alert_level check (alert_level between 0 and 5);
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 4. FKs hacia auth.users (Supabase) — perfiles y auditoría
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'fk_users_profile_auth') then
    alter table users_profile
      add constraint fk_users_profile_auth
      foreign key (id) references auth.users(id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'fk_audit_actor_auth') then
    alter table audit_log
      add constraint fk_audit_actor_auth
      foreign key (actor) references auth.users(id) on delete set null;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 5. Helper: rol del usuario autenticado
-- ---------------------------------------------------------------------------
create or replace function current_role_name()
returns text
language sql
stable
as $$
  select role::text from users_profile where id = auth.uid()
$$;

-- ---------------------------------------------------------------------------
-- 6. Row Level Security (SDD §8.1)
--    - Lectura pública de catálogo y evidencia.
--    - Alertas: solo públicas (public=true) visibles a anónimos; staff ve todo.
--    - Escritura: reservada al service_role (workers) — bypassa RLS por defecto.
--    - audit_log: append-only (sin update/delete para nadie vía políticas).
-- ---------------------------------------------------------------------------
alter table elections          enable row level security;
alter table territories        enable row level security;
alter table sources            enable row level security;
alter table form_observations  enable row level security;
alter table manifests          enable row level security;
alter table diffs              enable row level security;
alter table ocr_results        enable row level security;
alter table llm_analyses       enable row level security;
alter table alerts             enable row level security;
alter table audit_log          enable row level security;

-- Lectura pública (catálogo + evidencia preservada)
create policy "public_read_elections"   on elections         for select using (true);
create policy "public_read_territories" on territories       for select using (true);
create policy "public_read_sources"     on sources           for select using (true);
create policy "public_read_obs"         on form_observations for select using (true);
create policy "public_read_manifests"   on manifests         for select using (true);
create policy "public_read_diffs"       on diffs             for select using (true);
create policy "public_read_ocr"         on ocr_results       for select using (true);
create policy "public_read_llm"         on llm_analyses      for select using (true);

-- Alertas: anónimos solo ven públicas; staff (reviewer/legal/admin) ve todo (P4)
create policy "read_public_alerts" on alerts
  for select using (
    public = true
    or current_role_name() in ('admin', 'reviewer', 'legal')
  );

-- Solo reviewer/legal/admin pueden actualizar alertas (confirmar/descartar/publicar)
create policy "staff_update_alerts" on alerts
  for update using (current_role_name() in ('admin', 'reviewer', 'legal'))
  with check (current_role_name() in ('admin', 'reviewer', 'legal'));

-- audit_log: cualquiera autenticado puede insertar; NADIE puede update/delete
create policy "audit_insert" on audit_log
  for insert with check (auth.uid() is not null);
create policy "audit_read_staff" on audit_log
  for select using (current_role_name() in ('admin', 'reviewer', 'legal'));
-- (no se crean políticas de UPDATE/DELETE => quedan denegadas por RLS)

-- ---------------------------------------------------------------------------
-- 7. Storage: bucket de evidencia inmutable (SDD §3.4)
--    Crear el bucket 'evidence' (privado) desde el panel o con la API.
--    Política sugerida: los workers usan service_role (bypassa RLS); los
--    objetos NUNCA se actualizan ni borran. Lectura pública controlada por
--    URLs firmadas o por un bucket público de solo-lectura para originales.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('evidence', 'evidence', false)
on conflict (id) do nothing;

-- Verificación de integridad recurrente (SDD §3.4): re-hash semanal.
-- El job real (compara muestra de Storage vs form_observations.sha256) se
-- registra cuando el worker exponga el endpoint correspondiente. Ejemplo:
-- select cron.schedule('rehash-weekly', '0 3 * * 0', $$ select 1 $$);

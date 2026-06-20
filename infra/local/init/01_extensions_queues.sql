-- Se ejecuta UNA vez al inicializar el contenedor (data dir vacío).
-- Solo extensiones + colas: las tablas las crea Prisma después (db:migrate),
-- y las CHECK constraints van en post-migrate.sql.

-- Colas (SDD §3.3). pgmq no requiere shared_preload_libraries.
create extension if not exists pgmq cascade;

-- pg_cron se OMITE en local (requiere preload y, a esta escala, el worker
-- programa internamente). Se usa en el despliegue gestionado (infra/supabase).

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

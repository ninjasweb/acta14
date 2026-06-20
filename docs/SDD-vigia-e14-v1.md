# Vigía E-14 — Software Design Document (SDD)

**Versión:** 1.0
**Estado:** Aprobado para construcción
**Fecha:** 2026-06-20
**Basado en:** `docs/documento-tecnico-v-0-1.md`
**Autor del sistema:** Ali (alirrgg@gmail.com)

---

## 0. Cómo usar este documento

Este SDD es el contrato de construcción del MVP completo (Fases 0–5). Un desarrollador debe poder construir el sistema **de principio a fin** leyendo solo este documento.

Convenciones:

- **RF-xx** = Requisito Funcional. **RNF-xx** = Requisito No Funcional. **DEC-xx** = Decisión de arquitectura.
- Cada requisito tiene **Criterios de Aceptación (CA)** verificables.
- El símbolo ⛔ marca una **regla inviolable** (rompe la confianza del sistema si se incumple).
- El símbolo 🔁 marca trabajo **idempotente** (debe poder reejecutarse sin efectos colaterales).

Trazabilidad: cada decisión y requisito apunta a la sección del documento técnico original cuando aplica (ej. `[DT §10.3]`).

---

## 1. Resumen ejecutivo y alcance

### 1.1 Qué es

Vigía E-14 es una **red de agentes técnicos** que descarga, preserva, verifica, compara y analiza formularios electorales E-14 de fuentes oficiales, creando una **capa independiente de trazabilidad digital**. No declara resultados ni fraude: produce **evidencia técnica verificable** sobre existencia, integridad y cambios entre versiones de actas. [DT §1]

### 1.2 Alcance de este SDD

✅ **Dentro de alcance (Fases 0–5):**

1. Registro de fuentes y catálogo territorial de mesas.
2. Descarga controlada e inmutable de actas.
3. Hashing criptográfico (SHA-256/512).
4. Manifiestos firmados + sellado de tiempo OpenTimestamps.
5. Render PDF→PNG, OCR y extracción de campos electorales.
6. Diffs (binario, visual, OCR, electoral) con clasificación de severidad.
7. LLM Analysis Engine vía OpenRouter (asistente, no autoridad).
8. Panel privado de revisión humana (human-in-the-loop).
9. Dashboard público + API pública de evidencia.

❌ **Fuera de alcance (explícito):**

- Declaración de resultados electorales o de fraude. [DT §22]
- Scraping intrusivo, evasión de controles o saturación de servidores. [DT §3.5]
- Procesamiento de datos personales no esenciales.
- App móvil nativa (solo web responsive).
- Federación multi-país (diseño preparado, no implementado: `country` existe pero el MVP es `CO`).

### 1.3 Definición de MVP exitoso (Definition of Done global)

El sistema está terminado cuando, sobre una muestra real de ≥100 actas, demuestra de forma reproducible: descarga → preservación → hash publicado → manifiesto sellado → detección de cambios entre dos descargas → OCR de campos básicos → resumen LLM → revisión humana obligatoria antes de publicar → paquete de evidencia descargable. [DT §25]

---

## 2. Principios de diseño (restricciones transversales)

Estos principios condicionan TODO el diseño. Cualquier PR que los viole se rechaza.

| ID | Principio | Implicación técnica | DT |
|----|-----------|---------------------|----|
| **P1 — Inmutabilidad** ⛔ | Ningún archivo descargado se sobrescribe. Cada descarga es una observación independiente. | Storage con claves content-addressed; nunca `UPDATE` ni `DELETE` sobre bytes originales; bucket sin permisos de overwrite. | §3.1 |
| **P2 — Reproducibilidad** | Todo hallazgo se verifica repitiendo el proceso. | Hashes publicados, manifiestos firmados, diffs deterministas, prompts versionados, inputs hasheados. | §3.2 |
| **P3 — Separación dato/análisis/opinión** | Distinguir dato crudo, dato procesado, OCR, análisis automático, análisis LLM, revisión humana, conclusión. | Tablas separadas por capa; el dashboard etiqueta el origen de cada afirmación. | §3.3 |
| **P4 — Human-in-the-loop** ⛔ | Ninguna alerta crítica se publica automáticamente. | `alerts.public=false` por defecto; solo un humano con rol `reviewer`/`legal` puede marcar `public=true`. | §3.4 |
| **P5 — Seguridad y legalidad** ⛔ | Solo fuentes públicas/autorizadas. Sin intrusión ni saturación. | Rate limiting saliente, `robots`-aware, backoff, user-agent identificable. | §3.5 |
| **P6 — Lenguaje neutral** ⛔ | Prohibido "fraude", "robo", "manipulación comprobada". Permitido "cambio de hash detectado", "requiere revisión humana". | Validador de lenguaje sobre salidas LLM y textos públicos. | §22 |

---

## 3. Decisiones de arquitectura

### 3.1 Stack definitivo (lo más simple que funcione 100%)

> **DEC-01 — "Todo sobre Supabase + un worker Python".** Se minimiza el número de proveedores para reducir puntos de fallo operativos, manteniendo capacidad real de OCR/visión.
>
> **⚠️ Actualización (ADR-001).** Para el MVP a escala "miles", el **target de despliegue** es **local + Cloudflare R2/B2** (costo casi-cero): Postgres+pgmq+workers locales, evidencia en R2 con backup B2, publicación como snapshot estático en Cloudflare Pages. Supabase queda como **ruta de escalamiento gestionada**. La **arquitectura lógica** de esta sección (componentes, colas, datos, agentes) **no cambia** — solo cambia dónde se despliega y cómo se expone lo público. Ver `docs/adr-001-costos-y-despliegue.md`.

| Capa | Tecnología | Justificación |
|------|-----------|---------------|
| Monorepo | **pnpm workspaces + Turborepo** | Builds incrementales, un solo repo. [DT §18] |
| Web (UI + API + Dashboard) | **Next.js 15 (App Router) + TypeScript**, deploy en **Vercel** | Un solo despliegue para frontend público, panel privado y API. |
| Base de datos | **PostgreSQL gestionado en Supabase** | DB + extensiones en un solo lugar. |
| ORM | **Prisma** | Conocido por Ali, migraciones versionadas. [DT §6.2] |
| Storage de evidencia | **Supabase Storage** (S3-compatible) | Evita Cloudflare R2; mismo proveedor que DB. Inmutabilidad por convención de claves + política de bucket. |
| Auth + roles | **Supabase Auth** + RLS | Roles `admin/reviewer/legal/observer/public` sin servidor de auth aparte. [DT §16.1] |
| Colas y scheduling | **`pgmq` (Postgres Message Queue) + `pg_cron`** | ⚠️ **Sin Redis.** Las colas viven en Postgres. Menos infraestructura. |
| Worker liviano (TS) | Servicio Node en **Railway/Fly.io** (contenedor) | downloader, hashing, manifest, timestamp, alert. |
| Worker pesado (Python) | Servicio FastAPI en **Railway/Fly.io** (contenedor) | render, OCR, visual diff. Necesita compute persistente. |
| OCR | **PaddleOCR** (primario) + **Tesseract** (segundo motor para alertas críticas) | Doble OCR en casos sensibles. [DT §10.8] |
| Render PDF | **pdf2image + poppler** / **pypdfium2** | PDF→PNG por página. |
| Visual diff | **OpenCV + Pillow + scikit-image (SSIM)** | Diferencia por píxel y estructural. |
| Hashing | **Node `crypto`** (sha256/512) + **blake3** opcional | Sobre bytes exactos. [DT §10.4] |
| Timestamping | **OpenTimestamps** (`opentimestamps-client`, CLI `ots`) | Sello sobre el hash del manifiesto. [DT §10.6] |
| LLM | **OpenRouter** (gateway único) | Un API key; modelos de visión/texto configurables por env. |
| Observabilidad | **Sentry** + logging estructurado (pino) | Errores y trazas. [DT §6.1] |

**Total de servicios gestionados: 3** (Vercel, Supabase, un proveedor de contenedores para los 2 workers). Esto cumple "lo más simple que funcione".

### 3.2 Diagrama de componentes lógico

```text
                         ┌──────────────────────────────────────────┐
                         │            Vercel (Next.js 15)            │
                         │  ┌───────────────┐   ┌─────────────────┐  │
   Ciudadanía  ───────▶  │  │ Dashboard     │   │ Public Evidence │  │
   (público)             │  │ Público (SSR) │   │ API (/api/*)    │  │
                         │  └───────────────┘   └─────────────────┘  │
   Revisores ────────▶   │  ┌──────────────────────────────────────┐ │
   (auth)                │  │ Human Review Console (panel privado)  │ │
                         │  └──────────────────────────────────────┘ │
                         └──────────────┬────────────┬───────────────┘
                                        │            │
                              Prisma    │            │ enqueue (pgmq)
                                        ▼            ▼
                         ┌──────────────────────────────────────────┐
                         │              SUPABASE                     │
                         │  Postgres (datos) + pgmq (colas)          │
                         │  + pg_cron (scheduler) + Storage (evidencia)│
                         │  + Auth (roles/RLS)                       │
                         └──────┬───────────────────────┬───────────┘
                                │ poll cola              │ poll cola
                                ▼                        ▼
                 ┌───────────────────────┐   ┌──────────────────────────┐
                 │  worker-node (TS)      │   │  worker-python (FastAPI) │
                 │  • Source Discovery    │   │  • Render (PDF→PNG)       │
                 │  • Table Catalog       │   │  • OCR (Paddle/Tesseract) │
                 │  • Downloader          │   │  • Visual Diff (OpenCV)   │
                 │  • Hashing             │   └──────────────────────────┘
                 │  • Manifest            │
                 │  • Timestamp (OTS)     │            ┌──────────────┐
                 │  • Alert Engine        │ ─────────▶ │  OpenRouter  │
                 │  • LLM Analysis Engine │            │ (LLM/visión) │
                 └───────────────────────┘            └──────────────┘
                                │
                                ▼ fuentes oficiales (HTTP, rate-limited)
                         ┌──────────────────┐
                         │  Registraduría / │
                         │  fuentes E-14    │
                         └──────────────────┘
```

### 3.3 Colas y orquestación (pgmq)

Cada etapa del pipeline es una cola `pgmq` independiente. El paso N encola el paso N+1 al terminar. Esto da **reintentos, idempotencia y trazabilidad** sin Redis.

| Cola | Productor | Consumidor | Payload |
|------|-----------|-----------|---------|
| `q_discover` | `pg_cron` (cada N min) | worker-node | `{ source_id }` |
| `q_download` | discovery / catalog | worker-node | `{ table_id, form_type, source_id }` |
| `q_hash` | downloader | worker-node | `{ observation_id }` |
| `q_render` | hashing | worker-python | `{ observation_id }` |
| `q_ocr` | render | worker-python | `{ observation_id }` |
| `q_diff` | ocr / downloader (si hay previa) | worker-python | `{ observation_a_id, observation_b_id }` |
| `q_llm` | diff (si severity ≥ 2) | worker-node | `{ diff_id }` |
| `q_alert` | diff / llm | worker-node | `{ diff_id }` |
| `q_manifest` | `pg_cron` (por lote/hora) | worker-node | `{ batch_id }` |
| `q_timestamp` | manifest | worker-node | `{ manifest_id }` |

> **DEC-02 — Backpressure.** El downloader respeta un *token bucket* por dominio (RNF-05). Si la cola `q_download` crece más rápido de lo permitido, los mensajes esperan; nunca se acelera la descarga para "vaciar la cola".

### 3.4 Política de inmutabilidad del storage ⛔

- Clave determinística content-addressed (incluye `sha256`): un mismo contenido siempre cae en la misma clave; contenido distinto → clave distinta. Nunca se sobrescribe.
- El bucket `evidence` se configura **sin** permiso de `update`/`delete` para el rol de servicio del worker (solo `insert`/`select`). El borrado solo es posible con la `service_role` key de admin, auditado.
- Verificación periódica (`pg_cron` semanal): re-hash de una muestra aleatoria de objetos y comparación contra `form_observations.sha256`. Discrepancia ⇒ alerta interna nivel crítico. [DT §16.2]

---

## 4. Requisitos funcionales

> Cada RF mapea a uno o más agentes (§6) y a fases del roadmap (§11).

### 4.1 Registro de fuentes y catálogo

**RF-01 — Registro de fuentes oficiales.** El sistema permite registrar fuentes (`sources`) con tipo, URL base, oficialidad y estado. [DT §5.1, §10.1]
- **CA-01.1:** Un admin puede crear/editar/desactivar una fuente vía panel.
- **CA-01.2:** Cada fuente almacena `is_official` y `source_type ∈ {official, witness, observer, media, citizen_unverified}`.
- **CA-01.3:** Fuentes no oficiales nunca se mezclan con oficiales sin etiqueta visible. [DT §13.3]

**RF-02 — Descubrimiento de rutas (Source Discovery Agent).** Detecta patrones de URL y cambios estructurales del sitio fuente. [DT §10.1]
- **CA-02.1:** Genera la salida JSON `{ source_id, base_url, detected_routes[], parameters[], status, last_checked_at }`.
- **CA-02.2:** Si la estructura del sitio cambia (selector/patrón ya no resuelve), crea una alerta interna y marca `sources.active=false` pendiente de revisión.

**RF-03 — Catálogo territorial de mesas (Table Catalog Agent).** Construye y mantiene `territories`. [DT §10.2]
- **CA-03.1:** Asigna ID único por mesa: `{election_id}:{department_code}:{municipality_code}:{zone}:{post}:{table}`.
- **CA-03.2:** Detecta y rechaza duplicados (constraint único sobre la tupla territorial). 🔁

### 4.2 Descarga y preservación

**RF-04 — Descarga inmutable (Downloader Agent).** Descarga cada acta como observación única sin alterar el archivo. [DT §10.3]
- **CA-04.1:** Cada descarga crea una fila en `form_observations` con `downloaded_at_utc/local`, `http_status`, `content_type`, `content_length`, `original_filename`, `storage_key`.
- **CA-04.2:** Reintentos con backoff exponencial; errores 4xx/5xx se registran en `fetch_errors` sin crear observación.
- **CA-04.3:** ⛔ Nunca sobrescribe un archivo existente (P1).
- **CA-04.4:** Respeta rate limit por dominio (RNF-05) y user-agent identificable.

**RF-05 — Hashing (Hashing Agent).** Calcula SHA-256 (obligatorio), SHA-512 (recomendado), BLAKE3 (opcional) sobre los bytes exactos. [DT §10.4]
- **CA-05.1:** El hash se calcula sobre el archivo original, nunca sobre OCR ni render. ⛔
- **CA-05.2:** `sha256` es NOT NULL en `form_observations`.

**RF-06 — Manifiestos (Manifest Agent).** Agrupa observaciones en manifiestos firmables. [DT §10.5]
- **CA-06.1:** Estrategia: un manifiesto por lote de descarga; **un manifiesto por hora durante eventos críticos**; por departamento si el volumen es alto.
- **CA-06.2:** El manifiesto incluye `items[]` con `observation_id, source_url, storage_key, sha256, downloaded_at_utc`.
- **CA-06.3:** Se calcula `sha256` del manifiesto y se firma (`signature`, `signed_by`).

**RF-07 — Sellado de tiempo (Timestamp Agent — OpenTimestamps).** Genera prueba temporal de existencia del hash del manifiesto. [DT §10.6]
- **CA-07.1:** Se genera un `.ots` para el `sha256` del manifiesto y se guarda junto al manifiesto en Storage (`/manifests/{batch_id}.ots`).
- **CA-07.2:** El estado del timestamp se rastrea: `pending` (recién sellado) → `confirmed` (tras `ots upgrade` exitoso). Un `pg_cron` diario intenta `upgrade` de los `.ots` pendientes.
- **CA-07.3:** El método y la clave de prueba se guardan en `manifests.timestamp_method='opentimestamps'` y `timestamp_proof_key`.
- **CA-07.4:** Alertas críticas reciben timestamp adicional propio.

### 4.3 Procesamiento

**RF-08 — Render (Render Agent).** Convierte PDF/imagen a PNG normalizado por página. [DT §10.7]
- **CA-08.1:** ⛔ El render nunca reemplaza al original; se guarda como derivado en `/rendered/{observation_id}/page-N.png`.
- **CA-08.2:** Normaliza resolución, corrige rotación, genera miniatura.

**RF-09 — OCR (OCR Agent).** Extrae texto y campos electorales. [DT §10.8]
- **CA-09.1:** Salida estructurada `{ engine, raw_text, fields{ table, total_votes, blank_votes, null_votes, candidate_votes[] }, confidence }` en `ocr_results`.
- **CA-09.2:** Campos con `confidence` < umbral (default 0.80) se marcan para revisión humana.
- **CA-09.3:** En alertas críticas (nivel ≥ 3) se ejecuta **doble OCR** con motores distintos y se comparan.
- **CA-09.4:** ⛔ El OCR es auxiliar, nunca definitivo.

**RF-10 — Visual Diff (Visual Diff Agent).** Compara dos observaciones en 8 dimensiones. [DT §10.9, §13.1]
- **CA-10.1:** Calcula: hash exacto, tamaño, metadatos, imagen renderizada, diff por píxel, diff estructural (SSIM), diff OCR, diff de campos electorales.
- **CA-10.2:** Produce fila en `diffs` con flags `binary_changed, visual_changed, ocr_changed, electoral_content_changed`, `severity`, `summary`, `diff_artifact_key`.
- **CA-10.3:** Guarda artefactos en `/diffs/{diff_id}/{visual-diff.png, ocr-diff.json, report.md}`.

**RF-11 — Comparaciones de negocio.** [DT §13]
- **CA-11.1:** *Mismo archivo, distinta descarga*: compara URL, hora, sha256, tamaño, headers, render, OCR, campos.
- **CA-11.2:** *Misma mesa, distinto tipo E-14* (transmisión vs delegados vs claveros vs copia ciudadana): compara totales, votos por candidato, blancos, nulos, no marcados, sufragantes.
- **CA-11.3:** *Misma mesa, distinta fuente*: clasifica y etiqueta el origen; oficial y no-oficial nunca se mezclan sin etiqueta.

### 4.4 LLM y alertas

**RF-12 — LLM Analysis Engine (OpenRouter).** Asiste el análisis, **no** es autoridad. [DT §11]
- **CA-12.1:** Entrada conforme al esquema `diff_analysis` [DT §11.3]; salida **JSON estricto** `{ summary, detected_differences[], possible_explanations[], risk_level, confidence, requires_human_review, recommended_next_step, do_not_conclude[] }`.
- **CA-12.2:** Prompts **versionados** (`prompt_version`) y `input_hash` (hash del payload enviado) guardados en `llm_analyses`. [DT §11.4]
- **CA-12.3:** Temperatura baja (≤ 0.2). [DT §11.6]
- **CA-12.4:** ⛔ Nunca declara fraude, inventa datos, corrige votos, ni publica automáticamente. [DT §11.1]
- **CA-12.5:** Toda salida pasa los 6 validadores de §11.5 (ver RF-13).

**RF-13 — Validación de salida LLM.** [DT §11.5]
- **CA-13.1:** (1) JSON válido, (2) conforme a esquema (zod), (3) sin lenguaje acusatorio (validador de léxico, P6), (4) cita IDs de evidencia existentes, (5) no inventa mesas/votos/URLs, (6) marca `requires_human_review=true` en niveles sensibles (≥ 3).
- **CA-13.2:** Si cualquier validador falla, la salida se descarta, se registra el fallo y el caso pasa a cola de revisión humana sin análisis LLM publicado.

**RF-14 — Alert Engine.** Clasifica diffs y genera alertas con severidad 0–5. [DT §10, §12]
- **CA-14.1:** Mapea señales a nivel: 0 sin anomalía; 1 cambio binario; 2 visual no electoral; 3 electoral posible (OCR/visión); 4 electoral confirmado por humano; 5 crítico.
- **CA-14.2:** ⛔ `alerts.public=false` por defecto. Solo nivel 0–2 pueden auto-clasificarse; **niveles 3–5 exigen revisión humana antes de publicar** (P4).
- **CA-14.3:** Cada alerta tiene título neutral (P6), nivel, estado, archivos comparados, evidencia técnica, resumen humano, salida LLM (si existe), recomendación y **advertencia sobre límites de interpretación**. [DT §14.3]

### 4.5 Revisión humana, dashboard y API

**RF-15 — Human Review Console.** Panel privado con roles. [DT §5.1 #11, §17.6]
- **CA-15.1:** Un `reviewer`/`legal` puede confirmar o descartar una alerta, dejando registro (`reviewed_by`, `reviewed_at`).
- **CA-15.2:** Confirmar una alerta nivel 3 la promueve a nivel 4. Descartarla la cierra con motivo.
- **CA-15.3:** Solo `reviewer`/`legal` pueden marcar `public=true`. Toda acción queda en `audit_log`.

**RF-16 — Dashboard público.** [DT §14]
- **CA-16.1:** Métricas públicas: actas detectadas/descargadas/con hash/con timestamp, cobertura por depto/municipio, mesas con múltiples versiones, alertas por nivel, revisadas, descartadas, tiempo medio de preservación.
- **CA-16.2:** Vista de mesa `/e/{election_id}/mesa/{mesa_id}` con ubicación, tipos de E-14, historial de descargas, hashes, manifiestos, timestamps, diffs, estado de revisión y **descarga de paquete de evidencia**.
- **CA-16.3:** Vista de alerta con todos los campos de CA-14.3.

**RF-17 — API pública de evidencia.** [DT §15]
- **CA-17.1:** Endpoints: `GET /api/elections`, `/api/elections/{id}/coverage`, `/api/elections/{id}/territories`, `/api/mesa/{mesa_id}`, `/api/observations/{id}`, `/api/observations/{id}/evidence`, `/api/diffs/{id}`, `/api/alerts`, `/api/alerts/{id}`, `/api/manifests/{id}`.
- **CA-17.2:** `/api/observations/{id}` devuelve el contrato de §7.4 (incluye `public_file_url`, `timestamp_proof`, `status`).
- **CA-17.3:** Solo se exponen datos de alertas con `public=true`. Las no públicas devuelven 404 a no autenticados.

**RF-18 — Paquete de evidencia descargable.** Genera el JSON de evidencia por archivo de §9 + enlaces a original, render, OCR, manifiesto y `.ots`. [DT §9]
- **CA-18.1:** Cualquier ciudadano puede descargar el paquete de evidencia de una observación pública y verificar el hash localmente.

---

## 5. Requisitos no funcionales

| ID | Requisito | Criterio verificable |
|----|-----------|----------------------|
| **RNF-01 — Inmutabilidad** ⛔ | Bytes originales nunca cambian. | Re-hash periódico coincide al 100% (§3.4). |
| **RNF-02 — Reproducibilidad** | Un tercero reproduce cualquier hallazgo. | Documentación + scripts (`scripts/*`) permiten recalcular hash y diff. |
| **RNF-03 — Disponibilidad** | Dashboard público disponible durante jornada electoral. | ≥ 99% uptime en evento; degradación elegante si workers caen (lo público sigue sirviendo). |
| **RNF-04 — Escalabilidad** | Soporta cientos de miles de mesas. | Colas pgmq + índices (§7); el throughput de descarga lo limita el rate limit ético, no el sistema. |
| **RNF-05 — Cortesía con la fuente** ⛔ | No saturar servidores oficiales. | Token bucket por dominio (default conservador: p.ej. ≤ 2 req/s/dominio configurable), backoff, respeto a `Retry-After`. [DT §3.5] |
| **RNF-06 — Seguridad** | Panel autenticado, roles, rate limit del API, logs. | Ver §8. [DT §16] |
| **RNF-07 — Trazabilidad/Auditoría** | Toda acción humana e interna es auditable. | `audit_log` inmutable; logs estructurados. |
| **RNF-08 — Privacidad** | No exponer datos personales innecesarios. | Redacción de PII antes de enviar a LLM; no se publican firmas/cédulas legibles si aparecen. [DT §11.6, §16.3] |
| **RNF-09 — Neutralidad** ⛔ | Lenguaje no acusatorio en todo lo público. | Validador de léxico bloquea términos prohibidos (P6). [DT §22] |
| **RNF-10 — Costo LLM controlado** | Evitar gasto descontrolado. | Solo se envía a LLM lo necesario (diffs severity ≥ 2); caché por `input_hash`; presupuesto/alerta de gasto en OpenRouter. [DT §11.6] |
| **RNF-11 — Observabilidad** | Errores y latencias visibles. | Sentry + métricas de calidad (§10). |
| **RNF-12 — Portabilidad de evidencia** | La evidencia sobrevive a la caída del proyecto. | Backups en ubicación secundaria; manifiestos + `.ots` verificables fuera del sistema. [DT §16.2] |

---

## 6. Diseño de los agentes (workers)

Cada agente es un consumidor de su cola pgmq. Patrón común: `read → process (idempotente 🔁) → persist → enqueue next → ack`. Si falla, el mensaje vuelve a la cola (visibility timeout) hasta `max_retries`, luego va a *dead letter*.

### 6.1 worker-node (TypeScript) — `apps/worker-node`

1. **Source Discovery Agent** → consume `q_discover`. Resuelve rutas, detecta cambios estructurales, encola `q_download` para mesas pendientes. (RF-02)
2. **Table Catalog Agent** → puebla `territories` (RF-03). Ejecutado por script de seed y/o discovery.
3. **Downloader Agent** → consume `q_download`. Token bucket por dominio, backoff, guarda bytes en Storage con clave content-addressed, crea `form_observations`, vincula `previous_observation_id` si ya existía una observación para `(table, form_type, source)`. Encola `q_hash`. (RF-04)
   ```text
   for msg in q_download:
     url = build_url(table, form_type)
     resp = fetch(url, {ua, timeout, respectRateLimit})
     if resp.status == 200:
       bytes = resp.body
       sha256 = sha256(bytes)
       key = storageKey(election, territory, form_type, ts, sha256)
       if not exists(key): putImmutable(key, bytes)   # P1
       obs = createObservation(metadata, key, sha256)
       enqueue(q_hash, {observation_id: obs.id})
     else:
       logFetchError(table, form_type, resp.status)    # sin observación
   ```
4. **Hashing Agent** → consume `q_hash`. Recalcula sha256 (verifica contra el de descarga), añade sha512/blake3, encola `q_render`. (RF-05)
5. **Manifest Agent** → consume `q_manifest` (disparado por `pg_cron`). Agrupa observaciones del lote, escribe manifiesto JSON a Storage, calcula y firma su hash, encola `q_timestamp`. (RF-06)
6. **Timestamp Agent** → consume `q_timestamp`. Ejecuta `ots stamp` sobre el hash del manifiesto, guarda `.ots`, marca `pending`. Un cron diario hace `ots upgrade`. (RF-07)
7. **LLM Analysis Engine** → consume `q_llm`. Construye payload (redacta PII, RNF-08), llama OpenRouter (temp ≤ 0.2), valida salida (RF-13), persiste en `llm_analyses`. Caché por `input_hash` (RNF-10). (RF-12)
8. **Alert Engine** → consume `q_alert`. Clasifica severidad, crea/actualiza `alerts` con `public=false`. (RF-14)

### 6.2 worker-python (FastAPI) — `apps/worker-python`

Expone también endpoints internos para health/metrics; consume colas vía polling a pgmq (con cliente Postgres).

1. **Render Agent** → `q_render`: PDF→PNG (pypdfium2/pdf2image), normaliza, miniatura, guarda derivados, encola `q_ocr`. (RF-08)
2. **OCR Agent** → `q_ocr`: PaddleOCR primario; campos estructurados; doble OCR (Tesseract) si la observación pertenece a un caso nivel ≥ 3. Guarda `ocr_results`. Si existe `previous_observation_id`, encola `q_diff`. (RF-09)
3. **Visual Diff Agent** → `q_diff`: compara A vs B en las 8 dimensiones (OpenCV píxel + SSIM estructural + diff OCR + diff campos), genera artefactos, escribe `diffs`. Si `severity ≥ 2` encola `q_llm`; siempre encola `q_alert`. (RF-10, RF-11)

### 6.3 Idempotencia y reintentos 🔁

- Todas las escrituras usan upsert por clave natural (`observation_id`, `diff_id`, `input_hash`) → reprocesar un mensaje no duplica datos.
- `max_retries` por cola (default 5); dead-letter table `q_<name>_dlq` para inspección manual.
- El sello de tiempo y la firma son idempotentes por `manifest_id`.

---

## 7. Modelo de datos

Se parte del esquema del documento técnico [DT §7] y se **endurece** con FKs, constraints, índices y tablas operativas faltantes. IDs como `TEXT` (ULID/cuid) para compatibilidad con el doc.

### 7.1 Cambios respecto al doc original (deltas)

1. ➕ Tablas nuevas: `fetch_errors`, `audit_log`, `users_profile` (roles), `prompt_versions`, y tablas DLQ por cola.
2. 🔒 Constraints: único territorial; `severity` y `alert_level` con `CHECK (0..5)`; `sha256` NOT NULL; FKs explícitas con `ON DELETE RESTRICT` sobre evidencia (no se borra evidencia en cascada).
3. ⚡ Índices: por `election_id`, `territory_id`, `(territory_id, form_type)`, `sha256`, `status`, `alert_level`, `previous_observation_id`.
4. 🕒 Timestamps en `timestamptz` (no `timestamp`) para evitar ambigüedad de zona.
5. ➕ Columnas: `form_observations.run_id`, `observations.etag/last_modified`; `manifests.timestamp_status`; `alerts.severity_source ∈ {auto, human}`.

### 7.2 DDL endurecido (extracto representativo)

```sql
-- Roles de usuario (mapea a Supabase Auth)
CREATE TABLE users_profile (
  id            UUID PRIMARY KEY REFERENCES auth.users(id),
  role          TEXT NOT NULL DEFAULT 'observer'
                CHECK (role IN ('admin','reviewer','legal','observer')),
  display_name  TEXT,
  created_at    TIMESTAMPTZ DEFAULT now()
);

-- Territorios: unicidad por tupla electoral
ALTER TABLE territories
  ADD CONSTRAINT uq_territory UNIQUE
  (election_id, department_code, municipality_code, zone_code, post_code, table_number);

-- Observaciones: integridad de evidencia
ALTER TABLE form_observations
  ALTER COLUMN sha256 SET NOT NULL,
  ADD COLUMN run_id TEXT,
  ADD COLUMN etag TEXT,
  ADD COLUMN last_modified TEXT,
  ADD CONSTRAINT fk_prev FOREIGN KEY (previous_observation_id)
      REFERENCES form_observations(id) ON DELETE RESTRICT;
CREATE INDEX ix_obs_territory_form ON form_observations(territory_id, form_type);
CREATE INDEX ix_obs_sha ON form_observations(sha256);
CREATE INDEX ix_obs_prev ON form_observations(previous_observation_id);

-- Diffs/alerts: severidad acotada
ALTER TABLE diffs   ADD CONSTRAINT ck_sev   CHECK (severity     BETWEEN 0 AND 5);
ALTER TABLE alerts  ADD CONSTRAINT ck_level CHECK (alert_level  BETWEEN 0 AND 5);
ALTER TABLE alerts  ADD COLUMN severity_source TEXT NOT NULL DEFAULT 'auto'
                    CHECK (severity_source IN ('auto','human'));

-- Errores de descarga (no crean observación)
CREATE TABLE fetch_errors (
  id          TEXT PRIMARY KEY,
  territory_id TEXT REFERENCES territories(id),
  source_id   TEXT REFERENCES sources(id),
  form_type   TEXT,
  url         TEXT,
  http_status INTEGER,
  error       TEXT,
  run_id      TEXT,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- Auditoría inmutable (append-only; sin UPDATE/DELETE por política RLS)
CREATE TABLE audit_log (
  id         TEXT PRIMARY KEY,
  actor      UUID REFERENCES auth.users(id),
  action     TEXT NOT NULL,
  entity     TEXT NOT NULL,
  entity_id  TEXT NOT NULL,
  payload    JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Versionado de prompts LLM
CREATE TABLE prompt_versions (
  version    TEXT PRIMARY KEY,
  task       TEXT NOT NULL,
  body       TEXT NOT NULL,
  model      TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Estado de timestamp en manifests
ALTER TABLE manifests
  ADD COLUMN timestamp_status TEXT NOT NULL DEFAULT 'pending'
  CHECK (timestamp_status IN ('pending','confirmed','failed'));
```

> Las tablas base (`elections`, `territories`, `sources`, `form_observations`, `manifests`, `diffs`, `ocr_results`, `llm_analyses`, `alerts`) conservan las columnas del DT §7 y se materializan en `prisma/schema.prisma` con estos endurecimientos.

### 7.3 Estructura de almacenamiento (Supabase Storage)

Idéntica al DT §8 — clave determinística:

```text
/elections/{election_id}/raw/{dept}/{muni}/{zone}/{post}/{table}/{form_type}/{ts}_{sha256}.pdf
/elections/{election_id}/rendered/{observation_id}/page-N.png
/elections/{election_id}/ocr/{observation_id}/{raw.txt,structured.json}
/elections/{election_id}/diffs/{diff_id}/{visual-diff.png,ocr-diff.json,report.md}
/elections/{election_id}/manifests/{batch_id}.{json,sig,ots}
```

### 7.4 Contrato de API — Observación (RF-17)

```json
{
  "id": "obs_...", "election_id": "...", "mesa_id": "...",
  "form_type": "E14_delegados", "source_type": "official", "source_url": "...",
  "downloaded_at_utc": "2026-06-20T21:30:00Z",
  "sha256": "...", "file_size_bytes": 0,
  "manifest_id": "...", "timestamp_proof": "manifests/{batch}.ots",
  "public_file_url": "https://.../raw/...pdf", "status": "preserved"
}
```

---

## 8. Seguridad

### 8.1 Sistema [DT §16.1]

- **Auth:** Supabase Auth. Roles en `users_profile`: `admin, reviewer, legal, observer` (+ `public` = sin sesión).
- **Autorización (RLS):**
  - Lectura pública: `elections`, `territories`, `sources` (oficiales), observaciones, manifiestos, diffs, y `alerts WHERE public=true`.
  - Escritura de evidencia: solo rol de servicio (workers) vía `service_role`.
  - `alerts.public=true` y transición de niveles 3→4: solo `reviewer`/`legal`.
  - `audit_log`: insert-only para todos; sin update/delete (políticas RLS que niegan ambas).
- **Rate limiting del API público:** por IP (Vercel middleware / Upstash ratelimit opcional o tabla pgmq-based).
- **Backups:** snapshots Supabase + export semanal de evidencia a ubicación secundaria (RNF-12).

### 8.2 Evidencia [DT §16.2]

- Bucket sin overwrite/delete para workers; verificación de checksums recurrente (§3.4); manifiestos firmados; backup secundario.

### 8.3 Legal y reputacional [DT §16.3]

- Validador de lenguaje neutral (P6/RNF-09) aplicado a: salidas LLM, títulos/descr. de alertas, textos del dashboard.
- Separación explícita entre "alerta técnica" y "conclusión jurídica". Toda vista pública de alerta lleva el *disclaimer* de límites de interpretación.
- Redacción de PII antes de cualquier envío a OpenRouter.

---

## 9. Diseño del LLM Analysis Engine (detalle)

- **Gateway:** OpenRouter. Modelo de visión/texto configurable por env `OPENROUTER_MODEL` (p.ej. un modelo con capacidad de visión para leer imágenes de actas; un modelo de texto para comparar JSON OCR). [DT §11.2]
- **Entrada:** esquema `diff_analysis` del DT §11.3 (sha256, ocr_json, image_pages, diff_artifacts, rubric 0–5).
- **Salida obligatoria (zod-validada):** `summary, detected_differences[], possible_explanations[], risk_level, confidence(low|medium|high), requires_human_review, recommended_next_step, do_not_conclude[]`.
- **Prompt:** versionado en `prompt_versions`; el prompt base es el del DT §11.4 (no declarar fraude, no inventar, distinguir tipos de cambio, JSON-only).
- **Guardarraíles (RF-13):** los 6 validadores. Fallo ⇒ descartar salida + enrutar a revisión humana.
- **Controles de riesgo (DT §11.6):** salida estructurada, temp baja, doble verificación OCR+visión, revisión humana obligatoria, logs in/out, hash de inputs, mínimo de datos, redacción neutral, auditoría de prompts.
- **Costo (RNF-10):** solo diffs `severity ≥ 2`; caché por `input_hash`; tope de gasto en OpenRouter.

---

## 10. Métricas de calidad y observabilidad [DT §23]

Exponer en dashboard y/o Sentry/PostHog: % actas con hash, % con timestamp, % OCR exitoso, precisión OCR estimada, falsos positivos por nivel, tiempo medio de descarga, tiempo medio de detección de cambios, tiempo medio de revisión humana, alertas descartadas vs confirmadas, cobertura por territorio.

---

## 11. Plan de implementación por fases

Cada fase tiene **entregables** y **Definition of Done (DoD)** verificable. Mapeo al roadmap del DT §17/§24.

### Fase 0 — Preparación (infra + esquema)
**Entregables:** monorepo (pnpm+turbo) con `apps/web`, `apps/worker-node`, `apps/worker-python`, `packages/{db,schemas,crypto,evidence,llm,validators}`; proyecto Supabase (DB+Storage+Auth, extensiones `pgmq`,`pg_cron`); `prisma/schema.prisma` + migración inicial (§7); buckets y políticas RLS; `scripts/seed-election.ts`; CI básico; `.env` (§13).
**DoD:** `pnpm build` verde; migración aplicada; bucket inmutable creado; seed crea una elección + catálogo de prueba; healthcheck de ambos workers responde.

### Fase 1 — Descarga controlada + preservación
**Entregables:** Source Registry (RF-01), Source Discovery mínimo (RF-02), Table Catalog (RF-03), Downloader (RF-04) con token bucket, Hashing (RF-05), Storage inmutable; cobertura básica en dashboard.
**DoD:** descarga reproducible de **≥100 actas** reales de muestra; cada una con `sha256` publicado; `fetch_errors` registra fallos; re-ejecución no duplica ni sobrescribe (P1/🔁).

### Fase 2 — Manifiestos, timestamp y diff binario
**Entregables:** Manifest Agent (RF-06), Timestamp OpenTimestamps (RF-07) con upgrade cron, redescarga + diff binario (RF-10 parcial: hash/tamaño/headers), Alert Engine niveles 0–1, dashboard de cobertura + vista de mesa básica.
**DoD:** manifiesto firmado + `.ots` verificable con `ots verify`; redescarga de la muestra detecta cambios de hash y crea alertas nivel 1; vista de mesa muestra historial + hashes + manifiesto + timestamp.

### Fase 3 — Render, OCR y diff visual/electoral
**Entregables:** Render (RF-08), OCR Paddle+Tesseract (RF-09), Visual Diff completo (RF-10/RF-11) con SSIM y diff de campos, severidades 2–3, artefactos de diff, comparaciones de negocio (§13).
**DoD:** sobre dos versiones de una misma mesa se genera `visual-diff.png` + `ocr-diff.json` + clasificación 2/3; campos OCR de baja confianza marcados a revisión; doble OCR en nivel ≥ 3.

### Fase 4 — LLM Analysis Engine + validadores
**Entregables:** LLM Engine vía OpenRouter (RF-12), 6 validadores (RF-13), `prompt_versions`, caché por `input_hash`, severidades 3–5 con `requires_human_review`.
**DoD:** un diff nivel ≥ 2 produce salida JSON válida y validada; salida que viole léxico o invente IDs se descarta y enruta a humano; gasto LLM acotado y logueado.

### Fase 5 — Panel humano, dashboard público y API
**Entregables:** Human Review Console (RF-15) con roles/RLS/audit, Dashboard público completo (RF-16), API pública (RF-17), paquete de evidencia descargable (RF-18), métricas de calidad (§10), disclaimers (P6).
**DoD:** un revisor confirma/descarta una alerta (3→4) con auditoría; solo `reviewer/legal` publican; ciudadano descarga paquete de evidencia y verifica hash localmente; las 10 condiciones del MVP (§1.3) pasan end-to-end.

### Fase 5+ — Endurecimiento (post-MVP)
Escalamiento nacional, agentes distribuidos, validación con expertos electorales, auditoría externa, API abierta documentada. [DT §24]

---

## 12. Estrategia de pruebas

| Nivel | Qué se prueba | Herramienta |
|-------|---------------|-------------|
| Unit | hashing, storageKey determinística, validadores LLM, validador de léxico, clasificador de severidad, builders de URL | Vitest (TS) / pytest (Py) |
| Integración | colas pgmq end-to-end por etapa, RLS (acceso por rol), inmutabilidad de Storage | DB de test Supabase / contenedor Postgres |
| Contrato | esquemas zod de entrada/salida LLM y de API pública | zod + tests de snapshot |
| E2E | flujo completo §20 DT sobre fixtures: descarga→hash→manifiesto→ots→render→ocr→diff→llm→alerta→revisión→evidencia | Playwright (UI) + script orquestador |
| Reproducibilidad | un tercero recalcula hash y diff desde `scripts/` y obtiene lo mismo | `scripts/hash-file.ts`, `scripts/compare-observations.py` |
| No-regresión de neutralidad | corpus de textos prohibidos/permitidos contra el validador (P6) | tabla de casos |

**Criterio de aceptación de QA (del DT §25):** las 10 capacidades del MVP exitoso deben tener al menos un test E2E que las cubra.

---

## 13. Variables de entorno [DT §19, adaptado a Supabase/OpenRouter]

```env
# Base de datos / Supabase
DATABASE_URL=                 # Postgres (Prisma)
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=    # solo workers/admin
SUPABASE_STORAGE_BUCKET=evidence

# Colas (pgmq usa la misma DATABASE_URL)
PGMQ_VISIBILITY_TIMEOUT_SECONDS=120
QUEUE_MAX_RETRIES=5

# LLM (OpenRouter)
OPENROUTER_API_KEY=
OPENROUTER_MODEL=             # modelo con visión para actas
OPENROUTER_MODEL_TEXT=        # modelo de texto para diffs OCR
LLM_TEMPERATURE=0.2
LLM_MONTHLY_BUDGET_USD=

# Timestamping
TIMESTAMP_PROVIDER=opentimestamps
OTS_BIN_PATH=ots

# Descarga ética
DOWNLOAD_USER_AGENT=VigiaE14/1.0 (+contacto)
DOWNLOAD_RATE_PER_DOMAIN=2    # req/s
DOWNLOAD_MAX_RETRIES=5

# App
PUBLIC_BASE_URL=
ADMIN_SECRET=
SENTRY_DSN=
```

---

## 14. Estructura del repositorio [DT §18, ajustada]

```text
vigia-e14/
  apps/
    web/                      # Next.js: dashboard público + panel + API
      app/  components/  lib/  api/
    worker-node/              # downloader, hashing, manifest, timestamp(OTS), llm, alert
    worker-python/            # render, ocr, visual-diff (FastAPI)
  packages/
    db/                       # Prisma schema, cliente, migraciones
    schemas/                  # zod: API, LLM in/out, evidence package
    crypto/                   # sha256/512/blake3, storageKey determinística
    evidence/                 # generación del paquete de evidencia (§9 DT)
    llm/                      # cliente OpenRouter + prompts versionados + validadores
    validators/              # validador de léxico neutral (P6), validadores LLM (RF-13)
  infra/
    migrations/  supabase/    # SQL extensiones (pgmq, pg_cron), políticas RLS
  docs/
    documento-tecnico-v-0-1.md
    SDD-vigia-e14-v1.md       # ESTE documento
    methodology.md  legal-notes.md  threat-model.md   # (pendientes, recomendados)
  scripts/
    seed-election.ts  discover-sources.ts  download-sample.ts
    hash-file.ts  create-manifest.ts  timestamp-manifest.ts
    compare-observations.py  run-ocr.py
```

---

## 15. Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|--------|---------|-----------|
| Alucinación / lectura errónea del LLM | Falsa alerta | Salida estructurada + validadores + revisión humana obligatoria (P4, RF-13). [DT §11.6] |
| Cambio de estructura del sitio fuente | Descarga rota | Discovery detecta y alerta; `sources.active=false` pendiente de revisión (RF-02). |
| Saturar la fuente oficial | Legal/reputacional ⛔ | Token bucket por dominio, backoff, respeto `Retry-After` (RNF-05/P5). |
| Pérdida de evidencia | Pérdida de confianza | Inmutabilidad + re-hash + backup secundario (RNF-01/12). |
| Sesgo político / lenguaje acusatorio | Reputacional ⛔ | Validador de neutralidad en todo lo público (P6/RNF-09). |
| Costo LLM descontrolado | Económico | Filtro por severidad + caché + tope de gasto (RNF-10). |
| Exposición de PII | Legal | Redacción antes de LLM y de publicación (RNF-08). |
| Timestamp Bitcoin tarda en confirmar | Confianza temporal | El `.ots` es inmediato; `upgrade` cron lo confirma; documentar que la prueba existe desde el sellado. |

---

## 16. Trazabilidad (requisitos → fase → agente)

| RF | Fase | Agente/Componente |
|----|------|-------------------|
| RF-01, RF-02 | 1 | Source Registry / Discovery (worker-node) |
| RF-03 | 1 | Table Catalog (worker-node / seed) |
| RF-04, RF-05 | 1 | Downloader, Hashing (worker-node) |
| RF-06, RF-07 | 2 | Manifest, Timestamp (worker-node) |
| RF-08, RF-09 | 3 | Render, OCR (worker-python) |
| RF-10, RF-11 | 2–3 | Visual Diff (worker-python) |
| RF-12, RF-13 | 4 | LLM Analysis Engine + validators |
| RF-14 | 2–4 | Alert Engine (worker-node) |
| RF-15 | 5 | Human Review Console (web) |
| RF-16, RF-17, RF-18 | 5 | Dashboard, API, Evidence package (web) |

---

## 17. Declaración final [DT §26]

Vigía E-14 es **infraestructura de confianza ciudadana**. La prioridad no es la velocidad de acusación sino la **calidad de la evidencia**. Los LLMs aceleran el análisis, pero la verdad del sistema vive en los archivos originales, los hashes, los manifiestos, las pruebas de tiempo, los diffs reproducibles y la revisión humana documentada. Cualquier decisión de diseño que entre en conflicto con esto se resuelve a favor de la evidencia y la revisión humana.

---

*Fin del SDD v1.0. Cambios deben versionarse (v1.1, v2.0…) y referenciar los RF/DEC afectados.*

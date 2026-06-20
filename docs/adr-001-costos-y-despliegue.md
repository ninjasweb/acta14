# ADR-001 — Costos, dimensionamiento y modelo de despliegue

**Estado:** Aceptado
**Fecha:** 2026-06-20
**Decide:** Ali
**Afecta:** `SDD-vigia-e14-v1.md` §3.1 (targets de despliegue), `infra/`, `.env.example`
**Relación:** este ADR **supersede los targets de despliegue** del SDD §3.1 para el MVP. La arquitectura lógica (componentes, colas, modelo de datos, agentes) del SDD **no cambia**.

---

## 1. Contexto

Antes de construir el downloader se hizo un análisis de tamaños de data y costos, con el objetivo explícito de que el proyecto tenga **costo casi-cero**. El "todo sobre Supabase" del SDD optimizaba simplicidad operativa, no costo a escala nacional.

## 2. Dimensionamiento (resumen)

Supuestos: ~113.000 mesas nacionales; E-14 escaneado ~250 KB (rango 150 KB–1 MB); OCR ~10 KB/obs; render ~400 KB/pág (**regenerable → no se preserva**).

| Escenario | Observaciones | **Raw originales** | OCR+meta | DB |
|---|---|---|---|---|
| **A — Miles (muestra/regional)** | ~30.000 | **~7,5 GB** | ~0,3 GB | <0,5 GB |
| B — Media (nacional, 1 tipo) | ~339.000 | ~85 GB | ~3,4 GB | ~1–3 GB |
| C — Full nacional (3 tipos) | ~1,36 M | ~340 GB (–1,4 TB) | ~14 GB | ~5–15 GB |

**Invariante de costo:** el único rubro que crece sin techo y es irreversible es el **raw original** (P1). Render/OCR/diffs son **caché regenerable** y NO se preservan a largo plazo.

## 3. Aristas de costo identificadas

1. **Egress es el asesino silencioso.** Archivo público ⇒ descargas masivas. R2 (egress $0) y B2 (gratis hasta 3× lo almacenado) evitan que el tráfico cueste más que el almacenamiento.
2. **OCR en la nube y LLM de visión disparan la cuenta.** ⇒ **OCR local obligatorio** (PaddleOCR/Tesseract, $0). LLM **solo** sobre diffs `severity ≥ 2`, con caché por `input_hash`.
3. **El cómputo es batch de larga duración** (descarga rate-limited a ~2 req/s/dominio ⇒ días). Encaja con cómputo local/VPS siempre-encendido, **no con serverless**.

## 4. Decisión

Para el **MVP (Escenario A — "miles")**:

| Capa | Decisión | Costo |
|---|---|---|
| **Escala objetivo** | Miles (muestra/regional, ~10k mesas, ~7,5 GB) | — |
| **Cómputo + DB** | **Local durante la jornada** (máquina de Ali). Postgres + pgmq en Docker local. | **$0** |
| **Evidencia (raw)** | **Cloudflare R2** primario (egress $0) + **backup Backblaze B2** (RNF-12). | ~$0 (free tiers a esta escala) |
| **Derivados (render)** | Caché regenerable; no se preservan. | $0 |
| **OCR** | Local (PaddleOCR/Tesseract en worker-python). | $0 |
| **LLM** | OpenRouter, solo `severity ≥ 2` + caché. | centavos a pocos $ |
| **Publicación pública** | **Snapshot estático** (dashboard + JSON) a **Cloudflare Pages** + evidencia servida desde R2. | $0 |

## 5. Consecuencia clave: modelo de publicación "snapshot estático"

Como la DB y los workers corren **locales**, no hay un servidor público siempre-encendido. Por tanto:

- El pipeline local procesa y **sube la evidencia a R2** (bucket de lectura pública o URLs firmadas).
- El sitio público se genera como **export estático de Next.js + dumps JSON** y se publica en **Cloudflare Pages** (ancho de banda ilimitado, gratis).
- La **API pública (RF-17)** en el MVP se materializa como **archivos JSON estáticos** versionados (que son, en sí, una API de solo-lectura cacheable y muy robusta). La API dinámica con SSR se reserva para cuando exista un backend siempre-encendido (VPS).
- Ventaja extra: un sitio estático es más barato, más cacheable y **más resistente** (no hay backend que tumbar en jornada — mitiga T-D1 del threat model).

Esto **no** cambia el modelo de datos ni los agentes: cambia *cómo se expone* lo público.

## 6. Durabilidad: lo único que NO se recorta por costo

La evidencia es el corazón del proyecto. Aunque el cómputo sea local/efímero:

- El **raw vive en object storage con versioning** (R2) + **backup secundario** (B2). Nunca solo en el disco local.
- Verificación de integridad: re-hash periódico contra `form_observations.sha256`.
- Manifiestos firmados + OpenTimestamps verificables **fuera** del sistema.

## 7. Ruta de escalamiento (cuándo cambiar)

| Disparador | Acción |
|---|---|
| Se pasa de "miles" a nacional (>50 GB) | Mantener R2/B2; mover cómputo+DB a **VPS Hetzner** (€5–14/mes) para corrida continua. |
| Se necesita dashboard dinámico/login en vivo | Levantar el Next.js SSR + Postgres en el VPS (o Supabase gestionado). |
| Tráfico público alto | Ya cubierto: R2 (egress $0) + Cloudflare Pages. |

El código es **portable** (claves S3-compatibles, pgmq sobre cualquier Postgres, workers en contenedor), así que escalar = cambiar *targets*, no reescribir.

## 8. Estimación de costo

- **MVP (A):** ~**$0/mes** (free tiers de R2/B2/CF Pages; cómputo local).
- Media (B): ~$10–20/mes. Full (C): ~$25–40/mes (ver análisis en la conversación / SDD).

## 9. Cambios concretos en el repo

- `infra/local/` → `docker-compose.yml` con Postgres + pgmq para desarrollo/jornada local.
- `.env.example` → modelo local + R2/B2 como primario; Supabase queda como opción comentada.
- `infra/supabase/` → se conserva como **opción de despliegue gestionado** (ruta de escalamiento §7).
- SDD §3.1 → nota que apunta a este ADR para el modelo de despliegue del MVP.

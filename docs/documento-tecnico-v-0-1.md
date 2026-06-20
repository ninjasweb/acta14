# Vigía E-14

## Documento Técnico v0.1

### Sistema ciudadano de preservación, trazabilidad y análisis técnico de formularios E-14

---

## 1. Resumen técnico

Vigía E-14 es una red de agentes técnicos diseñada para descargar, preservar, verificar, comparar y analizar formularios electorales E-14 publicados por fuentes oficiales, creando una capa independiente de trazabilidad digital.

El sistema no reemplaza a la autoridad electoral ni declara resultados. Su función es construir evidencia técnica verificable sobre la existencia, integridad, cambios y diferencias entre versiones de actas electorales.

La arquitectura combina:

- Descarga controlada desde fuentes oficiales.
- Preservación de archivos originales.
- Hashing criptográfico.
- Sellado de tiempo.
- Comparación binaria, visual y textual.
- OCR.
- Análisis asistido por LLMs.
- Revisión humana.
- Reportes reproducibles.
- Portal público de consulta.

Los LLMs no serán usados como fuente de verdad electoral. Serán usados como aceleradores de análisis, clasificación, resumen, detección de patrones y asistencia a revisores humanos.

---

## 2. Objetivos técnicos

### 2.1 Objetivo principal

Construir un sistema auditable que permita verificar si los formularios E-14 publicados oficialmente cambian con el tiempo, si existen diferencias entre versiones y si hay inconsistencias que requieran revisión humana o eventual reclamación formal.

### 2.2 Objetivos específicos

1. Identificar fuentes oficiales de descarga.
2. Descargar actas E-14 de forma ordenada y responsable.
3. Preservar cada archivo original sin alterarlo.
4. Calcular huellas criptográficas por archivo.
5. Registrar hora exacta de captura.
6. Crear manifiestos por lote.
7. Sellar temporalmente los manifiestos.
8. Comparar versiones sucesivas del mismo archivo.
9. Comparar E-14 de transmisión, delegados y claveros.
10. Aplicar OCR para extraer datos electorales.
11. Usar LLMs para acelerar revisión y clasificación.
12. Generar alertas con niveles de severidad.
13. Producir reportes verificables y reproducibles.
14. Permitir auditoría pública de metodología, código y evidencia.

---

## 3. Principios técnicos

### 3.1 Inmutabilidad

Ningún archivo descargado debe sobrescribirse. Cada descarga será una observación independiente.

### 3.2 Reproducibilidad

Todo hallazgo debe poder verificarse repitiendo el proceso:

1. Descargar archivo.
2. Calcular hash.
3. Comparar con manifiesto.
4. Revisar diferencias.
5. Consultar evidencia asociada.

### 3.3 Separación entre dato, análisis y opinión

El sistema distinguirá entre:

- Dato crudo.
- Dato procesado.
- Resultado OCR.
- Análisis automático.
- Análisis LLM.
- Revisión humana.
- Conclusión publicada.

### 3.4 Human-in-the-loop

Ninguna alerta crítica será publicada automáticamente sin revisión humana.

### 3.5 Seguridad y legalidad

El sistema solo usará fuentes públicas, accesos autorizados o archivos aportados voluntariamente. No se permite intrusión, evasión de controles, saturación de servidores ni manipulación de fuentes oficiales.

---

## 4. Tipos de formularios a monitorear

El sistema debe contemplar, según disponibilidad oficial:

1. E-14 de transmisión.
2. E-14 de delegados.
3. E-14 de claveros.
4. E-14C u otras variantes aplicables.
5. Copias ciudadanas aportadas por testigos acreditados.
6. Capturas fotográficas de mesa, cuando existan y sean verificables.

Cada tipo debe almacenarse como una entidad separada, aunque esté asociado a la misma mesa.

---

## 5. Modelo general de arquitectura

### 5.1 Componentes principales

1. **Source Registry**
   Registro de fuentes oficiales, endpoints, patrones de URL y catálogos territoriales.

2. **Crawler / Downloader**
   Agente encargado de consultar, descargar y registrar archivos.

3. **Evidence Store**
   Almacenamiento de archivos originales y derivados.

4. **Metadata Database**
   Base de datos relacional para mesas, archivos, versiones, hashes, manifiestos y alertas.

5. **Hashing Engine**
   Motor de cálculo de hashes criptográficos.

6. **Timestamp Engine**
   Motor de sellado temporal y generación de pruebas de existencia.

7. **OCR Engine**
   Motor para extracción de texto, números y campos electorales.

8. **Visual Diff Engine**
   Motor de comparación visual entre imágenes o PDFs renderizados.

9. **LLM Analysis Engine**
   Motor de análisis asistido por modelos de lenguaje y visión.

10. **Alert Engine**
    Clasificador de diferencias y generador de alertas.

11. **Human Review Console**
    Panel para revisión ciudadana/técnica.

12. **Public Evidence API**
    API para consultar evidencia verificable.

13. **Public Dashboard**
    Portal público de cobertura, actas preservadas, alertas y reportes.

---

## 6. Stack recomendado

### 6.1 MVP

- Frontend: Next.js
- Backend: Next.js API routes o Node.js
- Workers: Python o Node.js
- Base de datos: PostgreSQL
- ORM: Prisma o Drizzle
- Storage: Cloudflare R2, S3 compatible o Backblaze B2
- Queue: BullMQ + Redis, Cloudflare Queues o Temporal
- OCR: Tesseract, PaddleOCR o Google Document AI
- PDF processing: pdfium, poppler, pypdf, pdf2image
- Image diff: OpenCV, Pillow, scikit-image
- Hashing: Node crypto / Python hashlib
- Timestamping: OpenTimestamps, RFC 3161, Sigstore/Rekor
- LLMs: OpenAI, Gemini, Claude o modelo local según costos y privacidad
- Observabilidad: Sentry, PostHog, Grafana o OpenTelemetry

### 6.2 Stack recomendado para Ali

Por experiencia previa y velocidad de construcción:

- Next.js + TypeScript
- PostgreSQL en Supabase, Neon o Vercel Postgres
- Prisma
- Cloudflare R2 para archivos
- Cloudflare Workers para tareas livianas
- Python workers para OCR/comparación visual
- Redis/Upstash para colas
- OpenAI/Gemini para visión y análisis LLM
- Dashboard público en Next.js
- Panel privado con roles

---

## 7. Modelo de datos inicial

### 7.1 Tabla `elections`

```sql
CREATE TABLE elections (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'CO',
  election_type TEXT NOT NULL,
  election_date DATE NOT NULL,
  round TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT now()
);
```

### 7.2 Tabla `territories`

```sql
CREATE TABLE territories (
  id TEXT PRIMARY KEY,
  election_id TEXT REFERENCES elections(id),
  department_code TEXT,
  department_name TEXT,
  municipality_code TEXT,
  municipality_name TEXT,
  zone_code TEXT,
  post_code TEXT,
  post_name TEXT,
  table_number TEXT,
  created_at TIMESTAMP DEFAULT now()
);
```

### 7.3 Tabla `sources`

```sql
CREATE TABLE sources (
  id TEXT PRIMARY KEY,
  election_id TEXT REFERENCES elections(id),
  source_type TEXT NOT NULL,
  name TEXT NOT NULL,
  base_url TEXT NOT NULL,
  description TEXT,
  is_official BOOLEAN DEFAULT false,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT now()
);
```

### 7.4 Tabla `form_observations`

Cada descarga de un archivo se guarda como una observación única.

```sql
CREATE TABLE form_observations (
  id TEXT PRIMARY KEY,
  election_id TEXT REFERENCES elections(id),
  territory_id TEXT REFERENCES territories(id),
  source_id TEXT REFERENCES sources(id),
  form_type TEXT NOT NULL,
  source_url TEXT NOT NULL,
  downloaded_at_utc TIMESTAMP NOT NULL,
  downloaded_at_local TIMESTAMP NOT NULL,
  http_status INTEGER,
  content_type TEXT,
  content_length BIGINT,
  original_filename TEXT,
  storage_bucket TEXT NOT NULL,
  storage_key TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  sha512 TEXT,
  blake3 TEXT,
  file_size_bytes BIGINT,
  agent_version TEXT,
  previous_observation_id TEXT,
  created_at TIMESTAMP DEFAULT now()
);
```

### 7.5 Tabla `manifests`

```sql
CREATE TABLE manifests (
  id TEXT PRIMARY KEY,
  election_id TEXT REFERENCES elections(id),
  batch_id TEXT NOT NULL,
  manifest_type TEXT NOT NULL,
  storage_key TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  signed_by TEXT,
  signature TEXT,
  timestamp_method TEXT,
  timestamp_proof_key TEXT,
  created_at TIMESTAMP DEFAULT now()
);
```

### 7.6 Tabla `diffs`

```sql
CREATE TABLE diffs (
  id TEXT PRIMARY KEY,
  election_id TEXT REFERENCES elections(id),
  observation_a_id TEXT REFERENCES form_observations(id),
  observation_b_id TEXT REFERENCES form_observations(id),
  diff_type TEXT NOT NULL,
  binary_changed BOOLEAN,
  visual_changed BOOLEAN,
  ocr_changed BOOLEAN,
  electoral_content_changed BOOLEAN,
  severity INTEGER DEFAULT 0,
  summary TEXT,
  diff_artifact_key TEXT,
  created_at TIMESTAMP DEFAULT now()
);
```

### 7.7 Tabla `ocr_results`

```sql
CREATE TABLE ocr_results (
  id TEXT PRIMARY KEY,
  observation_id TEXT REFERENCES form_observations(id),
  engine TEXT NOT NULL,
  engine_version TEXT,
  raw_text TEXT,
  structured_json JSONB,
  confidence NUMERIC,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT now()
);
```

### 7.8 Tabla `llm_analyses`

```sql
CREATE TABLE llm_analyses (
  id TEXT PRIMARY KEY,
  observation_id TEXT REFERENCES form_observations(id),
  diff_id TEXT REFERENCES diffs(id),
  model_provider TEXT NOT NULL,
  model_name TEXT NOT NULL,
  prompt_version TEXT NOT NULL,
  input_hash TEXT NOT NULL,
  output_json JSONB,
  confidence_label TEXT,
  risk_label TEXT,
  requires_human_review BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT now()
);
```

### 7.9 Tabla `alerts`

```sql
CREATE TABLE alerts (
  id TEXT PRIMARY KEY,
  election_id TEXT REFERENCES elections(id),
  territory_id TEXT REFERENCES territories(id),
  diff_id TEXT REFERENCES diffs(id),
  alert_level INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  evidence_summary TEXT,
  status TEXT DEFAULT 'pending_review',
  reviewed_by TEXT,
  reviewed_at TIMESTAMP,
  public BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT now()
);
```

---

## 8. Estructura de almacenamiento

Los archivos deben guardarse con una ruta determinística:

```text
/elections/{election_id}/
  /raw/
    /{department}/{municipality}/{zone}/{post}/{table}/
      /{form_type}/
        {timestamp}_{sha256}.pdf

  /rendered/
    /{observation_id}/
      page-1.png
      page-2.png

  /ocr/
    /{observation_id}/
      raw.txt
      structured.json

  /diffs/
    /{diff_id}/
      visual-diff.png
      ocr-diff.json
      report.md

  /manifests/
    /{batch_id}.json
    /{batch_id}.sig
    /{batch_id}.ots
```

---

## 9. Paquete de evidencia por archivo

Cada archivo debe tener un paquete JSON asociado:

```json
{
  "schema_version": "0.1",
  "election_id": "presidencial_2026_segunda_vuelta",
  "observation_id": "obs_01",
  "source": {
    "type": "official",
    "name": "Registraduria",
    "url": "",
    "retrieved_at_utc": "2026-06-20T21:30:00Z",
    "retrieved_at_local": "2026-06-20T16:30:00-05:00"
  },
  "territory": {
    "department": "",
    "municipality": "",
    "zone": "",
    "post": "",
    "table": ""
  },
  "form": {
    "type": "E14_delegados",
    "original_filename": "",
    "content_type": "application/pdf",
    "size_bytes": 0
  },
  "hashes": {
    "sha256": "",
    "sha512": "",
    "blake3": ""
  },
  "http": {
    "status": 200,
    "etag": "",
    "last_modified": "",
    "content_length": ""
  },
  "storage": {
    "bucket": "",
    "key": ""
  },
  "provenance": {
    "agent": "downloader",
    "agent_version": "0.1.0",
    "run_id": ""
  }
}
```

---

## 10. Pipeline de agentes

### 10.1 Agente 1: Source Discovery Agent

Responsable de descubrir y mantener actualizadas las fuentes oficiales.

Tareas:

- Identificar páginas oficiales.
- Detectar patrones de URL.
- Mapear departamentos, municipios, zonas, puestos y mesas.
- Crear catálogo inicial.
- Detectar cambios en estructura del sitio.
- Reportar errores de acceso.

Salida:

```json
{
  "source_id": "",
  "base_url": "",
  "detected_routes": [],
  "parameters": [],
  "status": "active",
  "last_checked_at": ""
}
```

---

### 10.2 Agente 2: Table Catalog Agent

Responsable de construir el catálogo de mesas.

Tareas:

- Descargar o inferir estructura territorial.
- Guardar entidades territoriales.
- Validar duplicados.
- Asignar identificador único por mesa.

Identificador sugerido:

```text
{election_id}:{department_code}:{municipality_code}:{zone}:{post}:{table}
```

---

### 10.3 Agente 3: Downloader Agent

Responsable de descargar actas.

Reglas:

- Respetar límites de frecuencia.
- Reintentar con backoff exponencial.
- No saturar fuentes oficiales.
- Guardar respuesta original.
- No modificar archivos.
- Registrar errores.

Pseudocódigo:

```pseudo
for table in pending_tables:
  for form_type in enabled_form_types:
    url = build_url(table, form_type)
    response = fetch(url)

    if response.status == 200:
      bytes = response.body
      sha256 = hash(bytes)
      storage_key = save_raw(bytes, sha256)
      create_observation(metadata)
    else:
      log_fetch_error(table, form_type, response.status)
```

---

### 10.4 Agente 4: Hashing Agent

Responsable de calcular huellas criptográficas.

Algoritmos mínimos:

- SHA-256 obligatorio.
- SHA-512 recomendado.
- BLAKE3 opcional.

Reglas:

- El hash se calcula sobre los bytes exactos del archivo descargado.
- No se debe calcular sobre texto OCR ni sobre versiones renderizadas.
- El hash del archivo original es la referencia principal.

Salida:

```json
{
  "observation_id": "",
  "sha256": "",
  "sha512": "",
  "blake3": "",
  "file_size_bytes": 0
}
```

---

### 10.5 Agente 5: Manifest Agent

Agrupa observaciones en manifiestos firmables.

Manifiesto mínimo:

```json
{
  "schema_version": "0.1",
  "manifest_id": "",
  "election_id": "",
  "created_at_utc": "",
  "items": [
    {
      "observation_id": "",
      "source_url": "",
      "storage_key": "",
      "sha256": "",
      "downloaded_at_utc": ""
    }
  ]
}
```

Recomendación:

- Un manifiesto por lote de descarga.
- Un manifiesto por hora durante eventos críticos.
- Un manifiesto por departamento/municipio si el volumen es alto.
- Firma del manifiesto.
- Hash del manifiesto.
- Timestamp externo del hash del manifiesto.

---

### 10.6 Agente 6: Timestamp Agent

Responsable de generar prueba temporal de existencia.

Métodos sugeridos:

1. OpenTimestamps.
2. RFC 3161 TSA.
3. Sigstore/Rekor.
4. Commit firmado en Git.
5. Publicación pública del hash del manifiesto.

Estrategia recomendada:

- Timestamp del manifiesto completo, no necesariamente de cada archivo individual.
- Timestamp adicional para alertas críticas.
- Guardar prueba junto al manifiesto.

---

### 10.7 Agente 7: Render Agent

Convierte PDFs o imágenes en versiones normalizadas para comparación visual.

Tareas:

- Renderizar PDF a PNG por página.
- Normalizar resolución.
- Corregir rotación.
- Crear miniaturas.
- Guardar versión derivada.

Importante:

La versión renderizada nunca reemplaza al archivo original.

---

### 10.8 Agente 8: OCR Agent

Extrae texto y números.

Motores posibles:

- Tesseract.
- PaddleOCR.
- EasyOCR.
- Google Document AI.
- Azure Document Intelligence.
- AWS Textract.

Salida mínima:

```json
{
  "observation_id": "",
  "engine": "paddleocr",
  "raw_text": "",
  "fields": {
    "table": "",
    "total_votes": "",
    "blank_votes": "",
    "null_votes": "",
    "candidate_votes": []
  },
  "confidence": 0.82
}
```

Reglas:

- El OCR es auxiliar, no definitivo.
- Campos con baja confianza deben pasar a revisión humana.
- En alertas críticas se recomienda doble OCR con motores distintos.

---

### 10.9 Agente 9: Visual Diff Agent

Compara dos observaciones.

Tipos de comparación:

1. Hash exacto.
2. Tamaño de archivo.
3. Metadatos.
4. Imagen renderizada.
5. Diferencia visual por píxel.
6. Diferencia estructural.
7. Diferencia OCR.
8. Diferencia de campos electorales.

Salida:

```json
{
  "diff_id": "",
  "observation_a": "",
  "observation_b": "",
  "binary_changed": true,
  "visual_changed": true,
  "ocr_changed": true,
  "electoral_content_changed": false,
  "severity": 2,
  "summary": "Cambió el archivo y se detectan diferencias visuales, pero no hay cambio confirmado en valores electorales."
}
```

---

## 11. Uso de LLMs

### 11.1 Rol de los LLMs

Los LLMs serán usados como asistentes de análisis, no como autoridad final.

Pueden ayudar a:

- Leer actas complejas.
- Resumir diferencias.
- Clasificar alertas.
- Detectar posibles inconsistencias.
- Explicar hallazgos en lenguaje ciudadano.
- Ayudar a revisores humanos.
- Generar reportes técnicos.
- Comparar OCR contra imagen.
- Priorizar casos.
- Detectar patrones agregados.
- Crear preguntas para segunda revisión.

No deben usarse para:

- Declarar fraude.
- Inventar datos.
- Corregir votos sin evidencia.
- Reemplazar revisión humana.
- Publicar alertas automáticamente.
- Tomar decisiones jurídicas.
- Procesar datos personales sin control.

---

### 11.2 Tipos de LLMs útiles

#### LLM de texto

Para analizar OCR, metadatos y reportes.

Ejemplo:

- “Compara estos dos JSON OCR y detecta diferencias relevantes.”
- “Resume esta alerta en lenguaje ciudadano.”
- “Clasifica la severidad según la rúbrica.”

#### LLM con visión

Para revisar imágenes de actas.

Ejemplo:

- “Observa estas dos imágenes del mismo E-14. Identifica diferencias visibles en números, tachones, firmas o totales.”
- “Extrae los valores visibles de esta zona.”
- “Señala si hay campos ilegibles.”

#### LLM de embedding

Para agrupar casos similares.

Ejemplo:

- Mesas con patrones parecidos.
- Alertas con lenguaje similar.
- Errores OCR recurrentes.
- Formularios con estructura anómala.

#### Modelo local

Para procesamiento sensible o reducción de costos.

Ejemplo:

- Llama 3.x Vision.
- Qwen VL.
- Phi.
- Mistral.
- Modelos OCR-layout especializados.

---

### 11.3 Diseño del LLM Analysis Engine

Entradas posibles:

```json
{
  "task": "diff_analysis",
  "observation_a": {
    "sha256": "",
    "ocr_json": {},
    "image_pages": []
  },
  "observation_b": {
    "sha256": "",
    "ocr_json": {},
    "image_pages": []
  },
  "diff_artifacts": {
    "visual_diff": "",
    "ocr_diff": {}
  },
  "rubric": {
    "levels": [0, 1, 2, 3, 4, 5]
  }
}
```

Salida obligatoria en JSON:

```json
{
  "summary": "",
  "detected_differences": [],
  "possible_explanations": [],
  "risk_level": 0,
  "confidence": "low | medium | high",
  "requires_human_review": true,
  "recommended_next_step": "",
  "do_not_conclude": []
}
```

---

### 11.4 Prompts controlados

Los prompts deben versionarse.

Ejemplo de prompt para análisis de diferencias:

```text
Eres un asistente técnico de auditoría documental electoral.
Tu función es ayudar a clasificar diferencias entre dos observaciones del mismo formulario.

No declares fraude.
No inventes datos.
No asumas intención.
Distingue entre cambio binario, cambio visual, cambio OCR y cambio electoral confirmado.
Si la evidencia no es suficiente, responde "requiere revisión humana".

Devuelve únicamente JSON válido con:
- summary
- detected_differences
- possible_explanations
- risk_level
- confidence
- requires_human_review
- recommended_next_step
- do_not_conclude
```

---

### 11.5 Verificación de salida LLM

Toda salida LLM debe pasar por validadores:

1. Validación JSON.
2. Validación contra esquema.
3. Validación de que no use lenguaje acusatorio.
4. Validación de que cite IDs de evidencia existentes.
5. Validación de que no invente mesas, votos o URLs.
6. Validación de que marque revisión humana en niveles sensibles.

---

### 11.6 Riesgos de LLMs

Riesgos principales:

- Alucinación.
- Lectura incorrecta de números.
- Sobreconfianza.
- Sesgo político.
- Interpretación jurídica indebida.
- Exposición de datos personales.
- Costos altos.
- Dependencia de proveedor externo.

Mitigaciones:

- Salidas estructuradas.
- Prompts versionados.
- Temperatura baja.
- Doble verificación OCR + visión.
- Revisión humana obligatoria.
- Logs de entrada/salida.
- Hash de inputs.
- No enviar datos innecesarios.
- Redacción neutral.
- Auditoría de prompts.

---

## 12. Niveles de severidad

### Nivel 0: Sin anomalía

No hay cambios o las diferencias son esperadas.

### Nivel 1: Cambio binario

El hash cambió, pero no hay diferencia visual clara.

Ejemplos:

- Cambio de metadatos.
- Recompresión.
- Regeneración de PDF.

### Nivel 2: Cambio visual no electoral

Hay diferencia visual, pero no afecta valores electorales.

Ejemplos:

- Rotación.
- Resolución.
- Contraste.
- Recorte.
- Sello adicional.
- Firma visible distinta pero sin cambio de votos.

### Nivel 3: Cambio electoral posible

El OCR o la visión detectan diferencia en valores electorales, pero requiere revisión humana.

### Nivel 4: Cambio electoral confirmado por revisión humana

Una persona confirma que hay diferencia en campos electorales entre dos observaciones o versiones.

### Nivel 5: Caso crítico

La diferencia puede afectar resultado de mesa, patrón agregado o amerita remisión formal.

---

## 13. Reglas de comparación

### 13.1 Mismo archivo, distinta descarga

Comparar:

- URL.
- Hora de descarga.
- SHA-256.
- Tamaño.
- Cabeceras HTTP.
- Render visual.
- OCR.
- Campos estructurados.

### 13.2 Misma mesa, distinto tipo de E-14

Comparar:

- E-14 transmisión vs delegados.
- E-14 delegados vs claveros.
- E-14 oficial vs copia ciudadana.
- Totales.
- Votos por candidato.
- Votos blancos.
- Votos nulos.
- Votos no marcados.
- Total sufragantes.

### 13.3 Misma mesa, distinta fuente

Clasificar fuente:

- Oficial.
- Testigo electoral.
- Observador.
- Medio.
- Ciudadana no verificada.

Las fuentes no oficiales no deben mezclarse con oficiales sin etiqueta clara.

---

## 14. Dashboard público

### 14.1 Métricas públicas

- Actas detectadas.
- Actas descargadas.
- Actas con hash.
- Actas con timestamp.
- Cobertura por departamento.
- Cobertura por municipio.
- Mesas con múltiples versiones.
- Alertas por nivel.
- Alertas revisadas.
- Alertas descartadas.
- Tiempo promedio de preservación.

### 14.2 Vista de mesa

Cada mesa debe tener una página:

```text
/e/{election_id}/mesa/{mesa_id}
```

Debe mostrar:

- Ubicación electoral.
- Tipos de E-14 disponibles.
- Historial de descargas.
- Hashes.
- Manifiestos.
- Timestamps.
- Diferencias detectadas.
- Estado de revisión.
- Descarga de paquete de evidencia.

### 14.3 Vista de alerta

Cada alerta debe tener:

- Título neutral.
- Nivel.
- Estado.
- Archivos comparados.
- Evidencia técnica.
- Resumen humano.
- Salida LLM, si existe.
- Revisión humana.
- Recomendación de siguiente paso.
- Advertencia sobre límites de interpretación.

---

## 15. API pública

### 15.1 Endpoints iniciales

```text
GET /api/elections
GET /api/elections/{id}/coverage
GET /api/elections/{id}/territories
GET /api/mesa/{mesa_id}
GET /api/observations/{id}
GET /api/observations/{id}/evidence
GET /api/diffs/{id}
GET /api/alerts
GET /api/alerts/{id}
GET /api/manifests/{id}
```

### 15.2 Respuesta de observación

```json
{
  "id": "",
  "election_id": "",
  "mesa_id": "",
  "form_type": "",
  "source_type": "official",
  "source_url": "",
  "downloaded_at_utc": "",
  "sha256": "",
  "file_size_bytes": 0,
  "manifest_id": "",
  "timestamp_proof": "",
  "public_file_url": "",
  "status": "preserved"
}
```

---

## 16. Seguridad

### 16.1 Seguridad del sistema

- Autenticación para panel privado.
- Roles: admin, reviewer, legal, observer, public.
- Logs de acciones.
- Backups.
- Versionado de código.
- Revisión de dependencias.
- Rate limiting.
- Protección contra abuso del API.

### 16.2 Seguridad de evidencia

- Archivos originales en storage con versioning.
- Prohibido sobrescribir.
- Checksums recurrentes.
- Backups en ubicación secundaria.
- Manifiestos firmados.
- Logs inmutables de cambios internos.

### 16.3 Seguridad legal y reputacional

- Lenguaje neutral.
- No publicar datos sensibles innecesarios.
- No publicar acusaciones.
- Separar alertas técnicas de conclusiones jurídicas.
- Mantener trazabilidad de revisiones.

---

## 17. Flujo MVP

### 17.1 Fase 0: Preparación

- Crear repositorio.
- Definir nombre.
- Crear base de datos.
- Configurar storage.
- Crear esquema inicial.
- Registrar fuentes oficiales.
- Crear catálogo de prueba.

### 17.2 Fase 1: Descarga controlada

- Descargar una muestra de 100 actas.
- Calcular hashes.
- Guardar evidencia.
- Crear manifiesto.
- Sellar manifiesto.
- Mostrar cobertura básica.

### 17.3 Fase 2: Redescarga y comparación

- Redescargar las mismas actas.
- Detectar cambios.
- Generar diffs.
- Clasificar alertas.

### 17.4 Fase 3: OCR y extracción

- Renderizar actas.
- Aplicar OCR.
- Extraer campos.
- Guardar JSON estructurado.
- Comparar valores.

### 17.5 Fase 4: LLM asistente

- Enviar casos de diferencia al LLM.
- Generar resumen.
- Clasificar riesgo.
- Pedir revisión humana.
- Guardar salida estructurada.

### 17.6 Fase 5: Panel humano

- Revisar alertas.
- Confirmar/descartar.
- Publicar reportes.
- Exportar evidencia.

---

## 18. Repositorio sugerido

```text
vigia-e14/
  apps/
    web/
      app/
      components/
      lib/
      api/
    worker-node/
    worker-python/

  packages/
    db/
    schemas/
    crypto/
    evidence/
    llm/
    validators/

  infra/
    docker-compose.yml
    migrations/
    cloudflare/
    terraform/

  docs/
    founding-document.md
    technical-document.md
    methodology.md
    legal-notes.md
    threat-model.md

  scripts/
    seed-election.ts
    discover-sources.ts
    download-sample.ts
    hash-file.ts
    create-manifest.ts
    timestamp-manifest.ts
    compare-observations.py
    run-ocr.py
```

---

## 19. Variables de entorno

```env
DATABASE_URL=
REDIS_URL=
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET=
OPENAI_API_KEY=
GEMINI_API_KEY=
TIMESTAMP_PROVIDER=
REKOR_SERVER=
OTS_BIN_PATH=
PUBLIC_BASE_URL=
ADMIN_SECRET=
```

---

## 20. Ejemplo de flujo técnico completo

1. El sistema descubre una URL oficial de E-14.
2. El downloader descarga el archivo.
3. Se guarda el archivo original.
4. Se calcula SHA-256.
5. Se registra observación en base de datos.
6. Se agrega la observación a un manifiesto.
7. El manifiesto se firma.
8. El manifiesto se sella temporalmente.
9. El archivo se renderiza a imagen.
10. Se ejecuta OCR.
11. Se extraen campos electorales.
12. Se compara contra descarga previa.
13. Se genera diff.
14. El LLM resume el diff.
15. El sistema clasifica nivel de alerta.
16. Un humano revisa.
17. Se publica o descarta.
18. Se genera paquete de evidencia.

---

## 21. Ejemplo de reporte técnico

```markdown
# Alerta técnica: diferencia visual en E-14

## Estado

Requiere revisión humana.

## Mesa

Departamento: X  
Municipio: Y  
Puesto: Z  
Mesa: 0001

## Archivos comparados

- Observación A: obs_abc
- Observación B: obs_def

## Evidencia

- SHA-256 A: ...
- SHA-256 B: ...
- Descarga A: 2026-06-20T21:30:00Z
- Descarga B: 2026-06-20T23:30:00Z

## Resultado técnico

El hash del archivo cambió. La comparación visual detecta diferencias en la zona inferior del formulario. El OCR no confirma cambio de valores electorales.

## Clasificación

Nivel 2: cambio visual no electoral confirmado automáticamente.

## Recomendación

Enviar a revisión humana. No publicar como irregularidad electoral hasta confirmar si el cambio afecta contenido electoral.
```

---

## 22. Política de publicación

No publicar:

- “Fraude”.
- “Robo”.
- “Carrusel”.
- “Manipulación comprobada”.
- “Alteración dolosa”.

Publicar:

- “Cambio de hash detectado”.
- “Diferencia visual detectada”.
- “Diferencia OCR detectada”.
- “Requiere revisión humana”.
- “Diferencia electoral confirmada por revisión humana”.
- “Caso remitido para análisis jurídico/electoral”.

---

## 23. Métricas de calidad

- Porcentaje de actas con hash.
- Porcentaje de actas con timestamp.
- Porcentaje de actas con OCR exitoso.
- Precisión OCR estimada.
- Falsos positivos por nivel.
- Tiempo medio de descarga.
- Tiempo medio de detección de cambios.
- Tiempo medio de revisión humana.
- Número de alertas descartadas.
- Número de alertas confirmadas.
- Cobertura por territorio.

---

## 24. Roadmap

### Semana 1

- Documento técnico.
- Repositorio.
- Modelo de datos.
- Fuente oficial inicial.
- Descarga de muestra.
- Hashing.
- Storage.

### Semana 2

- Manifiestos.
- Timestamping.
- Redescarga.
- Diff binario.
- Dashboard básico.

### Semana 3

- Render PDF.
- OCR.
- Extracción estructurada.
- Diff visual.
- Alertas.

### Semana 4

- LLM Analysis Engine.
- Panel de revisión.
- Reportes públicos.
- Exportación de evidencia.

### Semana 5+

- Escalamiento nacional.
- Agentes distribuidos.
- Validación con expertos electorales.
- Auditoría externa.
- Documentación pública.
- API abierta.

---

## 25. Definición de MVP exitoso

El MVP será exitoso si logra:

1. Descargar una muestra verificable de actas.
2. Preservar los archivos originales.
3. Calcular y publicar hashes.
4. Crear manifiestos sellados.
5. Detectar cambios entre descargas.
6. Comparar al menos dos versiones de una misma mesa.
7. Usar OCR para extraer campos básicos.
8. Usar LLM para resumir diferencias.
9. Exigir revisión humana antes de publicar alertas sensibles.
10. Generar un reporte reproducible.

---

## 26. Declaración técnica final

Vigía E-14 debe ser diseñado como infraestructura de confianza ciudadana.

La prioridad no es la velocidad de acusación, sino la calidad de la evidencia.

La tecnología debe ayudar a que cualquier persona pueda comprobar qué archivo existía, cuándo fue preservado, si cambió, cómo cambió y qué evidencia respalda cada alerta.

Los LLMs aceleran el análisis, pero la verdad del sistema vive en los archivos originales, los hashes, los manifiestos, las pruebas de tiempo, los diffs reproducibles y la revisión humana documentada.

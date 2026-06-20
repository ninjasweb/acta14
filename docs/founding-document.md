# Red de Auditoría Ciudadana de Actas Electorales E-14

## Documento Fundacional

**Versión:** 1.0 (reconciliado con el SDD)
**Fecha:** 2026-06-20
**Documentos relacionados:** `SDD-vigia-e14-v1.md`, `documento-tecnico-v-0-1.md`, `methodology.md`, `legal-notes.md`, `threat-model.md`

> Este es el documento **fundacional** (el "por qué" y los principios). Los detalles operativos canónicos (modelo de datos, agentes, severidad, API) viven en el **SDD** y la **metodología**. Cuando un detalle técnico de este documento difiera de aquellos, prevalece el SDD.

---

### 1. Nombre

Nombre del proyecto: **Vigía E-14** (también referido como *E14 Watch* / *Red Ciudadana de Trazabilidad Electoral*).

---

### 2. Propósito

Vigía E-14 es una iniciativa ciudadana, técnica, abierta y no partidista para preservar, verificar y auditar públicamente los formularios electorales E-14 publicados por la autoridad electoral colombiana.

Su objetivo no es declarar ganadores, reemplazar a la Registraduría, sustituir el escrutinio oficial ni emitir acusaciones sin evidencia. Su objetivo es construir una capa independiente de trazabilidad digital que permita responder, con datos verificables, preguntas como:

- ¿Qué actas fueron publicadas?
- ¿Cuándo fueron detectadas por primera vez?
- ¿Qué versión exacta fue descargada?
- ¿El archivo cambió después de su primera publicación?
- ¿Existen diferencias entre E-14 de transmisión, delegados y claveros?
- ¿Qué mesas presentan inconsistencias visibles o diferencias relevantes?
- ¿Qué evidencia técnica puede entregarse a testigos, abogados, campañas, medios, observadores o ciudadanía?

---

### 3. Principios

#### 3.1 Neutralidad política

La red no trabaja para favorecer ni perjudicar a ningún candidato, partido, movimiento, campaña o posición electoral. La unidad básica de análisis no es una candidatura sino un documento electoral verificable.

#### 3.2 Evidencia antes que opinión

Toda alerta debe estar respaldada por evidencia mínima:

- URL o fuente de descarga.
- Fecha y hora de captura.
- Hash criptográfico del archivo.
- Copia preservada del archivo.
- Metadatos técnicos.
- Comparación reproducible.
- Registro de quién, cuándo y cómo detectó el cambio.

No se publicarán afirmaciones de fraude sin evidencia documental y técnica.

#### 3.3 Reproducibilidad

Cualquier persona debe poder verificar los hallazgos siguiendo el mismo procedimiento:

1. Descargar el archivo desde la fuente oficial.
2. Calcular su hash.
3. Compararlo con el registro histórico.
4. Revisar diferencias entre versiones.
5. Reproducir la alerta.

#### 3.4 Transparencia

El código, los esquemas de datos, los métodos de verificación y los criterios de alerta deben ser públicos siempre que esto no comprometa la seguridad operativa ni la privacidad de personas.

#### 3.5 Integridad criptográfica

Cada archivo descargado debe recibir una huella criptográfica única, preferiblemente SHA-256 o superior. Cada lote de archivos debe agruparse en manifiestos firmados y, cuando sea posible, sellados temporalmente mediante servicios externos o logs de transparencia.

#### 3.6 No alteración de fuentes

La red no interviene, manipula ni modifica sistemas oficiales. Solo consulta, descarga, preserva, compara y documenta información públicamente disponible o entregada voluntariamente por testigos acreditados.

#### 3.7 Protección de datos personales

La red debe minimizar el tratamiento de datos personales. Si se procesan formularios que contengan nombres, cédulas, firmas o información sensible, se aplicarán reglas de minimización, acceso restringido, anonimización cuando corresponda y publicación responsable.

#### 3.8 Legalidad

La red opera dentro de la ley colombiana. No promueve intrusión informática, evasión de controles, ataques a infraestructura, scraping abusivo, desinformación, acoso, suplantación ni interferencia con el proceso electoral.

---

### 4. Alcance inicial

La primera versión de Vigía E-14 se enfocará en:

1. Identificar las fuentes oficiales de consulta y descarga de formularios E-14.
2. Descargar actas por mesa, puesto, zona, municipio, departamento y tipo de formulario.
3. Preservar copias originales sin modificación.
4. Calcular hashes criptográficos por archivo.
5. Registrar hora local y UTC de captura.
6. Registrar cabeceras HTTP, tamaño, tipo MIME y URL de origen.
7. Crear manifiestos firmados por lote.
8. Detectar cambios entre descargas sucesivas del mismo archivo.
9. Comparar versiones de un mismo documento: transmisión, delegados y claveros.
10. Producir reportes verificables para revisión humana.

---

### 5. Fuentes primarias

Las fuentes primarias serán:

- Sitios oficiales de la Registraduría Nacional del Estado Civil.
- Plataformas oficiales de resultados electorales.
- Repositorios oficiales de actas E-14.
- Documentos descargados directamente desde enlaces públicos oficiales.
- Fotografías o copias aportadas por testigos electorales acreditados, siempre marcadas como “fuente ciudadana” y separadas de las fuentes oficiales.
- Información de observadores electorales reconocidos, cuando sea pública y verificable.

La red distinguirá siempre entre:

- Fuente oficial.
- Fuente ciudadana.
- Fuente de observación independiente.
- Fuente periodística.
- Fuente no verificada.

---

### 6. Qué no hace la red

Vigía E-14 no:

- Declara resultados electorales oficiales.
- Sustituye a la Registraduría, al CNE ni a las comisiones escrutadoras.
- Promueve campañas políticas.
- Publica acusaciones sin evidencia.
- Modifica documentos electorales.
- Interfiere con infraestructura electoral.
- Extrae información mediante accesos no autorizados.
- Coordina acciones de presión contra jurados, funcionarios, testigos o ciudadanos.
- Publica datos personales innecesarios.

---

### 7. Modelo de agentes

La red se organizará como un sistema de agentes especializados.

> El diseño operativo detallado de cada agente (colas, idempotencia, payloads) está en el **SDD §6**.

#### 7.1 Agente de descubrimiento de fuentes

Identifica páginas, endpoints, rutas de descarga, parámetros, catálogos de departamentos, municipios, zonas, puestos y mesas.

Salida esperada:

- Lista de fuentes oficiales.
- Mapa de navegación.
- Posibles endpoints.
- Frecuencia recomendada de consulta.
- Riesgos legales o técnicos de automatización.

#### 7.2 Agente de descarga y preservación

Descarga archivos E-14 respetando límites razonables de frecuencia y disponibilidad del sitio oficial.

Salida esperada:

- Archivo original.
- URL de origen.
- Fecha y hora de descarga.
- Tamaño.
- Cabeceras HTTP.
- Código de respuesta.
- Tipo de formulario.
- Identificador territorial y de mesa.

#### 7.3 Agente de hashing

Calcula huellas criptográficas del archivo.

Mínimo recomendado:

- SHA-256.
- SHA-512 opcional.
- BLAKE3 opcional para velocidad.

Salida esperada:

- Hash por archivo.
- Hash por lote.
- Manifiesto JSON/CSV.
- Firma del manifiesto.

#### 7.4 Agente de sellado de tiempo

Crea prueba de existencia temporal para archivos o manifiestos.

**Método primario adoptado:** **OpenTimestamps** (anclaje en Bitcoin), por ser gratuito, descentralizado y verificable por cualquiera de forma independiente (ver SDD §3.1 / RF-07 y `methodology.md` §6).

Métodos alternativos/redundantes posibles:

- RFC 3161 (TSA).
- Log de transparencia / Sigstore-Rekor.
- Firma PGP o Sigstore/cosign.
- Commit firmado en Git.

Salida esperada:

- Prueba de timestamp.
- Firma verificable.
- Evidencia de inclusión en log, cadena o tercero confiable.

#### 7.5 Agente de comparación

Compara versiones sucesivas del mismo archivo y versiones distintas del mismo E-14.

Compara:

- Hash exacto.
- Tamaño.
- Metadatos PDF/imagen.
- Diferencias visuales.
- Diferencias OCR.
- Cambios en votos por candidato.
- Cambios en votos nulos, no marcados, blancos y total sufragantes.

Salida esperada:

- Sin cambios.
- Cambio binario sin cambio visual aparente.
- Cambio visual menor.
- Cambio de contenido electoral.
- Cambio crítico que requiere revisión humana.

#### 7.6 Agente OCR

Extrae texto y números de las actas para facilitar comparación.

Debe marcar resultados como probabilísticos, no definitivos. Toda lectura automática debe tener verificación humana en casos sensibles.

Salida esperada:

- Texto extraído.
- Coordenadas de campos.
- Nivel de confianza.
- Valores por candidato/casilla.
- Alertas de baja confianza.

#### 7.7 Agente de revisión humana

Presenta alertas a revisores ciudadanos o técnicos.

Salida esperada:

- Confirmado.
- Falso positivo.
- Requiere segunda revisión.
- Requiere testigo físico.
- Requiere reclamación formal.
- Requiere escalamiento legal.

#### 7.8 Agente de reporte público

Genera reportes claros, sobrios y verificables.

Cada reporte debe incluir:

- Qué se encontró.
- Qué evidencia lo respalda.
- Qué no se puede concluir.
- Cómo reproducir la verificación.
- Nivel de severidad.
- Estado de revisión.

---

### 8. Niveles de alerta (escala canónica 0–5)

> Esta escala se reconcilia con el documento técnico (§12) y el SDD (RF-14). Es la **escala oficial única** del proyecto. Los niveles 3–5 **siempre** requieren revisión humana antes de cualquier publicación.

#### Nivel 0: Sin anomalía

Archivo descargado, preservado y hasheado; sin cambios o con diferencias esperadas.

#### Nivel 1: Cambio binario

Cambió el hash o el tamaño, pero no hay diferencia visual clara. Puede deberse a recompresión, regeneración de PDF, metadatos o firma digital.

#### Nivel 2: Cambio visual no electoral

El archivo presenta diferencias visuales (marcas, trazos, resolución, rotación, recorte, contraste, sellos o firmas) **sin** cambio confirmado en valores electorales.

#### Nivel 3: Cambio electoral posible

El OCR o la visión detectan una posible diferencia en valores electorales (votos por candidato, blancos, nulos, no marcados, total de votos, sufragantes) o una **inconsistencia entre versiones** del E-14 (transmisión, delegados, claveros, copia ciudadana). Requiere revisión humana; aún no confirmado.

#### Nivel 4: Cambio electoral confirmado por revisión humana

Una persona confirma que existe una diferencia en campos electorales entre dos observaciones, versiones o fuentes del mismo formulario.

#### Nivel 5: Caso crítico

La diferencia puede afectar el resultado de una mesa o un patrón agregado. Requiere documentación completa y eventual remisión a testigos, abogados, observadores o autoridades competentes.

---

### 9. Evidencia mínima por acta

Cada acta debe almacenarse con un paquete de evidencia (esquema canónico completo en el SDD §9 / `documento-tecnico-v-0-1.md` §9):

```json
{
  "election_id": "presidencial_2026_segunda_vuelta",
  "source_type": "oficial",
  "form_type": "E14_delegados",
  "department": "",
  "municipality": "",
  "zone": "",
  "post": "",
  "table": "",
  "source_url": "",
  "downloaded_at_utc": "",
  "downloaded_at_local": "",
  "http_status": 200,
  "content_type": "",
  "content_length": "",
  "file_name_original": "",
  "storage_path": "",
  "sha256": "",
  "sha512": "",
  "perceptual_hash": "",
  "ocr_status": "",
  "timestamp_proof": "",
  "manifest_id": "",
  "agent_version": "",
  "review_status": "pending"
}
```

---

### 10. Cadena de custodia digital

La cadena de custodia digital tendrá cinco capas:

1. **Captura:** descarga desde fuente oficial o recepción desde fuente ciudadana.
2. **Preservación:** almacenamiento del archivo original sin modificación.
3. **Huella:** cálculo de hash criptográfico.
4. **Sellado:** timestamp externo o inclusión en manifiesto firmado.
5. **Auditoría:** comparación, revisión humana y publicación de evidencia.

Ningún archivo original debe sobrescribirse. Cada nueva descarga debe guardarse como una nueva observación.

---

### 11. Arquitectura conceptual

La arquitectura inicial tendrá los siguientes componentes (implementación concreta en el SDD §3):

- Crawler oficial.
- Base de datos de mesas y fuentes.
- Almacenamiento inmutable de archivos.
- Motor de hashing.
- Motor de timestamping.
- Motor OCR.
- Comparador visual y textual.
- Cola de alertas.
- Panel de revisión humana.
- API pública de evidencia.
- Portal ciudadano de consulta.
- Exportador de reportes.

---

### 12. Criterios de publicación responsable

Una alerta solo debe publicarse si cumple al menos estas condiciones:

- Existe archivo original preservado.
- Existe hash verificable.
- Existe fecha y hora de captura.
- Existe comparación reproducible.
- La alerta fue revisada por al menos una persona.
- El lenguaje diferencia claramente entre hecho, inferencia e hipótesis.

Ejemplo correcto:

“Entre la captura A y la captura B del mismo archivo oficial se detectó un cambio de hash SHA-256. La comparación visual muestra modificación en la zona correspondiente al total de votos. Requiere revisión humana y contraste con E-14 de claveros.”

Ejemplo incorrecto:

“Hubo fraude en esta mesa.”

> El léxico permitido/prohibido está normado en `legal-notes.md` §4 y se aplica con un validador automático (SDD RF-13).

---

### 13. Gobernanza

La red debe tener una gobernanza mínima:

- Equipo técnico.
- Equipo jurídico/electoral.
- Equipo de revisión ciudadana.
- Equipo de comunicaciones.
- Comité de ética y publicación responsable.

Las decisiones sensibles deben quedar documentadas.

---

### 14. Licencia y apertura

El código fuente será abierto preferiblemente bajo licencia MIT, Apache 2.0 o AGPL, según la estrategia de protección del proyecto.

Los datos públicos derivados podrán publicarse bajo una licencia abierta, siempre que no expongan datos personales ni comprometan evidencia sensible.

---

### 15. Riesgos

> El análisis de amenazas completo (STRIDE, actores, mitigaciones) está en `threat-model.md`.

#### Riesgos técnicos

- Bloqueos por exceso de descargas.
- Cambios en estructura de la web oficial.
- Archivos corruptos.
- Duplicados.
- OCR defectuoso.
- Falsos positivos por recompresión o metadatos.
- Diferencias legítimas entre versiones del E-14.

#### Riesgos legales

- Publicación de datos personales.
- Acusaciones sin prueba.
- Uso indebido de logos o marcas oficiales.
- Interpretación errónea de documentos electorales.
- Recolección masiva sin revisar términos de uso.

#### Riesgos reputacionales

- Ser percibido como herramienta partidista.
- Amplificar desinformación.
- Publicar alertas no verificadas.
- Confundir preconteo con resultado oficial.

---

### 16. Primera fase operativa

La fase 1 debe producir un prototipo funcional capaz de:

1. Descargar una muestra controlada de actas E-14 desde fuente oficial.
2. Guardar cada archivo original.
3. Calcular SHA-256.
4. Crear un manifiesto por lote.
5. Firmar o sellar temporalmente el manifiesto.
6. Repetir la descarga después de cierto tiempo.
7. Detectar si el archivo cambió.
8. Generar un reporte de diferencias.
9. Mostrar el caso en un panel simple.
10. Permitir que una persona revise y clasifique la alerta.

---

### 17. Métrica de éxito

El éxito no se mide por encontrar fraude. Se mide por:

- Número de actas preservadas.
- Porcentaje de mesas cubiertas.
- Número de archivos con hash verificable.
- Número de manifiestos sellados.
- Tiempo promedio entre publicación oficial y preservación.
- Número de alertas revisadas.
- Número de falsos positivos reducidos.
- Número de reportes reproducibles.
- Confianza pública en la metodología.

---

### 18. Manifiesto

Creemos que la confianza electoral no se defiende solo con discursos, sino con evidencia.

Creemos que la ciudadanía puede participar de manera técnica, responsable y auditable en la vigilancia del proceso electoral.

Creemos que cada acta publicada debe poder preservarse, verificarse y compararse sin alterar su contenido ni reemplazar a las autoridades competentes.

Creemos que la tecnología debe servir para reducir la especulación, no para amplificar rumores.

Vigía E-14 nace para construir memoria digital verificable de las actas electorales, con neutralidad, rigor técnico y responsabilidad democrática.

# Vigía E-14 — Metodología

**Versión:** 1.0
**Fecha:** 2026-06-20
**Documentos relacionados:** `SDD-vigia-e14-v1.md`, `documento-tecnico-v-0-1.md`, `legal-notes.md`, `threat-model.md`
**Audiencia:** ciudadanía, periodistas, revisores, auditores externos.

---

## 0. Propósito de este documento

Este documento explica **cómo** Vigía E-14 produce evidencia técnica y **cómo cualquier persona puede verificarla por su cuenta**. Está escrito para ser leído por personas no técnicas y también para ser auditado por especialistas.

Una metodología solo vale si es **reproducible**: si un tercero, siguiendo estos pasos, obtiene el mismo resultado que nosotros. Todo lo que afirmamos públicamente debe poder recalcularse desde los archivos originales y las pruebas publicadas.

---

## 1. Qué hace y qué NO hace Vigía E-14

### 1.1 Qué hace

Vigía E-14 **preserva y compara** formularios electorales E-14 publicados por fuentes oficiales, y deja constancia técnica de:

- Qué archivo existía.
- Cuándo fue preservado.
- Si cambió respecto a una versión anterior.
- Cómo cambió (a nivel binario, visual, de texto OCR o de campos electorales).
- Qué evidencia respalda cada observación.

### 1.2 Qué NO hace ⛔

- **No declara resultados electorales.** No es una autoridad de escrutinio.
- **No declara fraude, robo, ni manipulación.** Esos términos están prohibidos en todas nuestras publicaciones.
- **No reemplaza la revisión humana.** Ninguna conclusión sensible se publica sin que una persona la confirme.
- **No usa inteligencia artificial como fuente de verdad.** Los modelos de lenguaje (LLM) solo aceleran el análisis; la verdad vive en los archivos, los hashes y las pruebas de tiempo.

---

## 2. Los siete estados de la información

Distinguimos siempre entre estas capas y nunca las mezclamos. Cada afirmación pública indica de qué capa proviene.

| # | Capa | Qué es | ¿Es opinión? |
|---|------|--------|--------------|
| 1 | **Dato crudo** | El archivo original descargado, sin modificar. | No. Es un hecho preservado. |
| 2 | **Dato procesado** | Versión renderizada (PDF→imagen) para poder comparar. | No, pero es derivado. |
| 3 | **Resultado OCR** | Texto y números extraídos automáticamente del acta. | No, pero puede tener errores. Es auxiliar. |
| 4 | **Análisis automático** | Comparación binaria/visual/estructural entre dos versiones. | No. Es un cálculo reproducible. |
| 5 | **Análisis LLM** | Resumen y clasificación asistida por IA. | Es una hipótesis, nunca una conclusión. |
| 6 | **Revisión humana** | Una persona confirma o descarta el hallazgo. | Es un juicio documentado y atribuible. |
| 7 | **Conclusión publicada** | Lo que finalmente se hace público. | Solo lo respaldado por las capas anteriores. |

---

## 3. El ciclo de vida de una observación

Cada vez que descargamos un archivo, creamos una **observación** (una "fotografía" inmutable de ese archivo en ese momento). Una misma mesa puede tener muchas observaciones a lo largo del tiempo.

```text
1. Descubrir URL oficial del E-14
2. Descargar el archivo (sin modificarlo)        → DATO CRUDO
3. Guardar el archivo original (nunca se borra)
4. Calcular la huella criptográfica (SHA-256)
5. Registrar la observación (con hora exacta UTC y local)
6. Agrupar la observación en un manifiesto
7. Firmar el manifiesto
8. Sellar el manifiesto en el tiempo (OpenTimestamps)
9. Renderizar el archivo a imagen               → DATO PROCESADO
10. Aplicar OCR                                  → RESULTADO OCR
11. Extraer campos electorales
12. Comparar contra la descarga previa           → ANÁLISIS AUTOMÁTICO
13. Generar el diff (diferencia)
14. (Si aplica) Resumir el diff con un LLM        → ANÁLISIS LLM
15. Clasificar el nivel de alerta
16. Una persona revisa                            → REVISIÓN HUMANA
17. Se publica o se descarta                      → CONCLUSIÓN PUBLICADA
18. Se genera el paquete de evidencia descargable
```

---

## 4. Inmutabilidad: por qué nunca borramos ni sobrescribimos

> **Principio P1.** Ningún archivo descargado se sobrescribe. Cada descarga es una observación independiente.

Si descargamos el mismo E-14 dos veces y el segundo es distinto, **conservamos ambos**. No "actualizamos" el primero. Esto es lo que permite demostrar que algo cambió: si borráramos versiones, no habría nada que comparar.

- Los archivos se guardan con una ruta que incluye su propia huella (`{hora}_{sha256}.pdf`): contenido distinto ⇒ archivo distinto.
- El almacenamiento está configurado para que los procesos automáticos **no puedan** borrar ni sobrescribir evidencia.
- Periódicamente recalculamos las huellas de una muestra de archivos guardados y verificamos que coincidan con lo registrado. Si algo no coincide, se genera una alerta interna crítica.

---

## 5. Huellas criptográficas (hashes): la prueba de integridad

Un **hash** es como una huella digital del archivo: una cadena de caracteres que cambia por completo si se modifica aunque sea un solo bit del archivo.

- Usamos **SHA-256** (obligatorio) y **SHA-512** (recomendado).
- El hash se calcula sobre los **bytes exactos del archivo original**, nunca sobre el OCR ni sobre la imagen renderizada.
- **Cómo lo verificas tú mismo:** descarga el archivo original desde nuestro paquete de evidencia y ejecuta en tu computador:

  ```bash
  # macOS / Linux
  shasum -a 256 archivo.pdf
  # Windows (PowerShell)
  Get-FileHash archivo.pdf -Algorithm SHA256
  ```

  Si el resultado coincide con el `sha256` que publicamos, el archivo es **idéntico bit a bit** al que preservamos. Si no coincide, no es el mismo archivo.

---

## 6. Manifiestos y sellado de tiempo: la prueba de existencia temporal

### 6.1 Manifiesto

Un **manifiesto** es una lista firmada de observaciones, con sus huellas y horas de descarga. Agrupamos manifiestos por lote, por hora (en eventos críticos) o por territorio.

### 6.2 Sellado de tiempo con OpenTimestamps

El hash del manifiesto se **sella en el tiempo** usando **OpenTimestamps**, que ancla la prueba en la cadena de bloques de Bitcoin.

- Esto demuestra, de forma independiente y verificable por cualquiera, que **ese conjunto de archivos existía en una fecha determinada**.
- El comprobante `.ots` se genera de inmediato; la confirmación definitiva en Bitcoin puede tardar algunas horas (el comprobante existe desde el momento del sellado).
- **Cómo lo verificas tú mismo:**

  ```bash
  pip install opentimestamps-client
  ots verify manifiesto.json.ots          # requiere el manifiesto original
  ```

> No dependemos de que confíes en nosotros para la fecha: la prueba temporal la valida la red de Bitcoin, no Vigía E-14.

---

## 7. Cómo comparamos versiones (diffs)

Cuando existen dos observaciones comparables, calculamos un **diff** en hasta 8 dimensiones:

1. **Hash exacto** — ¿es el mismo archivo bit a bit?
2. **Tamaño** del archivo.
3. **Metadatos** (cabeceras HTTP, tipo de contenido).
4. **Imagen renderizada** — comparación de las imágenes.
5. **Diferencia por píxel** — qué zonas de la imagen cambiaron.
6. **Diferencia estructural** (SSIM) — cambios de forma, no solo de color.
7. **Diferencia OCR** — cambió el texto/números reconocidos.
8. **Diferencia de campos electorales** — cambiaron totales, votos por candidato, blancos, nulos, no marcados, sufragantes.

### 7.1 Tres tipos de comparación de negocio

- **Mismo archivo, distinta descarga:** ¿la misma acta cambió entre dos momentos?
- **Misma mesa, distinto tipo de E-14:** transmisión vs delegados vs claveros vs copia ciudadana.
- **Misma mesa, distinta fuente:** oficial vs testigo/observador/medio/ciudadana. **Las fuentes no oficiales nunca se mezclan con las oficiales sin etiqueta visible.**

---

## 8. Niveles de severidad

Toda diferencia se clasifica en una escala de 0 a 5. Los niveles 3–5 **siempre** requieren revisión humana antes de cualquier publicación.

| Nivel | Significado | ¿Publicación automática? |
|-------|-------------|--------------------------|
| **0** | Sin anomalía: sin cambios o diferencias esperadas. | Permitida |
| **1** | Cambio binario: cambió el hash, sin diferencia visual clara (recompresión, metadatos). | Permitida |
| **2** | Cambio visual no electoral: rotación, contraste, recorte, sello, sin cambio de votos. | Permitida (lenguaje neutral) |
| **3** | Cambio electoral **posible**: el OCR/visión detecta diferencia en valores. | ⛔ Solo tras revisión humana |
| **4** | Cambio electoral **confirmado** por una persona. | ⛔ Solo tras revisión humana |
| **5** | Caso crítico: puede afectar el resultado de la mesa o un patrón agregado; amerita remisión formal. | ⛔ Solo tras revisión humana |

---

## 9. El papel de la inteligencia artificial (LLM)

Usamos modelos de lenguaje y visión **solo como asistentes** para:

- Leer actas complejas y resumir diferencias.
- Clasificar y priorizar casos.
- Explicar hallazgos en lenguaje ciudadano.
- Generar preguntas para una segunda revisión humana.

**Nunca** los usamos para declarar fraude, inventar datos, corregir votos, reemplazar la revisión humana ni publicar alertas automáticamente.

Para reducir errores y sesgos:

- Las respuestas de la IA tienen formato estructurado y obligatorio.
- Los *prompts* (instrucciones) están versionados y son auditables.
- Se usa temperatura baja (respuestas más deterministas).
- Toda respuesta pasa por validadores automáticos: debe ser JSON válido, citar solo evidencia que existe, no inventar mesas/votos/URLs y no usar lenguaje acusatorio.
- En casos sensibles se hace doble verificación (dos motores OCR + visión).
- **Si la evidencia no es suficiente, la respuesta correcta es "requiere revisión humana".**

---

## 10. Política de lenguaje

> **Principio P6.** Lenguaje neutral en todo lo que se publica.

**Nunca publicamos:** "fraude", "robo", "carrusel", "manipulación comprobada", "alteración dolosa".

**Sí publicamos:** "cambio de hash detectado", "diferencia visual detectada", "diferencia OCR detectada", "requiere revisión humana", "diferencia electoral confirmada por revisión humana", "caso remitido para análisis jurídico/electoral".

Un validador automático bloquea los términos prohibidos en cualquier texto público, incluidas las respuestas de la IA.

---

## 11. Cómo reproducir un hallazgo (receta completa)

Cualquier persona puede verificar de forma independiente cualquier afirmación de Vigía E-14:

1. **Descarga el paquete de evidencia** de la observación desde el dashboard o la API pública.
2. **Verifica el hash** del archivo original (sección 5). Debe coincidir.
3. **Verifica el sello de tiempo** del manifiesto con `ots verify` (sección 6).
4. **Compara las versiones** tú mismo con los archivos originales (ambas observaciones están disponibles, principio P1).
5. **Revisa los artefactos del diff** (imagen de diferencia, diff OCR, reporte) incluidos en el paquete.
6. **Lee la revisión humana** asociada: quién, cuándo y con qué criterio.

Si los pasos 2 y 3 coinciden, la evidencia es auténtica e íntegra, independientemente de lo que digamos nosotros.

---

## 12. Límites y honestidad metodológica

- El **OCR puede equivocarse** leyendo números manuscritos; por eso es auxiliar y los campos de baja confianza van a revisión humana.
- Un **cambio de hash no implica irregularidad**: muchas veces es recompresión o regeneración legítima del PDF.
- Una **diferencia visual no implica cambio de votos**.
- La **ausencia de un archivo** puede deberse a fallas de la fuente, no necesariamente a ocultamiento; lo registramos como error de descarga, no como hallazgo.
- Solo afirmamos lo que la evidencia permite demostrar, y siempre indicamos la incertidumbre.

---

## 13. Resumen en una frase

> La prioridad de Vigía E-14 no es la velocidad de la acusación, sino la **calidad de la evidencia**: cualquier persona debe poder comprobar qué archivo existía, cuándo se preservó, si cambió, cómo cambió y qué respalda cada afirmación.

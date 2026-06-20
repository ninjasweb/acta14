# Vigía E-14 — Notas Legales

**Versión:** 1.0
**Fecha:** 2026-06-20
**Documentos relacionados:** `SDD-vigia-e14-v1.md`, `methodology.md`, `threat-model.md`
**Jurisdicción de referencia:** Colombia (CO)

> ⚠️ **Aviso.** Este documento recoge criterios de diseño legal y reputacional del sistema. **No constituye asesoría jurídica.** Antes de cualquier operación pública en un contexto electoral real, su contenido debe ser revisado y validado por un abogado con experiencia en derecho electoral, protección de datos y libertad de expresión en la jurisdicción aplicable.

---

## 1. Naturaleza jurídica del proyecto

Vigía E-14 es una **herramienta ciudadana de preservación y verificación documental**. Su objeto es construir una capa **independiente** de trazabilidad técnica sobre documentos electorales **ya publicados por fuentes oficiales**.

- **No** es una autoridad electoral ni pretende ejercer funciones públicas.
- **No** declara resultados, validez ni nulidad de actas.
- **No** imputa responsabilidades penales, disciplinarias ni administrativas.
- Su actividad se enmarca en el ejercicio legítimo del **control ciudadano**, la **libertad de información** y el **acceso a información pública**.

---

## 2. Fuentes de información: licitud de la obtención

> **Principio P5 (inviolable).** Solo fuentes públicas, accesos autorizados o archivos aportados voluntariamente.

### 2.1 Lo permitido

- Descargar documentos **publicados oficialmente** y de acceso público.
- Recibir copias **aportadas voluntariamente** por testigos electorales acreditados u observadores, **con etiqueta clara de su origen** y sin presentarlas como oficiales.
- Acceder mediante **APIs o mecanismos autorizados** por la fuente.

### 2.2 Lo prohibido ⛔

- **Intrusión** a sistemas, evasión de controles de acceso o autenticación.
- **Saturación** de servidores (denegación de servicio, scraping agresivo).
- Eludir bloqueos técnicos, `robots.txt` restrictivo o términos de uso que prohíban la recolección.
- **Manipular** o alterar las fuentes oficiales.
- Suplantar identidad para obtener acceso.

### 2.3 Controles técnicos que respaldan la licitud

- *User-agent* identificable con datos de contacto (`DOWNLOAD_USER_AGENT`).
- Límite de frecuencia por dominio conservador y respeto a `Retry-After` (RNF-05).
- Registro de cada acceso (qué URL, cuándo, con qué resultado) para demostrar conducta diligente y no abusiva.
- Respeto a las reglas de uso de la fuente; ante duda, se suspende la recolección y se documenta.

---

## 3. Protección de datos personales

Marco de referencia en Colombia: **Ley 1581 de 2012** (Régimen General de Protección de Datos Personales / *habeas data*) y normas concordantes. Las actas E-14 pueden contener datos personales (nombres y firmas de jurados, delegados, testigos).

### 3.1 Principios aplicados

- **Minimización (RNF-08):** solo se procesa la información necesaria para verificar integridad y cambios. No se construyen perfiles de personas.
- **Finalidad:** los datos se usan exclusivamente para preservación y verificación documental, no para fines comerciales ni de identificación individual.
- **No publicación de PII innecesaria:** firmas, cédulas u otros datos personales legibles **no se destacan ni se exponen** como foco; el sistema preserva el documento tal como fue publicado oficialmente, pero los análisis y resúmenes públicos se redactan evitando datos personales.
- **Redacción previa al LLM:** antes de enviar contenido a proveedores de IA (OpenRouter), se redacta/oculta PID no esencial.
- **Seguridad:** acceso por roles, cifrado en tránsito, logs de auditoría (ver `threat-model.md`).

### 3.2 Pendientes legales a resolver antes de producción

- [ ] Definir si el proyecto actúa como **responsable** y/o **encargado** del tratamiento, y a nombre de qué persona/organización.
- [ ] Publicar una **política de tratamiento de datos** y un **aviso de privacidad**.
- [ ] Evaluar la necesidad de registro ante la autoridad de protección de datos (SIC) según volumen y naturaleza.
- [ ] Definir canal para solicitudes de los titulares (conocer, actualizar, rectificar, suprimir).

---

## 4. Lenguaje, presunción de inocencia y responsabilidad por contenidos

> **Principio P6 (inviolable).** Lenguaje neutral. Separación estricta entre alerta técnica y conclusión jurídica.

### 4.1 Términos prohibidos en cualquier publicación ⛔

"fraude", "robo", "carrusel", "manipulación comprobada", "alteración dolosa", o cualquier afirmación que impute un delito o intención.

### 4.2 Términos permitidos

Descripciones técnicas y verificables: "cambio de hash detectado", "diferencia visual detectada", "diferencia OCR detectada", "requiere revisión humana", "diferencia electoral confirmada por revisión humana", "caso remitido para análisis jurídico/electoral".

### 4.3 Por qué importa

- Afirmar o insinuar la comisión de un delito sin sentencia puede configurar **injuria/calumnia** y vulnerar la **presunción de inocencia**, además de exponer al proyecto a responsabilidad civil y penal.
- Un validador automático de lenguaje bloquea los términos prohibidos en todo texto público, **incluidas las salidas de IA** (RF-13).
- Toda vista pública de una alerta incluye un **disclaimer** explícito sobre los límites de interpretación (no concluye fraude; describe una diferencia técnica que puede tener explicaciones legítimas).

---

## 5. Human-in-the-loop como salvaguarda jurídica

> **Principio P4 (inviolable).** Ninguna alerta crítica se publica automáticamente.

- Las alertas de nivel 3–5 **solo** pueden hacerse públicas tras revisión y aprobación de una persona con rol `reviewer` o `legal`.
- Toda decisión de publicación queda **atribuida y auditada** (`audit_log`): quién, cuándo, con qué criterio. Esto distribuye y documenta la responsabilidad editorial.
- La IA nunca es el sujeto que "decide" publicar; es un asistente cuyo resultado siempre puede ser descartado por el revisor.

---

## 6. Separación entre alerta técnica y conclusión jurídica

El sistema produce **alertas técnicas** (hechos verificables sobre archivos). La calificación jurídica de esos hechos (¿hubo irregularidad? ¿hubo delito?) **corresponde a las autoridades competentes**, no a Vigía E-14.

- Las alertas se etiquetan como técnicas; cuando un caso amerita análisis jurídico, se marca como **"remitido para análisis jurídico/electoral"** sin emitir la calificación.
- Se mantiene trazabilidad completa para que las autoridades, de requerirlo, puedan reproducir la evidencia.

---

## 7. Propiedad intelectual y licenciamiento

- Los documentos E-14 son **documentos públicos**; su preservación y cita con fines de control ciudadano e información se ampara en el interés público.
- **Pendiente:** definir la licencia del **código** (se recomienda open source, p. ej. MIT/Apache-2.0/AGPL según estrategia de auditabilidad) y de los **datos/metodología** (se recomienda licencia abierta tipo CC-BY para reproducibilidad).
- La auditabilidad pública del código y la metodología es, en sí misma, una salvaguarda reputacional y legal.

---

## 8. Transparencia y rendición de cuentas

- **Metodología pública** (`methodology.md`) para que cualquiera entienda y reproduzca el proceso.
- **Código auditable** y **prompts versionados**.
- **Evidencia verificable de forma independiente** (hashes + OpenTimestamps) sin necesidad de confiar en el operador.
- Registro público de correcciones: si una alerta resulta errónea, se corrige de forma trazable y visible.

---

## 9. Checklist legal previo a operación pública

- [ ] Revisión de este documento por abogado electoral y de protección de datos.
- [ ] Definir entidad/persona responsable y su régimen de responsabilidad.
- [ ] Publicar política de privacidad y aviso de tratamiento de datos.
- [ ] Publicar términos de uso del dashboard y la API.
- [ ] Validar la conducta de recolección frente a los términos de cada fuente oficial.
- [ ] Definir licencia de código y de datos/metodología.
- [ ] Establecer protocolo de respuesta a solicitudes de titulares de datos.
- [ ] Establecer protocolo de corrección y derecho de réplica.
- [ ] Definir canal de contacto y de denuncias de mal uso.

---

## 10. Cláusula de descargo

Vigía E-14 se ofrece como herramienta de preservación y verificación documental "tal cual". Las observaciones y alertas describen **hechos técnicos verificables**, no calificaciones jurídicas. La interpretación legal, electoral o penal de cualquier hallazgo corresponde exclusivamente a las autoridades competentes y a profesionales del derecho.

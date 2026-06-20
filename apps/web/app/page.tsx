export default function HomePage() {
  return (
    <main>
      <span className="badge">Fase 0 · scaffolding</span>
      <h1>Vigía E-14</h1>
      <p className="tagline">
        Preservación, trazabilidad y análisis técnico verificable de formularios electorales E-14.
      </p>

      <div className="card">
        <h2>Qué es</h2>
        <p>
          Una capa ciudadana e independiente que descarga, preserva y compara actas E-14 oficiales.
          No declara resultados ni fraude: produce <strong>evidencia técnica verificable</strong>{" "}
          sobre existencia, integridad y cambios entre versiones.
        </p>
      </div>

      <div className="card">
        <h2>Principios inviolables</h2>
        <ul>
          <li>P1 — Inmutabilidad de los archivos preservados</li>
          <li>P2 — Reproducibilidad de todo hallazgo</li>
          <li>P3 — Separación entre dato, análisis y opinión</li>
          <li>P4 — Revisión humana antes de publicar alertas sensibles</li>
          <li>P5 — Seguridad y legalidad (solo fuentes públicas/autorizadas)</li>
          <li>P6 — Lenguaje neutral</li>
        </ul>
      </div>

      <div className="card">
        <h2>Estado</h2>
        <p>
          Healthcheck del sistema: <code>GET /api/health</code>
        </p>
        <p>
          Documentación del proyecto en <code>docs/</code> (fundacional, técnico, SDD, metodología,
          notas legales y modelo de amenazas).
        </p>
      </div>
    </main>
  );
}

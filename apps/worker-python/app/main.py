"""worker-python (Fase 0).

Expone /health para el DoD del SDD §11. Los agentes de Render, OCR y Visual Diff
(SDD §6.2) consumen colas pgmq y se implementan en Fase 3.
"""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import FastAPI

AGENT_VERSION = "0.1.0"

# Colas que atiende worker-python (SDD §3.3 / §6.2).
PYTHON_QUEUES = ["q_render", "q_ocr", "q_diff"]

app = FastAPI(title="Vigía E-14 — worker-python", version=AGENT_VERSION)


@app.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "service": "worker-python",
        "agent_version": AGENT_VERSION,
        "queues": PYTHON_QUEUES,
        "time": datetime.now(timezone.utc).isoformat(),
    }

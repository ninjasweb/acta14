# worker-python

Agentes pesados de Vigía E-14 (SDD §6.2): **Render** (PDF→PNG), **OCR**
(PaddleOCR + Tesseract) y **Visual Diff** (OpenCV + SSIM). Consume colas `pgmq`.

## Desarrollo

```bash
cd apps/worker-python
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8082
```

Healthcheck: `curl http://localhost:8082/health`

## Estado

Fase 0: solo `/health`. Las dependencias de render/OCR/visión están comentadas
en `requirements.txt` y se habilitan en Fase 3 para mantener el arranque liviano.

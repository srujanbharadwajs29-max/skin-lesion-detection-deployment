# Skin Lesion Detection — deployment guide

This is a separate deployment-ready working copy. The original GitHub repository is not modified.

## Architecture

- **Vercel:** React/Vite frontend and the Node/Express `/api/*` application adapter.
- **Python inference service:** FastAPI + CPU PyTorch container, deploy separately using the included `Dockerfile` / `render.yaml` (or another Docker host).
- **Model artifacts:** the supplied `artifacts/` folder is copied into the Python service image. It is not bundled into the Vercel function.
- **Database:** the Node app currently uses `node:sqlite` and `/tmp` on Vercel. That is ephemeral and is suitable only for a demo; persistent production admin accounts, settings and logs require a managed database migration.

The three-model inference engine uses the supplied checkpoints and the saved optimized weights: EfficientNetB0 0.24, MobileNetV2 0.48, MobileNetV3-Large 0.28. Each model uses its own temperature calibration artifact before weighted probability averaging. The engine checks checkpoint architecture and class ordering before loading.

## 1. Deploy the Python inference service

Deploy this repository as a Docker web service. The included `render.yaml` is a starting point for Render Blueprint deployment. The container installs CPU PyTorch and the Python API dependencies, copies `backend/`, `ml/`, and `artifacts/`, and starts:

```bash
uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

After deployment, verify these endpoints:

- `GET /api/health` — should report `model_ready: true`.
- `GET /api/model-info` — should report the weighted ensemble and its weights.

The first prediction loads the three checkpoints into memory and may take longer than subsequent requests. Use a host/plan with sufficient RAM for CPU PyTorch (recommend at least 2 GB; 4 GB is safer). Do not scale to zero if first-request latency is unacceptable.

## 2. Deploy the Vercel application

Import this working-copy repository into Vercel. Configure:

- Framework preset: Vite
- Build command: `npm run vercel-build`
- Output directory: `dist`
- Node runtime: 22.x

Environment variables:

```env
NODE_ENV=production
APP_URL=https://YOUR-VERCEL-DOMAIN
PYTHON_API_URL=https://YOUR-PYTHON-SERVICE-DOMAIN
ADMIN_PASSWORD=SET_A_LONG_RANDOM_SECRET
DATABASE_PATH=/tmp/skin-lesion-research.sqlite
```

`PYTHON_API_URL` must be the public HTTPS base URL of the deployed FastAPI service (no `/api/analyze` suffix). The Node API forwards image uploads to it.

## 3. Verify end-to-end

1. Open `https://YOUR-VERCEL-DOMAIN/api/health`.
2. Confirm `python_inference_bridge.reachable` and `python_inference_bridge.model_ready` are true.
3. Upload a dermoscopic image in the UI and verify a prediction, class probabilities and Grad-CAM are returned.
4. Check the Python service's `/api/health` directly if model readiness is false.

Do not report inference as available unless the health checks confirm the model service is ready.

## Important limitations

- This is a research prototype, not a diagnostic medical device. Predictions are not a diagnosis and must not guide treatment or delay professional assessment.
- The Vercel SQLite database lives on ephemeral `/tmp`; it can reset across deployments/instances. Before production, migrate `server/db.ts` to a managed PostgreSQL provider and configure its connection securely.
- Python inference is not running inside Vercel. It is a separate container service because the original PyTorch/torchvision + Grad-CAM stack is not a reliable fit for Vercel Functions.
- Dataset audit metadata indicates HAM10000. Review its CC BY-NC 4.0 terms before any commercial use; do not assume model weights or derived outputs are cleared for commercial use.
- Keep secrets in deployment environment settings. Never commit `.env` files.

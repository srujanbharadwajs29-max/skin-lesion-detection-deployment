FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    ARTIFACTS_DIR=/app/artifacts \
    PORT=8000 \
    SQLALCHEMY_DATABASE_URL=sqlite:////tmp/skin-lesion-inference.sqlite

WORKDIR /app

# CPU-only PyTorch keeps the inference image smaller than a CUDA build.
RUN pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu torch==2.3.1 torchvision==0.18.1
COPY requirements-deploy.txt ./requirements-deploy.txt
RUN pip install --no-cache-dir -r requirements-deploy.txt

COPY backend ./backend
COPY ml ./ml
# Copy only the three active ensemble checkpoints and JSON metadata.
COPY artifacts/*.json ./artifacts/
COPY artifacts/model_best.pt ./artifacts/model_best.pt
COPY artifacts/mobilenet_v2 ./artifacts/mobilenet_v2
COPY artifacts/mobilenet_v3_large ./artifacts/mobilenet_v3_large
COPY artifacts/optimized_ensemble ./artifacts/optimized_ensemble
COPY artifacts/ensemble ./artifacts/ensemble
COPY artifacts/ensemble3_clean ./artifacts/ensemble3_clean

# Ensure writable dirs for non-root containers (e.g. Hugging Face Spaces UID 1000).
ENV HF_HOME=/tmp/hf_home
RUN mkdir -p /app/data /tmp/hf_home && chmod 777 /app/data /tmp/hf_home

EXPOSE 8000
CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-8000}"]

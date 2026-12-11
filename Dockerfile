FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

# Install system dependencies: Node.js 20, FFmpeg, and Playwright Chromium libs
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    ca-certificates \
    gnupg \
    ffmpeg \
    && mkdir -p /etc/apt/keyrings \
    && curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg \
    && echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_20.x nodistro main" > /etc/apt/sources.list.d/nodesource.list \
    && apt-get update && apt-get install -y --no-install-recommends nodejs \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# 1. Build 2D Studio + Chief Hub Frontend
COPY projects/2d-studio/frontend/package*.json ./projects/2d-studio/frontend/
RUN cd /app/projects/2d-studio/frontend && npm ci

COPY projects/2d-studio/frontend ./projects/2d-studio/frontend
RUN cd /app/projects/2d-studio/frontend && npm run build

# 2. Install 2D Studio Python dependencies & Playwright Chromium
COPY projects/2d-studio/backend/requirements.txt ./projects/2d-studio/backend/requirements.txt
RUN pip install --no-cache-dir -r /app/projects/2d-studio/backend/requirements.txt \
    && playwright install chromium --with-deps

# 3. Copy backend and all Chief Hub projects
COPY projects ./projects

WORKDIR /app/projects/2d-studio
EXPOSE 8000

CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-8000}"]

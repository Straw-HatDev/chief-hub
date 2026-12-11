#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

if [[ ! -x ".venv/bin/python" ]]; then
  echo "[ERROR] .venv not found. Create it with:"
  echo "  uv venv .venv --python 3.12"
  echo "  uv pip install --python .venv/bin/python -r backend/requirements.txt"
  echo "  .venv/bin/playwright install chromium"
  exit 1
fi

if [[ ! -d "frontend/node_modules" ]]; then
  echo "[ERROR] frontend/node_modules not found. Run: cd frontend && npm install"
  exit 1
fi

cleanup() {
  echo ""
  echo "Stopping Chief Generation Hub..."
  kill "${BACK_PID:-}" "${FRONT_PID:-}" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo "Starting FastAPI backend on http://127.0.0.1:8000 ..."
.venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 &
BACK_PID=$!

sleep 2

echo "Starting Vite frontend on http://127.0.0.1:5173 ..."
(cd frontend && npm run dev -- --host 127.0.0.1 --port 5173) &
FRONT_PID=$!

echo "Chief Generation Hub running at http://127.0.0.1:5173 (Ctrl+C to stop)"
wait

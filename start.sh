#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STUDIO_DIR="$ROOT_DIR/projects/2d-studio"

if [ ! -x "$STUDIO_DIR/.venv/bin/python" ]; then
  echo "[ERROR] .venv not found in projects/2d-studio/.venv"
  exit 1
fi

if [ ! -d "$STUDIO_DIR/frontend/node_modules" ]; then
  echo "[ERROR] frontend/node_modules not found in projects/2d-studio/frontend"
  exit 1
fi

echo "Launching Chief Hub Backend (http://127.0.0.1:8000)..."
(cd "$STUDIO_DIR" && .venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000) &
BACK_PID=$!

trap 'kill "$BACK_PID" 2>/dev/null || true' EXIT

sleep 2
echo "Launching Chief Hub Portal (http://127.0.0.1:5173)..."
(cd "$STUDIO_DIR/frontend" && npm run dev -- --host 127.0.0.1 --port 5173)

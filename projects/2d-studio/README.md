# Chief Generation Hub

An autonomous **9:16 vertical short-form video studio** engineered for agency-quality 2D stick-figure motion graphics, studio `-14 LUFS` audio mastering, and strict low-RAM execution (`<500MB` peak) on laptops without a dedicated GPU.

---

## Architecture & Stack

- **Backend:** Python 3.12 + FastAPI + `uvicorn` + SQLite (WAL mode) + WebSockets (`/ws/telemetry`) + `asyncio` schedulers.
- **AI Engine:** Official `google-genai` SDK (`gemini-3.8-flash` default, `gemini-3.5-flash-lite` selectable in Settings) with Structured JSON Outputs (`response_schema`), plus a rich 28+ variation **procedural fallback generator** that operates smoothly with zero API key.
- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS + `lucide-react`.
- **Audio & Video Pipeline:**
  - `edge-tts` (`en-US-AndrewNeural` default, `+8%` rate) with exact `WordBoundary` millisecond timestamp extraction.
  - Procedural 44.1kHz stereo WAV SFX (`whoosh_clean.wav`, `ui_pop_crisp.wav`, `cash_chime.wav`, `sub_bass_hit.wav`) + seamless dark ambient bed (`default_bed.wav`) generated via `numpy` + `wave`.
  - FFmpeg audio mastering: highpass + compression + `-14 LUFS` loudness normalization + auto-ducked background bed (`-16dB`) + scene-synced SFX.
  - Deterministic `1080×1920` Canvas2D renderer (`frontend/src/engine/canvasRenderer.ts`) shared identically between browser preview and headless Playwright Chromium piped directly into FFmpeg stdin (`-f image2pipe -vcodec png -r 30 -i -`) via a strict **single-worker FIFO render queue**.

---

## Color-Coded 6-Agent Workflow

| Agent / Stage | Hex Color | Role |
| :--- | :--- | :--- |
| **1. Idea Generator Agent** | `#00E5FF` | Generates 3 contrarian 4-act scripts every 5 minutes |
| **2. Script Vault Node** | `#3B82F6` | Validates, stores, and dispatches queued scripts |
| **3. Judge / Selector Agent** | `#A855F7` | Scores last 3 unbuilt scripts every 5 minutes & auto-builds winner |
| **4. Voice & SFX Synth Agent** | `#F59E0B` | Synthesizes TTS narration, word timings, SFX & `-14 LUFS` master |
| **5. 2D Motion Engine Agent** | `#F43F5E` | Renders `1080×1920` 30fps stick-figure motion graphics & HUD cards |
| **6. Completed Renders Vault** | `#10B981` | Extracts 9:16 PNG thumbnails, archives MP4s & serves theater playback |

---

## Quick Start (One Command)

### Windows
```bat
start.bat
```

### macOS / Linux
```bash
chmod +x start.sh
./start.sh
```

Then open **http://127.0.0.1:5173** in your browser.

---

## First-Time Manual Setup (If Needed)

```bash
# 1. Backend virtual environment
uv venv .venv --python 3.12
uv pip install --python .venv/Scripts/python.exe -r backend/requirements.txt
.venv/Scripts/playwright.exe install chromium

# 2. Frontend dependencies
cd frontend
npm install   # On Windows PowerShell with script restrictions, use: npm.cmd install
```

---

## Key Controls

1. **ACTIVATE HUB (`ONLINE` / `STANDBY`):** Arms the 5-minute 3-Script Idea Generator and 5-minute Best-of-3 Judge timers and starts live `Session Uptime`. Toggling **OFF** immediately hard-resets all Right HUD session counters and uptime back to `0`.
2. **Trigger Now:** Manually fire the **3-Script Batch** (`05:00` Cyan ring) or **Best-of-3 Judge** (`05:00` Violet ring) at any time.
3. **Script Vault (`▶` Play Button):** Edit scenes inline, test with **Browser Preview**, or click the oversized right-side **Play** button to watch the neural axons fire (**Azure → Amber → Magenta → Emerald**) and produce a 1080×1920 `.mp4`.
4. **Completed Renders:** Inspect scene-by-scene captions in the vertical **Theater Player Modal** or download the final H.264 MP4.

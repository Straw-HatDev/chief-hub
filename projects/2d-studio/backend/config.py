from __future__ import annotations

import shutil
from pathlib import Path
from typing import TypedDict

import imageio_ffmpeg

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
DB_PATH = DATA_DIR / "hub.db"
SFX_DIR = DATA_DIR / "sfx"
MUSIC_DIR = DATA_DIR / "music"
RENDERS_DIR = DATA_DIR / "renders"
TEMP_DIR = DATA_DIR / "temp"
FRONTEND_DIST_DIR = ROOT_DIR / "frontend" / "dist"


def ensure_directories() -> None:
    for d in (DATA_DIR, SFX_DIR, MUSIC_DIR, RENDERS_DIR, TEMP_DIR):
        d.mkdir(parents=True, exist_ok=True)


def get_ffmpeg_exe() -> str:
    system_ffmpeg = shutil.which("ffmpeg")
    if system_ffmpeg:
        return system_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


class AgentMeta(TypedDict):
    id: str
    index: int
    name: str
    short_name: str
    color: str
    role: str
    sub_nodes: list[str]


AGENTS: list[AgentMeta] = [
    {
        "id": "idea_generator",
        "index": 1,
        "name": "Idea Generator Agent",
        "short_name": "IDEA GEN",
        "color": "#00E5FF",
        "role": "Generates 3 contrarian scripts every 5 minutes",
        "sub_nodes": ["Hook Crafter", "Angle Mutator", "Schema Packer"],
    },
    {
        "id": "script_vault",
        "index": 2,
        "name": "Script Vault Node",
        "short_name": "SCRIPT VAULT",
        "color": "#3B82F6",
        "role": "Validates, stores, and dispatches queued scripts",
        "sub_nodes": ["Schema Validator", "SQLite Indexer", "Dispatch Bus"],
    },
    {
        "id": "judge_selector",
        "index": 3,
        "name": "Judge / Selector Agent",
        "short_name": "JUDGE",
        "color": "#A855F7",
        "role": "Evaluates the last 3 unbuilt scripts every 5 minutes & auto-builds winner",
        "sub_nodes": ["Curiosity Scorer", "Edge Evaluator", "Auto-Dispatcher"],
    },
    {
        "id": "voice_sfx",
        "index": 4,
        "name": "Voice & SFX Synth Agent",
        "short_name": "VOICE & SFX",
        "color": "#F59E0B",
        "role": "Synthesizes TTS narration, word timestamps, SFX & audio master",
        "sub_nodes": ["Word Aligner", "SFX Mixer", "Audio Master"],
    },
    {
        "id": "motion_engine",
        "index": 5,
        "name": "2D Motion Engine Agent",
        "short_name": "2D MOTION",
        "color": "#F43F5E",
        "role": "Renders 1080×1920 30fps stick-figure motion graphics & HUD cards",
        "sub_nodes": ["Rig Animator", "HUD Compositor", "Frame Pipeliner"],
    },
    {
        "id": "renders_vault",
        "index": 6,
        "name": "Completed Renders Vault",
        "short_name": "RENDERS VAULT",
        "color": "#10B981",
        "role": "Extracts thumbnails, archives MP4s & serves gallery playback",
        "sub_nodes": ["Thumbnailer", "MP4 Archiver", "Gallery Stream"],
    },
]

AGENT_MAP: dict[str, AgentMeta] = {a["id"]: a for a in AGENTS}

DEFAULT_GEMINI_MODEL = "gemini-3.8-flash"
ALT_GEMINI_MODEL = "gemini-3.5-flash-lite"
DEFAULT_VOICE = "en-US-AndrewNeural"
DEFAULT_RATE = "+8%"
IDEA_INTERVAL_SEC = 300  # 5 minutes
JUDGE_INTERVAL_SEC = 300  # 5 minutes
IDEA_BATCH_SIZE = 3       # 3 scripts generated per scheduled/manual cycle

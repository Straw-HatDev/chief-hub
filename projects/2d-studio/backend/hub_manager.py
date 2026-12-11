from __future__ import annotations

import json
import os
import socket
import subprocess
import threading
from collections import deque
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

from backend.config import ROOT_DIR

HUB_PROJECTS_DIR = ROOT_DIR.parent

SKIP_DIRS = {".git", "node_modules", ".venv", ".next", "__pycache__", "dist"}
TEXT_EXTENSIONS = {
    ".json",
    ".js",
    ".mjs",
    ".cjs",
    ".ts",
    ".tsx",
    ".jsx",
    ".py",
    ".html",
    ".css",
    ".md",
    ".ps1",
    ".bat",
    ".sh",
    ".txt",
    ".yml",
    ".yaml",
}


PROJECT_DEFS: list[dict[str, Any]] = [
    {
        "id": "2d-studio",
        "section": "studios",
        "section_label": "Studios & 3D",
        "name": "2D Studio",
        "subtitle": "Autonomous 9:16 stick-figure motion graphics & -14 LUFS audio studio",
        "badge": "9:16 ENGINE",
        "accent_color": "#00E5FF",
        "kind": "native",
        "folder": "2d-studio",
        "port": 5173,
        "live_url": "http://127.0.0.1:5173/#studio/2d-studio",
        "embed_url": None,
        "start_cmd": None,
        "start_cwd_subdir": None,
    },
    {
        "id": "3d-studio-character",
        "section": "studios",
        "section_label": "Studios & 3D",
        "name": "3D Character Dev",
        "subtitle": "Interactive Samurai Starry Night 3D viewer, GLB mesh & Blender script",
        "badge": "THREE.JS / BLENDER",
        "accent_color": "#38BDF8",
        "kind": "web_embed",
        "folder": "3d-studio-character",
        "port": None,
        "live_url": None,
        "embed_url": "/hub-projects/3d-studio-character/index.html",
        "start_cmd": None,
        "start_cwd_subdir": None,
    },
    {
        "id": "titanic-blender",
        "section": "studios",
        "section_label": "Studios & 3D",
        "name": "Titanic — Blender",
        "subtitle": "Titanic exterior Blender scene, Python generators & 6 high-res renders",
        "badge": "3D RENDERS",
        "accent_color": "#F59E0B",
        "kind": "gallery",
        "folder": "titanic-blender",
        "port": None,
        "live_url": None,
        "embed_url": None,
        "renders_url_prefix": "/hub-projects/titanic-blender/renders",
        "start_cmd": None,
        "start_cwd_subdir": None,
    },
    {
        "id": "cash-war",
        "section": "apps",
        "section_label": "Web Apps & Games",
        "name": "Cash War",
        "subtitle": "Next.js 15 + Drizzle ORM full-stack web application",
        "badge": "NEXT.JS 15",
        "accent_color": "#10B981",
        "kind": "runnable_app",
        "folder": "cash-war",
        "port": 3005,
        "live_url": "http://127.0.0.1:3005",
        "embed_url": None,
        "start_cmd": ["npm.cmd", "run", "dev", "--", "-p", "3005", "-H", "127.0.0.1"],
        "start_cwd_subdir": None,
    },
    {
        "id": "status-app",
        "section": "apps",
        "section_label": "Web Apps & Games",
        "name": "STATUS NI",
        "subtitle": "Northern Ireland live CCTV, air/rail, fuel & environmental operations monitor",
        "badge": "LIVE INTEL",
        "accent_color": "#6366F1",
        "kind": "web_embed_runnable",
        "folder": "status-app",
        "port": 8765,
        "live_url": "http://127.0.0.1:8765/",
        "embed_url": "/hub-projects/status-app/index.html",
        "start_cmd": [
            "powershell.exe",
            "-NoProfile",
            "-ExecutionPolicy",
            "Bypass",
            "-File",
            "server.ps1",
        ],
        "start_cwd_subdir": None,
    },
    {
        "id": "live-drawing-game",
        "section": "apps",
        "section_label": "Web Apps & Games",
        "name": "DoodleDash.io",
        "subtitle": "Live 3D multiplayer drawing & guessing game (Three.js + Socket.IO)",
        "badge": "3D MULTIPLAYER",
        "accent_color": "#EC4899",
        "kind": "web_embed_runnable",
        "folder": "live-drawing-game",
        "port": 3000,
        "live_url": "http://127.0.0.1:3000/health",
        "embed_url": "/hub-projects/live-drawing-game/frontend/index.html",
        "start_cmd": ["node", "server.js"],
        "start_cwd_subdir": "backend",
    },
    {
        "id": "gta-countdown",
        "section": "apps",
        "section_label": "Web Apps & Games",
        "name": "GTA VI Countdown",
        "subtitle": "Interactive Vice City countdown & countdown telemetry experience",
        "badge": "WEB APP",
        "accent_color": "#F97316",
        "kind": "web_embed",
        "folder": "gta-countdown",
        "port": None,
        "live_url": None,
        "embed_url": "/hub-projects/gta-countdown/gtavi_countdown.html",
        "start_cmd": None,
        "start_cwd_subdir": None,
    },
    {
        "id": "padrebot",
        "section": "bots",
        "section_label": "Bots & Extensions",
        "name": "Padrebot v10",
        "subtitle": "Chrome MV3 Apex Meta, wallet & price alert browser extension for padre.gg",
        "badge": "CHROME MV3",
        "accent_color": "#A855F7",
        "kind": "extension",
        "folder": "padrebot",
        "port": None,
        "live_url": None,
        "embed_url": None,
        "start_cmd": None,
        "start_cwd_subdir": None,
    },
]

PROJECT_MAP: dict[str, dict[str, Any]] = {p["id"]: p for p in PROJECT_DEFS}


def _is_port_open(port: int) -> bool:
    try:
        with socket.create_connection(("127.0.0.1", port), timeout=0.2):
            return True
    except OSError:
        return False


def _is_sensitive_filename(name: str) -> bool:
    lower = name.lower()
    return lower == ".env" or lower.startswith(".env.")


def _scan_project_stats(root: Path) -> tuple[int, float, Optional[str]]:
    if not root.exists():
        return 0, 0.0, None
    count = 0
    total_bytes = 0
    latest_mtime = 0.0
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for fname in filenames:
            if _is_sensitive_filename(fname):
                continue
            fpath = Path(dirpath) / fname
            try:
                st = fpath.stat()
                count += 1
                total_bytes += st.st_size
                if st.st_mtime > latest_mtime:
                    latest_mtime = st.st_mtime
            except OSError:
                continue
    size_mb = round(total_bytes / (1024 * 1024), 2)
    last_mod = (
        datetime.fromtimestamp(latest_mtime, tz=timezone.utc).isoformat()
        if latest_mtime > 0
        else None
    )
    return count, size_mb, last_mod


class HubProjectManager:
    def __init__(self) -> None:
        self._procs: dict[str, subprocess.Popen[str]] = {}
        self._logs: dict[str, deque[str]] = {}
        self._lock = threading.Lock()

    def _get_def(self, project_id: str) -> dict[str, Any]:
        meta = PROJECT_MAP.get(project_id)
        if not meta:
            raise KeyError(f"Unknown project '{project_id}'")
        return meta

    def _project_root(self, meta: dict[str, Any]) -> Path:
        return (HUB_PROJECTS_DIR / meta["folder"]).resolve()

    def _is_managed_running(self, project_id: str) -> bool:
        proc = self._procs.get(project_id)
        if proc is None:
            return False
        if proc.poll() is not None:
            return False
        return True

    def list_projects(self) -> list[dict[str, Any]]:
        items: list[dict[str, Any]] = []
        for meta in PROJECT_DEFS:
            pid = meta["id"]
            root = self._project_root(meta)
            exists = root.exists()
            file_count, size_mb, last_mod = _scan_project_stats(root)
            port = meta.get("port")
            managed_running = self._is_managed_running(pid)
            port_live = _is_port_open(port) if isinstance(port, int) else False
            running = managed_running or port_live

            extra: dict[str, Any] = {}
            if pid == "titanic-blender" and exists:
                renders_dir = root / "renders"
                if renders_dir.exists():
                    imgs = sorted(
                        [
                            {
                                "name": p.name,
                                "url": f"{meta['renders_url_prefix']}/{p.name}",
                                "size_kb": round(p.stat().st_size / 1024, 1),
                            }
                            for p in renders_dir.iterdir()
                            if p.is_file() and p.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp")
                        ],
                        key=lambda x: x["name"],
                    )
                    extra["renders"] = imgs
            elif pid == "padrebot" and exists:
                manifest_path = root / "manifest.json"
                if manifest_path.exists():
                    try:
                        extra["manifest"] = json.loads(manifest_path.read_text(encoding="utf-8"))
                    except Exception:
                        pass

            items.append(
                {
                    "id": pid,
                    "section": meta["section"],
                    "section_label": meta["section_label"],
                    "name": meta["name"],
                    "subtitle": meta["subtitle"],
                    "badge": meta["badge"],
                    "accent_color": meta["accent_color"],
                    "kind": meta["kind"],
                    "folder": meta["folder"],
                    "path": str(root),
                    "exists": exists,
                    "file_count": file_count,
                    "size_mb": size_mb,
                    "last_modified": last_mod,
                    "port": port,
                    "live_url": meta.get("live_url"),
                    "embed_url": meta.get("embed_url"),
                    "runnable": bool(meta.get("start_cmd")),
                    "running": running,
                    "managed_by_hub": managed_running,
                    "extra": extra,
                }
            )
        return items

    def list_project_files(self, project_id: str) -> list[dict[str, Any]]:
        meta = self._get_def(project_id)
        root = self._project_root(meta)
        if not root.exists():
            return []
        results: list[dict[str, Any]] = []
        for dirpath, dirnames, filenames in os.walk(root):
            dirnames[:] = sorted([d for d in dirnames if d not in SKIP_DIRS])
            for fname in sorted(filenames):
                if _is_sensitive_filename(fname):
                    continue
                fpath = Path(dirpath) / fname
                rel = fpath.relative_to(root).as_posix()
                try:
                    st = fpath.stat()
                    results.append(
                        {
                            "path": rel,
                            "size_bytes": st.st_size,
                            "ext": fpath.suffix.lower(),
                            "previewable": fpath.suffix.lower() in TEXT_EXTENSIONS
                            and st.st_size <= 250_000,
                        }
                    )
                except OSError:
                    continue
                if len(results) >= 200:
                    return results
        return results

    def read_project_file(self, project_id: str, rel_path: str) -> dict[str, Any]:
        meta = self._get_def(project_id)
        root = self._project_root(meta)
        candidate = (root / rel_path).resolve()
        try:
            candidate.relative_to(root)
        except ValueError as exc:
            raise PermissionError("Path escapes project directory") from exc
        if _is_sensitive_filename(candidate.name):
            raise PermissionError("Sensitive environment files are blocked")
        if not candidate.exists() or not candidate.is_file():
            raise FileNotFoundError(f"File '{rel_path}' not found")
        if candidate.suffix.lower() not in TEXT_EXTENSIONS:
            raise ValueError(f"Binary or unsupported file type '{candidate.suffix}'")
        raw = candidate.read_bytes()[:120_000]
        return {
            "path": candidate.relative_to(root).as_posix(),
            "size_bytes": candidate.stat().st_size,
            "content": raw.decode("utf-8", errors="replace"),
        }

    def _pump_output(self, project_id: str, proc: subprocess.Popen[str]) -> None:
        buf = self._logs.setdefault(project_id, deque(maxlen=120))
        if proc.stdout is None:
            return
        try:
            for line in iter(proc.stdout.readline, ""):
                cleaned = line.rstrip("\r\n")
                if cleaned:
                    buf.append(cleaned)
        except Exception:
            pass

    def start_project(self, project_id: str) -> dict[str, Any]:
        meta = self._get_def(project_id)
        cmd = meta.get("start_cmd")
        if not cmd:
            raise ValueError(f"Project '{project_id}' does not define a runnable server")
        root = self._project_root(meta)
        if not root.exists():
            raise FileNotFoundError(f"Project folder missing: {root}")

        cwd = root / meta["start_cwd_subdir"] if meta.get("start_cwd_subdir") else root
        port = meta.get("port")

        with self._lock:
            if self._is_managed_running(project_id) or (
                isinstance(port, int) and _is_port_open(port)
            ):
                return {"started": True, "already_running": True, "logs": self.get_logs(project_id)}

            buf = self._logs.setdefault(project_id, deque(maxlen=120))
            buf.clear()
            buf.append(f"[Chief Hub] Starting {meta['name']} in {cwd} ...")

            proc = subprocess.Popen(
                cmd,
                cwd=str(cwd),
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                encoding="utf-8",
                errors="replace",
                creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0,
            )
            self._procs[project_id] = proc
            t = threading.Thread(target=self._pump_output, args=(project_id, proc), daemon=True)
            t.start()

        return {"started": True, "pid": proc.pid, "already_running": False}

    def stop_project(self, project_id: str) -> dict[str, Any]:
        meta = self._get_def(project_id)
        with self._lock:
            proc = self._procs.pop(project_id, None)
            if proc and proc.poll() is None:
                if os.name == "nt":
                    subprocess.run(
                        ["taskkill", "/PID", str(proc.pid), "/T", "/F"],
                        capture_output=True,
                        text=True,
                    )
                else:
                    proc.terminate()
                self._logs.setdefault(project_id, deque(maxlen=120)).append(
                    f"[Chief Hub] Stopped {meta['name']}."
                )
        return {"stopped": True}

    def stop_all(self) -> None:
        for pid in list(self._procs.keys()):
            try:
                self.stop_project(pid)
            except Exception:
                pass

    def get_logs(self, project_id: str) -> list[str]:
        self._get_def(project_id)
        return list(self._logs.get(project_id, []))

    def open_folder(self, project_id: str) -> dict[str, str]:
        meta = self._get_def(project_id)
        root = self._project_root(meta)
        if not root.exists():
            raise FileNotFoundError(f"Project folder missing: {root}")
        if os.name == "nt":
            subprocess.Popen(["explorer", str(root)])
        return {"opened": str(root)}


hub_manager = HubProjectManager()

from __future__ import annotations

import asyncio
import os
import shutil
import sys
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, HTTPException, Query, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from backend.config import (
    ALT_GEMINI_MODEL,
    DEFAULT_GEMINI_MODEL,
    FRONTEND_DIST_DIR,
    MUSIC_DIR,
    RENDERS_DIR,
    SFX_DIR,
    ensure_directories,
    get_ffmpeg_exe,
)
from backend.database import (
    create_script,
    delete_render_record,
    delete_script,
    get_render,
    get_script,
    get_settings,
    init_db,
    list_renders,
    list_scripts,
    update_script,
    update_settings,
)
from backend.hub_manager import HUB_PROJECTS_DIR, hub_manager
from backend.models import ScriptCreateRequest, ScriptUpdateRequest, SettingsUpdateRequest
from backend.render_engine import render_engine
from backend.scheduler import hub_scheduler
from backend.sfx_synth import ensure_audio_assets
from backend.telemetry import telemetry


@asynccontextmanager
async def lifespan(app: FastAPI):
    ensure_directories()
    ensure_audio_assets()
    init_db()
    telemetry.initialize()
    telemetry.attach_loop(asyncio.get_running_loop())
    render_engine.start_worker()
    hub_scheduler.start()
    yield
    await hub_scheduler.stop()
    await render_engine.stop_worker()
    hub_manager.stop_all()


app = FastAPI(title="Chief Generation Hub API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

ensure_directories()
app.mount("/media/renders", StaticFiles(directory=str(RENDERS_DIR)), name="renders")
app.mount("/media/sfx", StaticFiles(directory=str(SFX_DIR)), name="sfx")
app.mount("/media/music", StaticFiles(directory=str(MUSIC_DIR)), name="music")

# Safe static mounts for embedded Chief Hub project apps & 3D renders
_SAFE_HUB_MOUNTS = [
    ("/hub-projects/status-app", HUB_PROJECTS_DIR / "status-app", "hub_status_app"),
    ("/hub-projects/live-drawing-game/frontend", HUB_PROJECTS_DIR / "live-drawing-game" / "frontend", "hub_doodledash_fe"),
    ("/hub-projects/gta-countdown", HUB_PROJECTS_DIR / "gta-countdown", "hub_gta_countdown"),
    ("/hub-projects/3d-studio-character", HUB_PROJECTS_DIR / "3d-studio-character", "hub_3d_character"),
    ("/hub-projects/titanic-blender/renders", HUB_PROJECTS_DIR / "titanic-blender" / "renders", "hub_titanic_renders"),
]
for _mount_path, _mount_dir, _mount_name in _SAFE_HUB_MOUNTS:
    if _mount_dir.exists():
        app.mount(_mount_path, StaticFiles(directory=str(_mount_dir)), name=_mount_name)


@app.websocket("/ws/telemetry")
async def ws_telemetry(ws: WebSocket) -> None:
    await telemetry.connect(ws)
    try:
        while True:
            # Keep connection alive & ignore optional client pings
            await ws.receive_text()
    except WebSocketDisconnect:
        telemetry.disconnect(ws)
    except Exception:
        telemetry.disconnect(ws)


@app.get("/api/health")
async def get_health() -> dict[str, Any]:
    ffmpeg_path = ""
    ffmpeg_ok = False
    try:
        ffmpeg_path = get_ffmpeg_exe()
        ffmpeg_ok = Path(ffmpeg_path).exists() or bool(shutil.which("ffmpeg"))
    except Exception:
        ffmpeg_ok = False

    music_files = sorted([p.name for p in MUSIC_DIR.glob("*") if p.is_file()])
    return {
        "status": "ok",
        "python_version": sys.version.split()[0],
        "ffmpeg_ok": ffmpeg_ok,
        "ffmpeg_path": ffmpeg_path,
        "sqlite_wal": True,
        "music_tracks": music_files,
        "models": [DEFAULT_GEMINI_MODEL, ALT_GEMINI_MODEL],
        "voices": ["en-US-AndrewNeural", "en-US-BrianNeural", "en-GB-RyanNeural"],
    }


@app.get("/api/state")
async def get_state() -> dict[str, Any]:
    return telemetry.get_snapshot()


@app.post("/api/hub/activate")
async def activate_hub() -> dict[str, Any]:
    return await hub_scheduler.activate()


@app.post("/api/hub/deactivate")
async def deactivate_hub() -> dict[str, Any]:
    return await hub_scheduler.deactivate()


@app.post("/api/triggers/idea")
async def trigger_idea() -> dict[str, Any]:
    return await hub_scheduler.trigger_idea_now()


@app.post("/api/triggers/judge")
async def trigger_judge() -> dict[str, Any]:
    winner = await hub_scheduler.trigger_judge_now()
    return {"winner": winner}


@app.get("/api/scripts")
async def api_list_scripts(
    search: str = Query(default=""),
    filter: str = Query(default="all"),
) -> list[dict[str, Any]]:
    return [s.model_dump() for s in list_scripts(search=search, status_filter=filter)]


@app.post("/api/scripts")
async def api_create_script(req: ScriptCreateRequest) -> dict[str, Any]:
    rec = create_script(
        title=req.title,
        contrarian_angle=req.contrarian_angle,
        hook_score=req.hook_score,
        scenes=req.scenes,
        source=req.source,
    )
    await telemetry.increment_scripts_created()
    await telemetry.broadcast("script_created", rec.model_dump())
    await telemetry.refresh_vault_metrics()
    return rec.model_dump()


@app.put("/api/scripts/{script_id}")
async def api_update_script(script_id: str, req: ScriptUpdateRequest) -> dict[str, Any]:
    updated = update_script(
        script_id=script_id,
        title=req.title,
        contrarian_angle=req.contrarian_angle,
        hook_score=req.hook_score,
        scenes=req.scenes,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Script not found")
    await telemetry.broadcast("script_updated", updated.model_dump())
    await telemetry.refresh_vault_metrics()
    return updated.model_dump()


@app.delete("/api/scripts/{script_id}")
async def api_delete_script(script_id: str) -> dict[str, bool]:
    ok = delete_script(script_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Script not found")
    await telemetry.broadcast("script_deleted", {"id": script_id})
    await telemetry.refresh_vault_metrics()
    return {"deleted": True}


@app.post("/api/scripts/{script_id}/render")
async def api_render_script(script_id: str) -> dict[str, Any]:
    script = get_script(script_id)
    if not script:
        raise HTTPException(status_code=404, detail="Script not found")
    await render_engine.enqueue(script_id, origin="MANUAL PLAY")
    return {"queued": True, "script_id": script_id, "queue": telemetry.get_queue_payload()}


@app.get("/api/renders")
async def api_list_renders() -> list[dict[str, Any]]:
    return [r.model_dump() for r in list_renders()]


@app.get("/api/renders/{render_id}/download")
async def api_download_render(render_id: str) -> FileResponse:
    rec = get_render(render_id)
    if not rec:
        raise HTTPException(status_code=404, detail="Render not found")
    filename = Path(rec.video_url).name
    mp4_path = RENDERS_DIR / filename
    if not mp4_path.exists():
        raise HTTPException(status_code=404, detail="MP4 file missing on disk")
    safe_title = "".join(c if c.isalnum() or c in " -_" else "_" for c in rec.title).strip() or render_id
    return FileResponse(
        path=str(mp4_path),
        media_type="video/mp4",
        filename=f"{safe_title}.mp4",
    )


@app.delete("/api/renders/{render_id}")
async def api_delete_render(render_id: str) -> dict[str, bool]:
    paths = delete_render_record(render_id)
    if not paths:
        raise HTTPException(status_code=404, detail="Render not found")
    video_name, thumb_name = paths
    for p in (RENDERS_DIR / video_name, RENDERS_DIR / thumb_name):
        if p.exists():
            try:
                p.unlink()
            except Exception:
                pass
    await telemetry.broadcast("render_deleted", {"id": render_id})
    await telemetry.refresh_vault_metrics()
    return {"deleted": True}


@app.get("/api/settings")
async def api_get_settings() -> dict[str, Any]:
    s = get_settings()
    music_files = sorted([p.name for p in MUSIC_DIR.glob("*") if p.is_file()])
    return {**s.model_dump(), "available_music": music_files}


@app.put("/api/settings")
async def api_update_settings(req: SettingsUpdateRequest) -> dict[str, Any]:
    updated = update_settings(req.model_dump(exclude_none=True))
    await telemetry.refresh_vault_metrics()
    music_files = sorted([p.name for p in MUSIC_DIR.glob("*") if p.is_file()])
    return {**updated.model_dump(), "available_music": music_files}


@app.post("/api/settings/music")
async def api_upload_music(file: UploadFile = File(...)) -> dict[str, Any]:
    ext = Path(file.filename or "track.wav").suffix.lower()
    if ext not in (".wav", ".mp3", ".m4a", ".ogg"):
        raise HTTPException(status_code=400, detail="Unsupported audio format. Use WAV, MP3, M4A, or OGG.")
    clean_name = "".join(c if c.isalnum() or c in "._-" else "_" for c in (file.filename or f"custom{ext}"))
    dest = MUSIC_DIR / clean_name
    content = await file.read()
    dest.write_bytes(content)
    updated = update_settings({"music_track": clean_name})
    await telemetry.refresh_vault_metrics()
    music_files = sorted([p.name for p in MUSIC_DIR.glob("*") if p.is_file()])
    return {**updated.model_dump(), "uploaded": clean_name, "available_music": music_files}


@app.get("/api/hub/projects")
async def api_hub_list_projects() -> list[dict[str, Any]]:
    return hub_manager.list_projects()


@app.get("/api/hub/projects/{project_id}/files")
async def api_hub_project_files(project_id: str) -> list[dict[str, Any]]:
    try:
        return hub_manager.list_project_files(project_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.get("/api/hub/projects/{project_id}/file")
async def api_hub_read_project_file(
    project_id: str,
    path: str = Query(...),
) -> dict[str, Any]:
    try:
        return hub_manager.read_project_file(project_id, path)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/hub/projects/{project_id}/start")
async def api_hub_start_project(project_id: str) -> dict[str, Any]:
    try:
        return hub_manager.start_project(project_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/hub/projects/{project_id}/stop")
async def api_hub_stop_project(project_id: str) -> dict[str, Any]:
    try:
        return hub_manager.stop_project(project_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.get("/api/hub/projects/{project_id}/logs")
async def api_hub_project_logs(project_id: str) -> dict[str, Any]:
    try:
        return {"logs": hub_manager.get_logs(project_id)}
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.post("/api/hub/projects/{project_id}/open-folder")
async def api_hub_open_folder(project_id: str) -> dict[str, str]:
    try:
        return hub_manager.open_folder(project_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


if FRONTEND_DIST_DIR.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIST_DIR), html=True), name="frontend")

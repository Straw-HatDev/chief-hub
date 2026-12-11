from __future__ import annotations

import asyncio
import base64
import math
import shutil
import subprocess
import time
import urllib.request
import uuid
from pathlib import Path
from typing import Any

from playwright.sync_api import sync_playwright

from backend.audio_engine import synthesize_and_master
from backend.config import RENDERS_DIR, TEMP_DIR, get_ffmpeg_exe
from backend.database import (
    create_render_record,
    get_script,
    update_script_status,
)
from backend.models import RenderRecord
from backend.telemetry import telemetry


def _resolve_render_stage_url() -> str:
    for url in ("http://127.0.0.1:5173/?mode=render", "http://127.0.0.1:8000/?mode=render"):
        try:
            with urllib.request.urlopen(url, timeout=1.5) as resp:
                if resp.status == 200:
                    return url
        except Exception:
            continue
    return "http://127.0.0.1:5173/?mode=render"


def _render_video_sync(
    timeline: dict[str, Any],
    master_wav: Path,
    output_mp4: Path,
    thumb_png: Path,
    script_title: str,
) -> int:
    ffmpeg = get_ffmpeg_exe()
    stage_url = _resolve_render_stage_url()
    total_ms = float(timeline["total_duration_ms"])
    fps = 30
    total_frames = max(30, int(math.ceil((total_ms / 1000.0) * fps)))
    scenes = timeline.get("scenes", [])
    hud_count = sum(1 for sc in scenes if sc.get("ui_card"))

    # Pick thumbnail timestamp from first scene with ui_card midpoint, else 35% of video
    thumb_ms = total_ms * 0.35
    for sc in timeline.get("scenes", []):
        if sc.get("ui_card"):
            thumb_ms = (float(sc["start_ms"]) + float(sc["end_ms"])) * 0.52
            break
    thumb_sec = max(0.2, min((total_ms / 1000.0) - 0.1, thumb_ms / 1000.0))

    ffmpeg_cmd = [
        ffmpeg,
        "-y",
        "-loglevel",
        "error",
        "-f",
        "image2pipe",
        "-vcodec",
        "mjpeg",
        "-r",
        str(fps),
        "-i",
        "-",
        "-i",
        str(master_wav),
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-crf",
        "18",
        "-preset",
        "fast",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-shortest",
        "-movflags",
        "+faststart",
        str(output_mp4),
    ]

    ffmpeg_proc: subprocess.Popen[bytes] | None = None
    err_log_path = output_mp4.with_suffix(".ffmpeg.log")
    err_log_file = None

    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            args=[
                "--disable-dev-shm-usage",
                "--no-sandbox",
                "--disable-gpu-sandbox",
                "--renderer-process-limit=1",
                "--js-flags=--max-old-space-size=256",
            ],
        )
        try:
            context = browser.new_context(
                viewport={"width": 1080, "height": 1920},
                device_scale_factor=1,
            )
            page = context.new_page()
            page.goto(stage_url, wait_until="networkidle", timeout=30000)
            page.wait_for_function("() => window.__renderStageReady === true", timeout=20000)
            page.evaluate("payload => window.__loadRenderPayload(payload)", timeline)

            err_log_file = open(err_log_path, "wb")
            ffmpeg_proc = subprocess.Popen(
                ffmpeg_cmd,
                stdin=subprocess.PIPE,
                stdout=subprocess.DEVNULL,
                stderr=err_log_file,
            )
            assert ffmpeg_proc.stdin is not None

            telemetry.set_agent_state_threadsafe(
                "motion_engine",
                "RENDERING",
                f"Rigging {len(scenes)} scenes & {hud_count} HUD cards ({total_frames} frames)",
                activity=0.55,
                sub_stage_updates={
                    "Rig Animator": {"status": "DONE", "detail": f"{len(scenes)} scenes rigged", "progress": 1.0},
                    "HUD Compositor": {"status": "DONE", "detail": f"{hud_count} HUD cards ready", "progress": 1.0},
                    "Frame Pipeliner": {"status": "ACTIVE", "detail": f"0/{total_frames} frames (0%)", "progress": 0.0},
                },
                metrics_patch={
                    "frame_current": 0,
                    "frame_total": total_frames,
                    "percent": 0,
                    "script_title": script_title,
                },
            )

            for frame_idx in range(total_frames):
                time_ms = (frame_idx / float(fps)) * 1000.0
                data_url = page.evaluate("t => window.__renderFrameJpeg(t)", time_ms)
                jpeg_bytes = base64.b64decode(data_url.split(",", 1)[1])
                ffmpeg_proc.stdin.write(jpeg_bytes)

                if frame_idx % 15 == 0 or frame_idx == total_frames - 1:
                    frac = (frame_idx + 1) / float(total_frames)
                    pct = int(frac * 100)
                    telemetry.set_agent_state_threadsafe(
                        "motion_engine",
                        "RENDERING",
                        f"Frame {frame_idx + 1}/{total_frames} — {pct}% ({script_title[:18]})",
                        activity=0.5 + 0.5 * frac,
                        sub_stage_updates={
                            "Frame Pipeliner": {
                                "status": "ACTIVE",
                                "detail": f"Frame {frame_idx + 1}/{total_frames} ({pct}%)",
                                "progress": frac,
                            },
                        },
                        metrics_patch={
                            "frame_current": frame_idx + 1,
                            "frame_total": total_frames,
                            "percent": pct,
                            "script_title": script_title,
                        },
                    )

            ffmpeg_proc.stdin.close()
            rc = ffmpeg_proc.wait()
            if err_log_file:
                err_log_file.close()
                err_log_file = None
            if rc != 0:
                err_tail = err_log_path.read_text(encoding="utf-8", errors="replace")[-500:] if err_log_path.exists() else ""
                raise RuntimeError(f"FFmpeg encode failed (rc={rc}): {err_tail}")
        finally:
            if err_log_file:
                try:
                    err_log_file.close()
                except Exception:
                    pass
            if err_log_path.exists():
                try:
                    err_log_path.unlink()
                except Exception:
                    pass
            if ffmpeg_proc and ffmpeg_proc.poll() is None:
                try:
                    ffmpeg_proc.kill()
                except Exception:
                    pass
            browser.close()

    # Extract crisp 9:16 cover thumbnail
    thumb_res = subprocess.run(
        [
            ffmpeg,
            "-y",
            "-ss",
            f"{thumb_sec:.3f}",
            "-i",
            str(output_mp4),
            "-frames:v",
            "1",
            str(thumb_png),
        ],
        capture_output=True,
        text=True,
    )
    if thumb_res.returncode != 0 or not thumb_png.exists():
        raise RuntimeError(f"Thumbnail extraction failed: {thumb_res.stderr[-300:]}")
    return total_frames


class RenderEngine:
    def __init__(self) -> None:
        self.queue: asyncio.Queue[tuple[str, str]] = asyncio.Queue()
        self._worker_task: asyncio.Task[None] | None = None
        self._active_script_id: str | None = None

    def start_worker(self) -> None:
        if self._worker_task is None or self._worker_task.done():
            self._worker_task = asyncio.create_task(self._worker_loop())

    async def stop_worker(self) -> None:
        if self._worker_task and not self._worker_task.done():
            self._worker_task.cancel()
            try:
                await self._worker_task
            except asyncio.CancelledError:
                pass

    async def _sync_queue_telemetry(self) -> None:
        active_count = 1 if self._active_script_id else 0
        pending_count = self.queue.qsize()
        await telemetry.update_queue_status(active_count, pending_count, self._active_script_id)

    async def enqueue(self, script_id: str, origin: str = "MANUAL PLAY") -> None:
        script = get_script(script_id)
        if not script:
            raise ValueError(f"Script {script_id} not found")
        update_script_status(script_id, "queued")
        updated = get_script(script_id)
        if updated:
            await telemetry.broadcast("script_updated", updated.model_dump())

        await self.queue.put((script_id, origin))
        await self._sync_queue_telemetry()
        await telemetry.refresh_vault_metrics()

    async def _worker_loop(self) -> None:
        while True:
            script_id, origin = await self.queue.get()
            self._active_script_id = script_id
            await self._sync_queue_telemetry()
            try:
                await self._process_job(script_id, origin)
            except Exception as exc:
                await telemetry.set_agent_state(
                    "motion_engine",
                    "ERROR",
                    f"Render failed: {str(exc)[:80]}",
                    activity=0.2,
                    log_level="ERROR",
                    sub_stage_updates={
                        "Frame Pipeliner": {"status": "ERROR", "detail": str(exc)[:40]},
                    },
                )
                update_script_status(script_id, "unbuilt")
                updated = get_script(script_id)
                if updated:
                    await telemetry.broadcast("script_updated", updated.model_dump())
                await telemetry.refresh_vault_metrics()
            finally:
                self._active_script_id = None
                self.queue.task_done()
                await self._sync_queue_telemetry()

    async def _process_job(self, script_id: str, origin: str) -> RenderRecord:
        t0 = time.perf_counter()
        script = get_script(script_id)
        if not script:
            raise ValueError(f"Script {script_id} disappeared before render")

        update_script_status(script_id, "rendering")
        refreshed = get_script(script_id)
        if refreshed:
            await telemetry.broadcast("script_updated", refreshed.model_dump())
        await telemetry.refresh_vault_metrics()

        if origin == "MANUAL PLAY":
            await telemetry.set_agent_state(
                "script_vault",
                "FIRING",
                f"Manual Play dispatch: '{script.title[:22]}'",
                activity=0.9,
                log_level="INFO",
                sub_stage_updates={
                    "Dispatch Bus": {"status": "ACTIVE", "detail": f"Manual: {script.title[:18]}", "progress": 0.6},
                },
            )
            await telemetry.emit_pulse(
                "script_vault",
                "voice_sfx",
                label=f"MANUAL PLAY: {script.title[:22]}",
                particles=14,
            )
            await telemetry.set_agent_state(
                "script_vault",
                "COMPLETE",
                f"Dispatched '{script.title[:22]}' to Voice & SFX",
                activity=0.7,
                latency_ms=max(1, int((time.perf_counter() - t0) * 1000)),
                sub_stage_updates={
                    "Dispatch Bus": {"status": "DONE", "detail": f"Manual: {script.title[:18]}", "progress": 1.0},
                },
            )

        render_id = f"rnd-{uuid.uuid4().hex[:10]}"
        work_dir = TEMP_DIR / render_id
        video_filename = f"{render_id}.mp4"
        thumb_filename = f"{render_id}.png"
        output_mp4 = RENDERS_DIR / video_filename
        thumb_png = RENDERS_DIR / thumb_filename

        try:
            # Stage 1: Voice & SFX Mastering (#F59E0B)
            t_audio = time.perf_counter()
            master_wav, timeline = await synthesize_and_master(script, work_dir)
            word_count = int(timeline.get("word_count", 0))
            sfx_count = int(timeline.get("sfx_count", 0))
            music_track = str(timeline.get("music_track", "default_bed.wav"))
            await telemetry.set_agent_state(
                "voice_sfx",
                "COMPLETE",
                f"Mastered {timeline['duration_sec']}s audio (-14 LUFS)",
                activity=0.8,
                latency_ms=int((time.perf_counter() - t_audio) * 1000),
                log_level="INFO",
                sub_stage_updates={
                    "Word Aligner": {"status": "DONE", "detail": f"{word_count} words aligned", "progress": 1.0},
                    "SFX Mixer": {"status": "DONE", "detail": f"{sfx_count} SFX + {music_track}", "progress": 1.0},
                    "Audio Master": {"status": "DONE", "detail": f"-14 LUFS · {timeline['duration_sec']}s", "progress": 1.0},
                },
                metrics_patch={"duration_sec": timeline["duration_sec"]},
            )

            # Stage 2: Voice & SFX -> 2D Motion Engine (#F59E0B -> #F43F5E)
            await telemetry.emit_pulse(
                "voice_sfx",
                "motion_engine",
                label=f"1080×1920 @ 30fps ({timeline['duration_sec']}s)",
                particles=16,
            )
            t_vid = time.perf_counter()
            est_frames = max(30, int(math.ceil((float(timeline["total_duration_ms"]) / 1000.0) * 30)))
            await telemetry.set_agent_state(
                "motion_engine",
                "RENDERING",
                f"Launching headless Chromium stage ({est_frames} frames)...",
                activity=0.6,
                log_level="INFO",
                sub_stage_updates={
                    "Rig Animator": {"status": "ACTIVE", "detail": f"{len(script.scenes)} scenes", "progress": 0.4},
                    "HUD Compositor": {"status": "STANDBY", "detail": "Pending stage", "progress": None},
                    "Frame Pipeliner": {"status": "STANDBY", "detail": f"0/{est_frames} frames", "progress": 0.0},
                },
                metrics_patch={
                    "frame_current": 0,
                    "frame_total": est_frames,
                    "percent": 0,
                    "script_title": script.title,
                },
            )

            total_frames = await asyncio.to_thread(
                _render_video_sync,
                timeline,
                master_wav,
                output_mp4,
                thumb_png,
                script.title,
            )

            await telemetry.set_agent_state(
                "motion_engine",
                "COMPLETE",
                f"Encoded {timeline['duration_sec']}s 1080×1920 H.264",
                activity=0.85,
                latency_ms=int((time.perf_counter() - t_vid) * 1000),
                log_level="INFO",
                sub_stage_updates={
                    "Rig Animator": {"status": "DONE", "detail": f"{len(script.scenes)} scenes complete", "progress": 1.0},
                    "HUD Compositor": {"status": "DONE", "detail": "HUD overlay burned", "progress": 1.0},
                    "Frame Pipeliner": {"status": "DONE", "detail": f"{total_frames}/{total_frames} frames (100%)", "progress": 1.0},
                },
                metrics_patch={
                    "frame_current": total_frames,
                    "frame_total": total_frames,
                    "percent": 100,
                    "script_title": script.title,
                },
            )

            # Stage 3: 2D Motion Engine -> Completed Renders Vault (#F43F5E -> #10B981)
            t_archive = time.perf_counter()
            await telemetry.emit_pulse(
                "motion_engine",
                "renders_vault",
                label=f"Archiving {video_filename}",
                particles=14,
            )
            await telemetry.set_agent_state(
                "renders_vault",
                "FIRING",
                f"Archiving thumbnail & MP4 '{script.title[:22]}'",
                activity=0.9,
                log_level="INFO",
                sub_stage_updates={
                    "Thumbnailer": {"status": "DONE", "detail": thumb_filename, "progress": 1.0},
                    "MP4 Archiver": {"status": "ACTIVE", "detail": video_filename, "progress": 0.75},
                    "Gallery Stream": {"status": "STANDBY", "detail": "Indexing record", "progress": None},
                },
            )

            file_size = output_mp4.stat().st_size if output_mp4.exists() else 0
            rec = create_render_record(
                render_id=render_id,
                script_id=script.id,
                title=script.title,
                origin=origin,
                duration_sec=float(timeline["duration_sec"]),
                video_filename=video_filename,
                thumb_filename=thumb_filename,
                file_size_bytes=file_size,
                timeline=timeline,
            )

            update_script_status(script.id, "built")
            built_script = get_script(script.id)
            if built_script:
                await telemetry.broadcast("script_updated", built_script.model_dump())

            await telemetry.increment_videos_rendered()
            await telemetry.broadcast("render_completed", rec.model_dump())
            size_mb = round(file_size / (1024 * 1024), 2)
            archive_ms = max(1, int((time.perf_counter() - t_archive) * 1000))
            total_pipeline_ms = max(1, int((time.perf_counter() - t0) * 1000))
            await telemetry.set_agent_state(
                "renders_vault",
                "COMPLETE",
                f"Ready: {rec.title} ({size_mb} MB)",
                activity=0.75,
                latency_ms=archive_ms,
                log_level="INFO",
                sub_stage_updates={
                    "Thumbnailer": {"status": "DONE", "detail": "9:16 PNG ready", "progress": 1.0},
                    "MP4 Archiver": {"status": "DONE", "detail": f"{size_mb} MB H.264", "progress": 1.0},
                    "Gallery Stream": {"status": "DONE", "detail": rec.title[:24], "progress": 1.0},
                },
                metrics_patch={"total_pipeline_ms": total_pipeline_ms},
            )
            await telemetry.refresh_vault_metrics()
            return rec
        finally:
            shutil.rmtree(work_dir, ignore_errors=True)


render_engine = RenderEngine()

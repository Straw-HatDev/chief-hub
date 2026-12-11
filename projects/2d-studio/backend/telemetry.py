from __future__ import annotations

import asyncio
import time
from collections import deque
from typing import Any, Literal, Optional
from fastapi import WebSocket

from backend.config import AGENT_MAP, IDEA_BATCH_SIZE, IDEA_INTERVAL_SEC, JUDGE_INTERVAL_SEC
from backend.database import (
    append_agent_log,
    get_settings,
    get_vault_metrics,
    init_empty_agent_states,
    utc_now_iso,
)


class TelemetryManager:
    def __init__(self) -> None:
        self.clients: set[WebSocket] = set()
        self.agents: dict[str, dict[str, Any]] = {}
        self.loop: Optional[asyncio.AbstractEventLoop] = None

        # Session state (strictly reset to 0 on deactivation)
        self.active: bool = False
        self.activated_at: Optional[float] = None
        self.uptime_seconds: int = 0
        self.total_tokens: int = 0
        self.prompt_tokens: int = 0
        self.completion_tokens: int = 0
        self.idea_tokens: int = 0
        self.judge_tokens: int = 0
        self.usage_mode: Literal["GEMINI", "FALLBACK", "MIXED"] = "FALLBACK"
        self._saw_gemini: bool = False
        self._saw_fallback: bool = False
        self.scripts_created: int = 0
        self.videos_rendered: int = 0

        # Timers
        self.next_script_sec: int = IDEA_INTERVAL_SEC
        self.next_judge_sec: int = JUDGE_INTERVAL_SEC

        # Queue info
        self.queue_active: int = 0
        self.queue_pending: int = 0
        self.current_script_id: Optional[str] = None

    def initialize(self) -> None:
        self.agents = init_empty_agent_states()

    def attach_loop(self, loop: asyncio.AbstractEventLoop) -> None:
        self.loop = loop

    async def connect(self, ws: WebSocket) -> None:
        await ws.accept()
        self.clients.add(ws)
        await ws.send_json({"type": "snapshot", "data": self.get_snapshot()})

    def disconnect(self, ws: WebSocket) -> None:
        self.clients.discard(ws)

    async def broadcast(self, event_type: str, data: Any) -> None:
        if not self.clients:
            return
        payload = {"type": event_type, "data": data}
        dead: list[WebSocket] = []
        for client in list(self.clients):
            try:
                await client.send_json(payload)
            except Exception:
                dead.append(client)
        for d in dead:
            self.clients.discard(d)

    def broadcast_threadsafe(self, event_type: str, data: Any) -> None:
        if self.loop and not self.loop.is_closed():
            asyncio.run_coroutine_threadsafe(self.broadcast(event_type, data), self.loop)

    def get_session_payload(self) -> dict[str, Any]:
        uptime = int(time.time() - self.activated_at) if (self.active and self.activated_at) else 0
        self.uptime_seconds = uptime
        return {
            "active": self.active,
            "uptime_seconds": uptime,
            "total_tokens": self.total_tokens,
            "prompt_tokens": self.prompt_tokens,
            "completion_tokens": self.completion_tokens,
            "idea_tokens": self.idea_tokens,
            "judge_tokens": self.judge_tokens,
            "usage_mode": self.usage_mode,
            "scripts_created": self.scripts_created,
            "videos_rendered": self.videos_rendered,
        }

    def get_timers_payload(self) -> dict[str, Any]:
        return {
            "next_script_sec": self.next_script_sec,
            "next_script_total": IDEA_INTERVAL_SEC,
            "next_judge_sec": self.next_judge_sec,
            "next_judge_total": JUDGE_INTERVAL_SEC,
            "idea_batch_size": IDEA_BATCH_SIZE,
        }

    def get_queue_payload(self) -> dict[str, Any]:
        return {
            "active": self.queue_active,
            "pending": self.queue_pending,
            "current_script_id": self.current_script_id,
        }

    def get_snapshot(self) -> dict[str, Any]:
        return {
            "agents": list(self.agents.values()),
            "session": self.get_session_payload(),
            "timers": self.get_timers_payload(),
            "queue": self.get_queue_payload(),
        }

    async def set_agent_state(
        self,
        agent_id: str,
        status: Literal["STANDBY", "FIRING", "RENDERING", "COMPLETE", "ERROR"],
        telemetry: str,
        activity: float = 0.85,
        latency_ms: Optional[int] = None,
        log_level: Optional[str] = None,
        sub_stage_updates: Optional[dict[str, dict[str, Any]]] = None,
        metrics_patch: Optional[dict[str, Any]] = None,
    ) -> None:
        agent = self.agents.get(agent_id)
        if not agent:
            return
        agent["status"] = status
        agent["telemetry"] = telemetry
        if status in ("COMPLETE", "FIRING", "RENDERING"):
            agent["last_run"] = utc_now_iso()
        if latency_ms is not None:
            agent["latency_ms"] = latency_ms

        if sub_stage_updates:
            stages = agent.get("sub_stages", [])
            for st in stages:
                patch = sub_stage_updates.get(st["name"])
                if patch:
                    if "status" in patch:
                        st["status"] = patch["status"]
                    if "detail" in patch:
                        st["detail"] = patch["detail"]
                    if "progress" in patch:
                        st["progress"] = patch["progress"]

        if metrics_patch:
            metrics = agent.setdefault("metrics", {})
            metrics.update(metrics_patch)

        spark = deque(agent["sparkline"], maxlen=20)
        spark.append(max(0.05, min(1.0, float(activity))))
        agent["sparkline"] = list(spark)

        if log_level:
            log_entry = append_agent_log(agent_id, log_level, telemetry)
            agent["logs"] = [log_entry, *agent["logs"]][:12]

        await self.broadcast("agent_update", agent)

    def set_agent_state_threadsafe(
        self,
        agent_id: str,
        status: Literal["STANDBY", "FIRING", "RENDERING", "COMPLETE", "ERROR"],
        telemetry: str,
        activity: float = 0.85,
        latency_ms: Optional[int] = None,
        log_level: Optional[str] = None,
        sub_stage_updates: Optional[dict[str, dict[str, Any]]] = None,
        metrics_patch: Optional[dict[str, Any]] = None,
    ) -> None:
        if self.loop and not self.loop.is_closed():
            asyncio.run_coroutine_threadsafe(
                self.set_agent_state(
                    agent_id,
                    status,
                    telemetry,
                    activity,
                    latency_ms,
                    log_level,
                    sub_stage_updates,
                    metrics_patch,
                ),
                self.loop,
            )

    async def refresh_vault_metrics(self, broadcast: bool = True) -> None:
        vault = get_vault_metrics()
        settings = get_settings()

        sv = self.agents.get("script_vault")
        if sv:
            sv.setdefault("metrics", {}).update(
                {
                    "total": vault["scripts_total"],
                    "unbuilt": vault["scripts_unbuilt"],
                    "queued": vault["scripts_queued"],
                    "rendering": vault["scripts_rendering"],
                    "built": vault["scripts_built"],
                    "auto_picked": vault["scripts_auto_picked"],
                }
            )
            for st in sv.get("sub_stages", []):
                if st["name"] == "Schema Validator":
                    st["detail"] = f"{vault['scripts_total']} scripts indexed"
                elif st["name"] == "SQLite Indexer":
                    st["detail"] = f"{vault['scripts_unbuilt']} unbuilt · {vault['scripts_built']} built"
                elif st["name"] == "Dispatch Bus":
                    in_flight = vault["scripts_queued"] + vault["scripts_rendering"]
                    st["detail"] = f"{in_flight} in queue" if in_flight else "Dispatch ready"
            if broadcast:
                await self.broadcast("agent_update", sv)

        rv = self.agents.get("renders_vault")
        if rv:
            latest = vault["latest_render"]
            rv.setdefault("metrics", {}).update(
                {
                    "total_renders": vault["renders_total"],
                    "latest_id": latest["id"] if latest else None,
                    "latest_title": latest["title"] if latest else None,
                    "latest_origin": latest["origin"] if latest else None,
                    "latest_duration_sec": latest["duration_sec"] if latest else None,
                    "latest_size_mb": round(latest["file_size_bytes"] / (1024 * 1024), 2)
                    if latest
                    else None,
                }
            )
            for st in rv.get("sub_stages", []):
                if st["name"] == "MP4 Archiver":
                    st["detail"] = f"{vault['renders_total']} MP4s archived"
                elif st["name"] == "Gallery Stream":
                    st["detail"] = latest["title"] if latest else "No renders yet"
            if broadcast:
                await self.broadcast("agent_update", rv)

        vs = self.agents.get("voice_sfx")
        if vs:
            vs.setdefault("metrics", {}).update(
                {
                    "voice": settings.tts_voice,
                    "rate": settings.tts_rate,
                    "music_track": settings.music_track,
                }
            )
            if broadcast:
                await self.broadcast("agent_update", vs)

    async def emit_pulse(
        self,
        from_agent: str,
        to_agent: str,
        label: str = "",
        particles: int = 10,
    ) -> None:
        src = AGENT_MAP.get(from_agent)
        dst = AGENT_MAP.get(to_agent)
        if not src or not dst:
            return
        await self.broadcast(
            "pulse",
            {
                "from_agent": from_agent,
                "to_agent": to_agent,
                "from_color": src["color"],
                "to_color": dst["color"],
                "label": label,
                "particles": particles,
                "ts": time.time(),
            },
        )

    async def record_usage(
        self,
        agent_id: Literal["idea_generator", "judge_selector"],
        prompt_tokens: int,
        completion_tokens: int,
        is_fallback: bool,
    ) -> None:
        total = max(0, int(prompt_tokens)) + max(0, int(completion_tokens))
        self.prompt_tokens += max(0, int(prompt_tokens))
        self.completion_tokens += max(0, int(completion_tokens))
        self.total_tokens += total
        if agent_id == "idea_generator":
            self.idea_tokens += total
        else:
            self.judge_tokens += total

        if is_fallback:
            self._saw_fallback = True
        else:
            self._saw_gemini = True

        if self._saw_gemini and self._saw_fallback:
            self.usage_mode = "MIXED"
        elif self._saw_gemini:
            self.usage_mode = "GEMINI"
        else:
            self.usage_mode = "FALLBACK"

        await self.broadcast("session_update", self.get_session_payload())

    async def increment_scripts_created(self) -> None:
        self.scripts_created += 1
        await self.broadcast("session_update", self.get_session_payload())

    async def increment_videos_rendered(self) -> None:
        self.videos_rendered += 1
        await self.broadcast("session_update", self.get_session_payload())

    async def update_queue_status(
        self, active: int, pending: int, current_script_id: Optional[str] = None
    ) -> None:
        self.queue_active = active
        self.queue_pending = pending
        self.current_script_id = current_script_id
        await self.broadcast("queue_update", self.get_queue_payload())

    async def activate_session(self) -> dict[str, Any]:
        if not self.active:
            self.active = True
            self.activated_at = time.time()
            self.uptime_seconds = 0
        payload = self.get_session_payload()
        await self.broadcast("session_update", payload)
        await self.broadcast("timer_tick", {**self.get_timers_payload(), "uptime_seconds": 0})
        return payload

    async def hard_reset_session(self) -> dict[str, Any]:
        self.active = False
        self.activated_at = None
        self.uptime_seconds = 0
        self.total_tokens = 0
        self.prompt_tokens = 0
        self.completion_tokens = 0
        self.idea_tokens = 0
        self.judge_tokens = 0
        self.usage_mode = "FALLBACK"
        self._saw_gemini = False
        self._saw_fallback = False
        self.scripts_created = 0
        self.videos_rendered = 0
        self.next_script_sec = IDEA_INTERVAL_SEC
        self.next_judge_sec = JUDGE_INTERVAL_SEC

        payload = self.get_session_payload()
        await self.broadcast("session_reset", payload)
        await self.broadcast("timer_tick", {**self.get_timers_payload(), "uptime_seconds": 0})
        return payload


telemetry = TelemetryManager()

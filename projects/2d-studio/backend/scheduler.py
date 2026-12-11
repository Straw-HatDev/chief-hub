from __future__ import annotations

import asyncio
from typing import Any, Optional

from backend.config import IDEA_BATCH_SIZE, IDEA_INTERVAL_SEC, JUDGE_INTERVAL_SEC
from backend.idea_generator import generate_contrarian_batch
from backend.judge_agent import evaluate_and_dispatch_best_of_3
from backend.models import ScriptRecord
from backend.telemetry import telemetry


class HubScheduler:
    def __init__(self) -> None:
        self._tick_task: Optional[asyncio.Task[None]] = None
        self._scheduled_task: Optional[asyncio.Task[None]] = None
        # Shared pipeline lock guarantees the 3-script batch completes before the Judge runs
        self._pipeline_lock = asyncio.Lock()

    def start(self) -> None:
        if self._tick_task is None or self._tick_task.done():
            self._tick_task = asyncio.create_task(self._loop())

    async def stop(self) -> None:
        if self._scheduled_task and not self._scheduled_task.done():
            self._scheduled_task.cancel()
            try:
                await self._scheduled_task
            except asyncio.CancelledError:
                pass
        if self._tick_task and not self._tick_task.done():
            self._tick_task.cancel()
            try:
                await self._tick_task
            except asyncio.CancelledError:
                pass

    async def activate(self) -> dict:
        session = await telemetry.activate_session()
        await telemetry.set_agent_state(
            "idea_generator",
            "STANDBY",
            "Armed — 5m 3-script batch cycle active",
            activity=0.35,
            log_level="INFO",
        )
        await telemetry.set_agent_state(
            "judge_selector",
            "STANDBY",
            "Armed — 5m Best-of-3 auto-build active",
            activity=0.35,
            log_level="INFO",
        )
        return session

    async def deactivate(self) -> dict:
        session = await telemetry.hard_reset_session()
        for aid in ("idea_generator", "script_vault", "judge_selector"):
            await telemetry.set_agent_state(
                aid,
                "STANDBY",
                "Hub in STANDBY — awaiting activation",
                activity=0.1,
            )
        await telemetry.refresh_vault_metrics()
        return session

    async def _broadcast_timers(self) -> None:
        await telemetry.broadcast(
            "timer_tick",
            {
                **telemetry.get_timers_payload(),
                "uptime_seconds": telemetry.get_session_payload()["uptime_seconds"],
            },
        )

    async def trigger_idea_now(self) -> dict[str, Any]:
        async with self._pipeline_lock:
            records = await generate_contrarian_batch(IDEA_BATCH_SIZE)
            telemetry.next_script_sec = IDEA_INTERVAL_SEC
            await self._broadcast_timers()
            return {
                "count": len(records),
                "scripts": [r.model_dump() for r in records],
                "latest": records[-1].model_dump() if records else None,
            }

    async def trigger_judge_now(self) -> dict | None:
        async with self._pipeline_lock:
            winner = await evaluate_and_dispatch_best_of_3()
            telemetry.next_judge_sec = JUDGE_INTERVAL_SEC
            await self._broadcast_timers()
            return winner.model_dump() if winner else None

    async def run_scheduled_cycle(self, run_idea: bool, run_judge: bool) -> None:
        async with self._pipeline_lock:
            batch_records: Optional[list[ScriptRecord]] = None
            if run_idea:
                batch_records = await generate_contrarian_batch(IDEA_BATCH_SIZE)
                telemetry.next_script_sec = IDEA_INTERVAL_SEC
            if run_judge:
                await evaluate_and_dispatch_best_of_3(
                    candidates=batch_records if batch_records else None
                )
                telemetry.next_judge_sec = JUDGE_INTERVAL_SEC
            # Keep both 5m timers locked together when both fired on the same cycle
            if run_idea and run_judge:
                telemetry.next_script_sec = IDEA_INTERVAL_SEC
                telemetry.next_judge_sec = JUDGE_INTERVAL_SEC
            await self._broadcast_timers()

    async def _loop(self) -> None:
        while True:
            await asyncio.sleep(1.0)
            if not telemetry.active:
                continue

            # Pause countdown while a scheduled cycle is executing so paired 5m timers never drift
            if self._scheduled_task is not None and not self._scheduled_task.done():
                await self._broadcast_timers()
                continue

            telemetry.next_script_sec = max(0, telemetry.next_script_sec - 1)
            telemetry.next_judge_sec = max(0, telemetry.next_judge_sec - 1)

            idea_due = telemetry.next_script_sec == 0
            judge_due = telemetry.next_judge_sec == 0

            if idea_due or judge_due:
                self._scheduled_task = asyncio.create_task(
                    self.run_scheduled_cycle(run_idea=idea_due, run_judge=judge_due)
                )

            await self._broadcast_timers()


hub_scheduler = HubScheduler()

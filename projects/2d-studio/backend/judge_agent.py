from __future__ import annotations

import asyncio
import time
from typing import Optional

from google import genai
from google.genai import types

from backend.config import DEFAULT_GEMINI_MODEL, IDEA_BATCH_SIZE
from backend.database import (
    get_recent_unbuilt_scripts,
    get_settings,
    mark_script_auto_picked,
)
from backend.idea_generator import generate_contrarian_batch
from backend.models import JudgeDecisionSchema, ScriptRecord
from backend.render_engine import render_engine
from backend.telemetry import telemetry


def _deterministic_score(script: ScriptRecord) -> tuple[int, int, int, str]:
    hook = script.hook_score
    first_nar = script.scenes[0].narration.lower() if script.scenes else ""
    contrarian_hits = sum(
        1
        for kw in ("silence", "quiet", "crowd", "trap", "leverage", "nobody", "stop", "never", "secret")
        if kw in first_nar or kw in script.contrarian_angle.lower()
    )
    contrarian_score = min(98, 76 + contrarian_hits * 5)

    card_count = sum(1 for s in script.scenes if s.ui_card is not None)
    sfx_count = sum(1 for s in script.scenes if s.sfx != "none")
    visual_score = min(99, 70 + card_count * 7 + sfx_count * 3)

    rationale = (
        f"Strongest combined edge (Hook {hook}, Contrarian {contrarian_score}, Visual {visual_score}) "
        f"with {card_count} HUD cards and {len(script.scenes)} punchy scenes."
    )
    return hook, contrarian_score, visual_score, rationale


async def evaluate_and_dispatch_best_of_3(
    candidates: Optional[list[ScriptRecord]] = None,
) -> Optional[ScriptRecord]:
    t0 = time.perf_counter()
    await telemetry.set_agent_state(
        "judge_selector",
        "FIRING",
        "Pulling last 3 unbuilt scripts..." if not candidates else f"Evaluating {len(candidates)} fresh batch scripts...",
        activity=0.85,
        log_level="INFO",
        sub_stage_updates={
            "Curiosity Scorer": {
                "status": "ACTIVE",
                "detail": "Scoring 3-script batch" if candidates else "Fetching last 3 unbuilt",
                "progress": 0.25,
            },
            "Edge Evaluator": {"status": "STANDBY", "detail": "Awaiting candidates", "progress": None},
            "Auto-Dispatcher": {"status": "STANDBY", "detail": "Awaiting winner", "progress": None},
        },
    )

    if not candidates:
        candidates = get_recent_unbuilt_scripts(limit=3)
    if not candidates:
        await telemetry.set_agent_state(
            "judge_selector",
            "FIRING",
            "Vault empty — generating 3-script batch...",
            activity=0.7,
            log_level="INFO",
            sub_stage_updates={
                "Curiosity Scorer": {"status": "ACTIVE", "detail": "Vault empty -> 3x batch", "progress": 0.15},
            },
        )
        candidates = await generate_contrarian_batch(IDEA_BATCH_SIZE)

    await telemetry.emit_pulse(
        "script_vault",
        "judge_selector",
        label=f"Scoring {len(candidates)} scripts",
        particles=12,
    )

    scored_candidates = []
    for c in candidates:
        h, ctr, vis, rat = _deterministic_score(c)
        total = round(h * 0.4 + ctr * 0.35 + vis * 0.25, 1)
        scored_candidates.append(
            {
                "id": c.id,
                "title": c.title,
                "hook_score": h,
                "contrarian_score": ctr,
                "visual_score": vis,
                "total": total,
                "rationale": rat,
                "winner": False,
            }
        )

    top_hook = max((sc["hook_score"] for sc in scored_candidates), default=0)
    await telemetry.set_agent_state(
        "judge_selector",
        "FIRING",
        f"Evaluating {len(candidates)} candidates (top hook {top_hook})...",
        activity=0.9,
        sub_stage_updates={
            "Curiosity Scorer": {"status": "DONE", "detail": f"{len(candidates)} hooks · max {top_hook}/100", "progress": 1.0},
            "Edge Evaluator": {"status": "ACTIVE", "detail": "Ranking contrarian edge", "progress": 0.6},
        },
        metrics_patch={
            "candidates_count": len(candidates),
            "candidate_scores": scored_candidates,
        },
    )

    settings = get_settings()
    api_key = settings.gemini_api_key.strip()
    model_name = settings.gemini_model or DEFAULT_GEMINI_MODEL

    winner: Optional[ScriptRecord] = None
    rationale = ""
    prompt_tokens = 0
    completion_tokens = 0
    is_fallback = True

    if api_key and len(candidates) > 1:
        try:
            summary_lines = []
            for c in candidates:
                hook_line = c.scenes[0].narration if c.scenes else ""
                summary_lines.append(
                    f"- ID: {c.id} | Title: {c.title} | Angle: {c.contrarian_angle} | Hook: {hook_line} | Scenes: {len(c.scenes)}"
                )
            prompt = (
                "You are the Chief Judge for viral 9:16 contrarian self-improvement Shorts.\n"
                "Evaluate these candidate scripts on Hook Curiosity Gap, Contrarian Edge, and Visual Escalation.\n"
                "Pick the single strongest winner_id from the exact IDs listed below:\n"
                + "\n".join(summary_lines)
            )

            def _call_judge():
                client = genai.Client(api_key=api_key)
                return client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        response_schema=JudgeDecisionSchema,
                        temperature=0.3,
                    ),
                )

            response = await asyncio.to_thread(_call_judge)
            usage = getattr(response, "usage_metadata", None)
            if usage:
                prompt_tokens = int(getattr(usage, "prompt_token_count", 0) or 0)
                completion_tokens = int(getattr(usage, "candidates_token_count", 0) or 0)

            decision = getattr(response, "parsed", None)
            if not isinstance(decision, JudgeDecisionSchema) and getattr(response, "text", None):
                decision = JudgeDecisionSchema.model_validate_json(response.text)

            if isinstance(decision, JudgeDecisionSchema):
                winner = next((c for c in candidates if c.id == decision.winner_id), candidates[0])
                rationale = decision.rationale
                is_fallback = False
                for sc in scored_candidates:
                    if sc["id"] == winner.id:
                        sc["hook_score"] = int(decision.curiosity_score)
                        sc["contrarian_score"] = int(decision.contrarian_score)
                        sc["visual_score"] = int(decision.visual_score)
                        sc["total"] = round(
                            decision.curiosity_score * 0.4
                            + decision.contrarian_score * 0.35
                            + decision.visual_score * 0.25,
                            1,
                        )
                        sc["rationale"] = decision.rationale
        except Exception as exc:
            await telemetry.set_agent_state(
                "judge_selector",
                "FIRING",
                f"Fallback scoring ({type(exc).__name__})",
                activity=0.7,
                log_level="WARN",
            )
            winner = None

    if winner is None:
        best_total = -1.0
        for sc in scored_candidates:
            if sc["total"] > best_total:
                best_total = sc["total"]
                winner = next((c for c in candidates if c.id == sc["id"]), candidates[0])
                rationale = sc["rationale"]
        is_fallback = True
        prompt_tokens = 140 * len(candidates)
        completion_tokens = 110

    assert winner is not None
    for sc in scored_candidates:
        sc["winner"] = sc["id"] == winner.id

    mark_script_auto_picked(winner.id, rationale)
    await telemetry.refresh_vault_metrics()

    await telemetry.record_usage(
        "judge_selector",
        prompt_tokens=prompt_tokens,
        completion_tokens=completion_tokens,
        is_fallback=is_fallback,
    )

    latency_ms = int((time.perf_counter() - t0) * 1000)
    await telemetry.set_agent_state(
        "judge_selector",
        "COMPLETE",
        f"5M Auto-Pick: '{winner.title}'",
        activity=0.95,
        latency_ms=latency_ms,
        log_level="INFO",
        sub_stage_updates={
            "Edge Evaluator": {"status": "DONE", "detail": f"Winner: {winner.title[:22]}", "progress": 1.0},
            "Auto-Dispatcher": {"status": "DONE", "detail": f"5M AUTO-PICK queued", "progress": 1.0},
        },
        metrics_patch={
            "candidates_count": len(candidates),
            "candidate_scores": scored_candidates,
            "winner_id": winner.id,
            "winner_title": winner.title,
            "rationale": rationale,
            "scoring_mode": "LOCAL" if is_fallback else "GEMINI",
        },
    )

    await telemetry.emit_pulse(
        "judge_selector",
        "voice_sfx",
        label=f"5M AUTO-PICK: {winner.title[:22]}",
        particles=14,
    )

    await render_engine.enqueue(winner.id, origin="5M AUTO-PICK")
    return winner

from __future__ import annotations

import json
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Any, Iterator, Optional

from backend.config import (
    AGENTS,
    DB_PATH,
    DEFAULT_GEMINI_MODEL,
    DEFAULT_RATE,
    DEFAULT_VOICE,
    ensure_directories,
)
from backend.models import RenderRecord, Scene, ScriptRecord, SettingsPayload


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def estimate_script_duration(scenes: list[dict[str, Any]] | list[Scene]) -> float:
    total_words = 0
    for s in scenes:
        text = s.narration if isinstance(s, Scene) else str(s.get("narration", ""))
        total_words += len(text.split())
    # Spoken rate at +8% (~2.9 words/sec) + 240ms dramatic pause per scene
    return round(max(12.0, total_words / 2.85 + len(scenes) * 0.24), 1)


@contextmanager
def get_conn() -> Iterator[sqlite3.Connection]:
    ensure_directories()
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False, timeout=15.0)
    conn.row_factory = sqlite3.Row
    try:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("PRAGMA synchronous=NORMAL;")
        conn.execute("PRAGMA foreign_keys=ON;")
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    with get_conn() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS scripts (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                contrarian_angle TEXT NOT NULL,
                hook_score INTEGER NOT NULL DEFAULT 85,
                created_at TEXT NOT NULL,
                source TEXT NOT NULL DEFAULT 'FALLBACK',
                status TEXT NOT NULL DEFAULT 'unbuilt',
                auto_picked INTEGER NOT NULL DEFAULT 0,
                judge_rationale TEXT,
                scenes_json TEXT NOT NULL,
                est_duration_sec REAL NOT NULL DEFAULT 30.0
            );

            CREATE TABLE IF NOT EXISTS renders (
                id TEXT PRIMARY KEY,
                script_id TEXT NOT NULL,
                title TEXT NOT NULL,
                origin TEXT NOT NULL,
                duration_sec REAL NOT NULL,
                video_path TEXT NOT NULL,
                thumb_path TEXT NOT NULL,
                file_size_bytes INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                timeline_json TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS agent_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                agent_id TEXT NOT NULL,
                level TEXT NOT NULL,
                message TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            """
        )

        defaults = {
            "gemini_api_key": "",
            "gemini_model": DEFAULT_GEMINI_MODEL,
            "tts_voice": DEFAULT_VOICE,
            "tts_rate": DEFAULT_RATE,
            "music_track": "default_bed.wav",
            "music_volume_db": "-16.0",
        }
        for k, v in defaults.items():
            conn.execute(
                "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
                (k, v),
            )

        # Recover any interrupted render jobs left mid-flight from a prior shutdown
        conn.execute(
            "UPDATE scripts SET status = 'unbuilt' WHERE status IN ('queued', 'rendering')"
        )

        count = conn.execute("SELECT COUNT(*) FROM scripts").fetchone()[0]
        if count == 0:
            _seed_starter_scripts(conn)


def _seed_starter_scripts(conn: sqlite3.Connection) -> None:
    starters = [
        {
            "id": "script-starter-01",
            "title": "The Quiet Leverage Trap",
            "contrarian_angle": "Loud hustle signals insecurity; silent compounding of asymmetric skills builds unstoppable escape velocity.",
            "hook_score": 94,
            "source": "FALLBACK",
            "scenes": [
                {
                    "narration": "Everyone bragging about eighty-hour weeks is secretly losing to the person building in total silence.",
                    "protagonist_pose": "nod_headphones",
                    "protagonist_emotion": "focused",
                    "prop": "headphones",
                    "crowd_action": "point_and_laugh",
                    "camera_motion": "slow_zoom",
                    "ui_card": None,
                    "highlight_words": ["eighty-hour", "silence"],
                    "sfx": "whoosh_clean",
                },
                {
                    "narration": "While the crowd trades status updates and chases dopamine, they stay trapped in linear time.",
                    "protagonist_pose": "calm_arms_crossed",
                    "protagonist_emotion": "skeptical",
                    "prop": "none",
                    "crowd_action": "scroll_phones",
                    "camera_motion": "static_hold",
                    "ui_card": None,
                    "highlight_words": ["crowd", "linear"],
                    "sfx": "none",
                },
                {
                    "narration": "Here is the hidden rule: effort without leverage only buys you a nicer cage.",
                    "protagonist_pose": "laptop_grind",
                    "protagonist_emotion": "focused",
                    "prop": "laptop",
                    "crowd_action": "whisper_gossip",
                    "camera_motion": "punch_in",
                    "ui_card": {
                        "template": "rule",
                        "label": "THE HIDDEN RULE",
                        "headline": "BUILD ASYMMETRIC LEVERAGE",
                        "subtext": "Code, systems & distribution scale without your hours",
                    },
                    "highlight_words": ["hidden", "leverage", "cage"],
                    "sfx": "ui_pop_crisp",
                },
                {
                    "narration": "Lock in for five quiet years while they mock your empty calendar.",
                    "protagonist_pose": "walking_forward",
                    "protagonist_emotion": "confident",
                    "prop": "none",
                    "crowd_action": "point_and_laugh",
                    "camera_motion": "slow_zoom",
                    "ui_card": {
                        "template": "timeline",
                        "label": "SILENT EXECUTION",
                        "value_from": "2026",
                        "value_to": "+5 YEARS",
                        "subtext": "Zero announcements. Pure compounding.",
                    },
                    "highlight_words": ["five", "quiet"],
                    "sfx": "whoosh_clean",
                },
                {
                    "narration": "One automated asset turns zero baseline into seven-figure freedom while you sleep.",
                    "protagonist_pose": "presenting_chart",
                    "protagonist_emotion": "confident",
                    "prop": "chart",
                    "crowd_action": "stare_shocked",
                    "camera_motion": "shake_impact",
                    "ui_card": {
                        "template": "counter",
                        "label": "NET WORTH ESCALATION",
                        "value_from": "$0",
                        "value_to": "$1,000,000",
                        "subtext": "Compounding asymmetric output",
                    },
                    "highlight_words": ["seven-figure", "freedom"],
                    "sfx": "sub_bass_hit",
                },
                {
                    "narration": "Then the exact people who laughed will ask you for the shortcut.",
                    "protagonist_pose": "holding_cash",
                    "protagonist_emotion": "smug",
                    "prop": "cash_stack",
                    "crowd_action": "chase_behind",
                    "camera_motion": "punch_in",
                    "ui_card": None,
                    "highlight_words": ["laughed", "shortcut"],
                    "sfx": "cash_chime",
                },
            ],
        },
        {
            "id": "script-starter-02",
            "title": "Nobody Claps Until You Win",
            "contrarian_angle": "Seeking early applause leaks the psychological energy required to endure invisible mastery.",
            "hook_score": 91,
            "source": "FALLBACK",
            "scenes": [
                {
                    "narration": "If you need people to clap at chapter one, you will never survive chapter four.",
                    "protagonist_pose": "walking_forward",
                    "protagonist_emotion": "focused",
                    "prop": "none",
                    "crowd_action": "whisper_gossip",
                    "camera_motion": "slow_zoom",
                    "ui_card": None,
                    "highlight_words": ["clap", "chapter"],
                    "sfx": "whoosh_clean",
                },
                {
                    "narration": "Most people announce every tiny goal because they crave cheap validation more than real results.",
                    "protagonist_pose": "calm_arms_crossed",
                    "protagonist_emotion": "skeptical",
                    "prop": "none",
                    "crowd_action": "scroll_phones",
                    "camera_motion": "static_hold",
                    "ui_card": None,
                    "highlight_words": ["validation", "results"],
                    "sfx": "none",
                },
                {
                    "narration": "Silence starves your ego and feeds your execution.",
                    "protagonist_pose": "nod_headphones",
                    "protagonist_emotion": "confident",
                    "prop": "headphones",
                    "crowd_action": "none",
                    "camera_motion": "punch_in",
                    "ui_card": {
                        "template": "rule",
                        "label": "MINDSET SHIFT",
                        "headline": "STARVE EGO. FEED EXECUTION.",
                        "subtext": "Let the finished artifact make the noise",
                    },
                    "highlight_words": ["silence", "execution"],
                    "sfx": "ui_pop_crisp",
                },
                {
                    "narration": "Nine hundred days of unglamorous reps look invisible until the curve snaps vertical.",
                    "protagonist_pose": "laptop_grind",
                    "protagonist_emotion": "focused",
                    "prop": "laptop",
                    "crowd_action": "point_and_laugh",
                    "camera_motion": "slow_zoom",
                    "ui_card": {
                        "template": "timeline",
                        "label": "COMPOUNDING HORIZON",
                        "value_from": "DAY 01",
                        "value_to": "DAY 900",
                        "subtext": "Flatline before exponential breakout",
                    },
                    "highlight_words": ["invisible", "vertical"],
                    "sfx": "whoosh_clean",
                },
                {
                    "narration": "When the numbers hit two hundred fifty thousand, nobody calls your obsession crazy anymore.",
                    "protagonist_pose": "presenting_chart",
                    "protagonist_emotion": "confident",
                    "prop": "chart",
                    "crowd_action": "stare_shocked",
                    "camera_motion": "shake_impact",
                    "ui_card": {
                        "template": "counter",
                        "label": "ANNUAL RUN RATE",
                        "value_from": "$1,200",
                        "value_to": "$250,000",
                        "subtext": "Built in private",
                    },
                    "highlight_words": ["two", "hundred", "fifty", "thousand"],
                    "sfx": "sub_bass_hit",
                },
                {
                    "narration": "Disappear, build something undeniable, and let them wonder how you moved so fast.",
                    "protagonist_pose": "holding_cash",
                    "protagonist_emotion": "smug",
                    "prop": "cash_stack",
                    "crowd_action": "stare_shocked",
                    "camera_motion": "punch_in",
                    "ui_card": None,
                    "highlight_words": ["undeniable", "fast"],
                    "sfx": "cash_chime",
                },
            ],
        },
        {
            "id": "script-starter-03",
            "title": "Stop Trading Hours For Permission",
            "contrarian_angle": "The corporate ladder rewards compliance, whereas owning scalable equity rewards contrarian courage.",
            "hook_score": 89,
            "source": "FALLBACK",
            "scenes": [
                {
                    "narration": "They taught you to beg for a three percent raise while inflation eats your twenties alive.",
                    "protagonist_pose": "calm_arms_crossed",
                    "protagonist_emotion": "skeptical",
                    "prop": "none",
                    "crowd_action": "scroll_phones",
                    "camera_motion": "slow_zoom",
                    "ui_card": None,
                    "highlight_words": ["three", "percent", "inflation"],
                    "sfx": "whoosh_clean",
                },
                {
                    "narration": "Look around: everyone following the safe manual looks stressed, tired, and replaceable.",
                    "protagonist_pose": "walking_forward",
                    "protagonist_emotion": "focused",
                    "prop": "none",
                    "crowd_action": "whisper_gossip",
                    "camera_motion": "static_hold",
                    "ui_card": None,
                    "highlight_words": ["safe", "replaceable"],
                    "sfx": "none",
                },
                {
                    "narration": "Ownership breaks the math because assets do not clock out at five.",
                    "protagonist_pose": "laptop_grind",
                    "protagonist_emotion": "confident",
                    "prop": "laptop",
                    "crowd_action": "none",
                    "camera_motion": "punch_in",
                    "ui_card": {
                        "template": "rule",
                        "label": "THE ASYMMETRY CODE",
                        "headline": "OWN ASSETS, NOT CALENDARS",
                        "subtext": "Separate output from physical hours",
                    },
                    "highlight_words": ["ownership", "assets"],
                    "sfx": "ui_pop_crisp",
                },
                {
                    "narration": "Sixteen months of nights and weekends builds a machine that pays forever.",
                    "protagonist_pose": "nod_headphones",
                    "protagonist_emotion": "focused",
                    "prop": "headphones",
                    "crowd_action": "point_and_laugh",
                    "camera_motion": "slow_zoom",
                    "ui_card": {
                        "template": "timeline",
                        "label": "SYSTEM BUILD",
                        "value_from": "MONTH 01",
                        "value_to": "MONTH 16",
                        "subtext": "2 hours every night beats 10 years of waiting",
                    },
                    "highlight_words": ["sixteen", "forever"],
                    "sfx": "whoosh_clean",
                },
                {
                    "narration": "Your side engine crosses fifty thousand a month while the ladder stays stuck.",
                    "protagonist_pose": "presenting_chart",
                    "protagonist_emotion": "shocked",
                    "prop": "chart",
                    "crowd_action": "stare_shocked",
                    "camera_motion": "shake_impact",
                    "ui_card": {
                        "template": "counter",
                        "label": "MONTHLY CASHFLOW",
                        "value_from": "$0",
                        "value_to": "$50,000",
                        "subtext": "Automated digital leverage",
                    },
                    "highlight_words": ["fifty", "thousand"],
                    "sfx": "sub_bass_hit",
                },
                {
                    "narration": "Never ask for permission to buy back your own life.",
                    "protagonist_pose": "holding_cash",
                    "protagonist_emotion": "confident",
                    "prop": "cash_stack",
                    "crowd_action": "chase_behind",
                    "camera_motion": "punch_in",
                    "ui_card": None,
                    "highlight_words": ["permission", "life"],
                    "sfx": "cash_chime",
                },
            ],
        },
    ]

    now = utc_now_iso()
    for item in starters:
        est = estimate_script_duration(item["scenes"])
        conn.execute(
            """
            INSERT INTO scripts (
                id, title, contrarian_angle, hook_score, created_at,
                source, status, auto_picked, judge_rationale, scenes_json, est_duration_sec
            ) VALUES (?, ?, ?, ?, ?, ?, 'unbuilt', 0, NULL, ?, ?)
            """,
            (
                item["id"],
                item["title"],
                item["contrarian_angle"],
                item["hook_score"],
                now,
                item["source"],
                json.dumps(item["scenes"]),
                est,
            ),
        )


def _row_to_script(row: sqlite3.Row) -> ScriptRecord:
    scenes_raw = json.loads(row["scenes_json"])
    return ScriptRecord(
        id=row["id"],
        title=row["title"],
        contrarian_angle=row["contrarian_angle"],
        hook_score=row["hook_score"],
        created_at=row["created_at"],
        source=row["source"],
        status=row["status"],
        auto_picked=bool(row["auto_picked"]),
        judge_rationale=row["judge_rationale"],
        scenes=[Scene(**s) for s in scenes_raw],
        est_duration_sec=float(row["est_duration_sec"]),
    )


def list_scripts(
    search: str = "",
    status_filter: str = "all",
) -> list[ScriptRecord]:
    query = "SELECT * FROM scripts WHERE 1=1"
    params: list[Any] = []
    if status_filter == "unbuilt":
        query += " AND status IN ('unbuilt', 'queued', 'rendering')"
    elif status_filter == "built":
        query += " AND status = 'built'"
    elif status_filter == "auto_picked":
        query += " AND auto_picked = 1"

    if search.strip():
        like = f"%{search.strip()}%"
        query += " AND (title LIKE ? OR contrarian_angle LIKE ? OR scenes_json LIKE ?)"
        params.extend([like, like, like])

    query += " ORDER BY created_at DESC"
    with get_conn() as conn:
        rows = conn.execute(query, params).fetchall()
    return [_row_to_script(r) for r in rows]


def get_script(script_id: str) -> Optional[ScriptRecord]:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM scripts WHERE id = ?", (script_id,)).fetchone()
    return _row_to_script(row) if row else None


def get_existing_titles() -> set[str]:
    with get_conn() as conn:
        rows = conn.execute("SELECT title FROM scripts").fetchall()
    return {r["title"].strip().lower() for r in rows}


def create_script(
    title: str,
    contrarian_angle: str,
    hook_score: int,
    scenes: list[Scene] | list[dict[str, Any]],
    source: str = "FALLBACK",
) -> ScriptRecord:
    script_id = f"scr-{uuid.uuid4().hex[:10]}"
    now = utc_now_iso()
    scenes_dicts = [s.model_dump() if isinstance(s, Scene) else s for s in scenes]
    est = estimate_script_duration(scenes_dicts)
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO scripts (
                id, title, contrarian_angle, hook_score, created_at,
                source, status, auto_picked, judge_rationale, scenes_json, est_duration_sec
            ) VALUES (?, ?, ?, ?, ?, ?, 'unbuilt', 0, NULL, ?, ?)
            """,
            (
                script_id,
                title,
                contrarian_angle,
                int(hook_score),
                now,
                source,
                json.dumps(scenes_dicts),
                est,
            ),
        )
    rec = get_script(script_id)
    assert rec is not None
    return rec


def update_script(
    script_id: str,
    title: Optional[str] = None,
    contrarian_angle: Optional[str] = None,
    hook_score: Optional[int] = None,
    scenes: Optional[list[Scene]] = None,
) -> Optional[ScriptRecord]:
    existing = get_script(script_id)
    if not existing:
        return None
    new_title = title if title is not None else existing.title
    new_angle = contrarian_angle if contrarian_angle is not None else existing.contrarian_angle
    new_score = hook_score if hook_score is not None else existing.hook_score
    new_scenes = scenes if scenes is not None else existing.scenes
    scenes_dicts = [s.model_dump() for s in new_scenes]
    est = estimate_script_duration(scenes_dicts)
    with get_conn() as conn:
        conn.execute(
            """
            UPDATE scripts
            SET title = ?, contrarian_angle = ?, hook_score = ?, scenes_json = ?, est_duration_sec = ?
            WHERE id = ?
            """,
            (new_title, new_angle, int(new_score), json.dumps(scenes_dicts), est, script_id),
        )
    return get_script(script_id)


def update_script_status(script_id: str, status: str) -> None:
    with get_conn() as conn:
        conn.execute("UPDATE scripts SET status = ? WHERE id = ?", (status, script_id))


def mark_script_auto_picked(script_id: str, rationale: str) -> None:
    with get_conn() as conn:
        conn.execute(
            "UPDATE scripts SET auto_picked = 1, judge_rationale = ? WHERE id = ?",
            (rationale, script_id),
        )


def delete_script(script_id: str) -> bool:
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM scripts WHERE id = ?", (script_id,))
        return cur.rowcount > 0


def get_recent_unbuilt_scripts(limit: int = 3) -> list[ScriptRecord]:
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT * FROM scripts
            WHERE status = 'unbuilt'
            ORDER BY created_at DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
    return [_row_to_script(r) for r in rows]


def _row_to_render(row: sqlite3.Row) -> RenderRecord:
    return RenderRecord(
        id=row["id"],
        script_id=row["script_id"],
        title=row["title"],
        origin=row["origin"],
        duration_sec=float(row["duration_sec"]),
        video_url=f"/media/renders/{row['video_path']}",
        thumb_url=f"/media/renders/{row['thumb_path']}",
        file_size_bytes=int(row["file_size_bytes"]),
        created_at=row["created_at"],
        timeline=json.loads(row["timeline_json"]),
    )


def list_renders() -> list[RenderRecord]:
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM renders ORDER BY created_at DESC").fetchall()
    return [_row_to_render(r) for r in rows]


def get_render(render_id: str) -> Optional[RenderRecord]:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM renders WHERE id = ?", (render_id,)).fetchone()
    return _row_to_render(row) if row else None


def create_render_record(
    render_id: str,
    script_id: str,
    title: str,
    origin: str,
    duration_sec: float,
    video_filename: str,
    thumb_filename: str,
    file_size_bytes: int,
    timeline: dict[str, Any],
) -> RenderRecord:
    now = utc_now_iso()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO renders (
                id, script_id, title, origin, duration_sec,
                video_path, thumb_path, file_size_bytes, created_at, timeline_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                render_id,
                script_id,
                title,
                origin,
                float(duration_sec),
                video_filename,
                thumb_filename,
                int(file_size_bytes),
                now,
                json.dumps(timeline),
            ),
        )
    rec = get_render(render_id)
    assert rec is not None
    return rec


def delete_render_record(render_id: str) -> Optional[tuple[str, str]]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT video_path, thumb_path FROM renders WHERE id = ?", (render_id,)
        ).fetchone()
        if not row:
            return None
        conn.execute("DELETE FROM renders WHERE id = ?", (render_id,))
        return (row["video_path"], row["thumb_path"])


def get_settings() -> SettingsPayload:
    with get_conn() as conn:
        rows = conn.execute("SELECT key, value FROM settings").fetchall()
    kv = {r["key"]: r["value"] for r in rows}
    return SettingsPayload(
        gemini_api_key=kv.get("gemini_api_key", ""),
        gemini_model=kv.get("gemini_model", DEFAULT_GEMINI_MODEL),
        tts_voice=kv.get("tts_voice", DEFAULT_VOICE),
        tts_rate=kv.get("tts_rate", DEFAULT_RATE),
        music_track=kv.get("music_track", "default_bed.wav"),
        music_volume_db=float(kv.get("music_volume_db", "-16.0")),
    )


def update_settings(updates: dict[str, Any]) -> SettingsPayload:
    with get_conn() as conn:
        for k, v in updates.items():
            if v is not None:
                conn.execute(
                    "INSERT INTO settings (key, value) VALUES (?, ?) "
                    "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                    (k, str(v)),
                )
    return get_settings()


def append_agent_log(agent_id: str, level: str, message: str) -> dict[str, Any]:
    now = utc_now_iso()
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO agent_logs (agent_id, level, message, created_at) VALUES (?, ?, ?, ?)",
            (agent_id, level, message, now),
        )
        # Trim older logs beyond 30 per agent
        conn.execute(
            """
            DELETE FROM agent_logs
            WHERE agent_id = ? AND id NOT IN (
                SELECT id FROM agent_logs WHERE agent_id = ? ORDER BY id DESC LIMIT 30
            )
            """,
            (agent_id, agent_id),
        )
    return {"agent_id": agent_id, "level": level, "message": message, "created_at": now}


def get_recent_logs(agent_id: str, limit: int = 12) -> list[dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT agent_id, level, message, created_at FROM agent_logs WHERE agent_id = ? ORDER BY id DESC LIMIT ?",
            (agent_id, limit),
        ).fetchall()
    return [dict(r) for r in rows]


def get_vault_metrics() -> dict[str, Any]:
    with get_conn() as conn:
        script_rows = conn.execute(
            "SELECT status, COUNT(*) AS cnt FROM scripts GROUP BY status"
        ).fetchall()
        status_counts = {r["status"]: int(r["cnt"]) for r in script_rows}
        auto_picked = int(
            conn.execute("SELECT COUNT(*) FROM scripts WHERE auto_picked = 1").fetchone()[0]
        )
        renders_total = int(conn.execute("SELECT COUNT(*) FROM renders").fetchone()[0])
        latest_row = conn.execute(
            "SELECT id, script_id, title, origin, duration_sec, file_size_bytes, created_at, video_path, thumb_path "
            "FROM renders ORDER BY created_at DESC LIMIT 1"
        ).fetchone()

    total_scripts = sum(status_counts.values())
    latest_render: dict[str, Any] | None = None
    if latest_row:
        latest_render = {
            "id": latest_row["id"],
            "script_id": latest_row["script_id"],
            "title": latest_row["title"],
            "origin": latest_row["origin"],
            "duration_sec": float(latest_row["duration_sec"]),
            "file_size_bytes": int(latest_row["file_size_bytes"]),
            "created_at": latest_row["created_at"],
            "video_url": f"/media/renders/{latest_row['video_path']}",
            "thumb_url": f"/media/renders/{latest_row['thumb_path']}",
        }

    return {
        "scripts_total": total_scripts,
        "scripts_unbuilt": status_counts.get("unbuilt", 0),
        "scripts_queued": status_counts.get("queued", 0),
        "scripts_rendering": status_counts.get("rendering", 0),
        "scripts_built": status_counts.get("built", 0),
        "scripts_auto_picked": auto_picked,
        "renders_total": renders_total,
        "latest_render": latest_render,
    }


def _default_sub_stages(sub_nodes: list[str], aid: str, metrics: dict[str, Any]) -> list[dict[str, Any]]:
    details_by_agent: dict[str, list[str]] = {
        "idea_generator": ["3-script hook craft", "Contrarian angle mix", "6-scene JSON pack"],
        "script_vault": [
            f"{metrics['scripts_total']} scripts indexed",
            f"{metrics['scripts_unbuilt']} unbuilt · {metrics['scripts_built']} built",
            f"{metrics['scripts_queued'] + metrics['scripts_rendering']} in queue",
        ],
        "judge_selector": ["Curiosity gap scoring", "Contrarian edge rank", "5M Auto-Pick dispatch"],
        "voice_sfx": ["WordBoundary align", "SFX + music ducking", "-14 LUFS loudnorm"],
        "motion_engine": ["Stick-figure rig", "HUD card overlay", "1080×1920 @ 30fps"],
        "renders_vault": [
            "9:16 PNG cover",
            f"{metrics['renders_total']} MP4s archived",
            metrics["latest_render"]["title"] if metrics["latest_render"] else "No renders yet",
        ],
    }
    det_list = details_by_agent.get(aid, ["Standby"] * len(sub_nodes))
    return [
        {
            "name": name,
            "status": "STANDBY",
            "detail": det_list[i] if i < len(det_list) else "Standby",
            "progress": None,
        }
        for i, name in enumerate(sub_nodes)
    ]


def _default_agent_metrics(aid: str, vault: dict[str, Any], settings: SettingsPayload) -> dict[str, Any]:
    if aid == "idea_generator":
        return {"batch_current": 0, "batch_total": 3, "last_title": None, "last_source": None}
    if aid == "script_vault":
        return {
            "total": vault["scripts_total"],
            "unbuilt": vault["scripts_unbuilt"],
            "queued": vault["scripts_queued"],
            "rendering": vault["scripts_rendering"],
            "built": vault["scripts_built"],
            "auto_picked": vault["scripts_auto_picked"],
        }
    if aid == "judge_selector":
        return {
            "candidates_count": 0,
            "candidate_scores": [],
            "winner_id": None,
            "winner_title": None,
            "rationale": None,
        }
    if aid == "voice_sfx":
        return {
            "scene_current": 0,
            "scene_total": 0,
            "voice": settings.tts_voice,
            "rate": settings.tts_rate,
            "music_track": settings.music_track,
            "lufs_target": "-14 LUFS",
            "duration_sec": None,
        }
    if aid == "motion_engine":
        return {
            "frame_current": 0,
            "frame_total": 0,
            "percent": 0,
            "resolution": "1080x1920",
            "fps": 30,
            "script_title": None,
        }
    latest = vault["latest_render"]
    return {
        "total_renders": vault["renders_total"],
        "latest_id": latest["id"] if latest else None,
        "latest_title": latest["title"] if latest else None,
        "latest_origin": latest["origin"] if latest else None,
        "latest_duration_sec": latest["duration_sec"] if latest else None,
        "latest_size_mb": round(latest["file_size_bytes"] / (1024 * 1024), 2) if latest else None,
    }


def init_empty_agent_states() -> dict[str, dict[str, Any]]:
    vault = get_vault_metrics()
    settings = get_settings()
    return {
        a["id"]: {
            "id": a["id"],
            "name": a["name"],
            "short_name": a["short_name"],
            "color": a["color"],
            "role": a["role"],
            "sub_nodes": a["sub_nodes"],
            "sub_stages": _default_sub_stages(a["sub_nodes"], a["id"], vault),
            "metrics": _default_agent_metrics(a["id"], vault, settings),
            "status": "STANDBY",
            "telemetry": "Awaiting dispatch",
            "last_run": None,
            "latency_ms": None,
            "sparkline": [],
            "logs": get_recent_logs(a["id"], 10),
        }
        for a in AGENTS
    }

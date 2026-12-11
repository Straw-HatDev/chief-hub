from __future__ import annotations

from typing import Any, Literal, Optional
from pydantic import BaseModel, Field

ProtagonistPose = Literal[
    "idle_breathe",
    "nod_headphones",
    "laptop_grind",
    "walking_forward",
    "holding_cash",
    "presenting_chart",
    "calm_arms_crossed",
]

ProtagonistEmotion = Literal[
    "focused",
    "skeptical",
    "confident",
    "shocked",
    "smug",
]

PropType = Literal[
    "none",
    "headphones",
    "laptop",
    "cash_stack",
    "chart",
    "phone",
]

CrowdAction = Literal[
    "none",
    "point_and_laugh",
    "whisper_gossip",
    "scroll_phones",
    "stare_shocked",
    "chase_behind",
]

CameraMotion = Literal[
    "slow_zoom",
    "punch_in",
    "static_hold",
    "shake_impact",
]

SfxType = Literal[
    "none",
    "whoosh_clean",
    "ui_pop_crisp",
    "cash_chime",
    "sub_bass_hit",
]


class UICard(BaseModel):
    template: Literal["counter", "timeline", "rule"]
    label: str
    value_from: Optional[str] = None
    value_to: Optional[str] = None
    headline: Optional[str] = None
    subtext: Optional[str] = None


class Scene(BaseModel):
    narration: str = Field(..., min_length=4, max_length=320)
    protagonist_pose: ProtagonistPose
    protagonist_emotion: ProtagonistEmotion
    prop: PropType = "none"
    crowd_action: CrowdAction = "none"
    camera_motion: CameraMotion = "slow_zoom"
    ui_card: Optional[UICard] = None
    highlight_words: list[str] = Field(default_factory=list)
    sfx: SfxType = "none"


class GeneratedScriptSchema(BaseModel):
    title: str = Field(..., min_length=4, max_length=120)
    contrarian_angle: str = Field(..., min_length=8, max_length=240)
    hook_score: int = Field(..., ge=1, le=100)
    scenes: list[Scene] = Field(..., min_length=6, max_length=9)


class ScriptCreateRequest(BaseModel):
    title: str
    contrarian_angle: str
    hook_score: int = 88
    scenes: list[Scene]
    source: Literal["GEMINI", "FALLBACK"] = "FALLBACK"


class ScriptUpdateRequest(BaseModel):
    title: Optional[str] = None
    contrarian_angle: Optional[str] = None
    hook_score: Optional[int] = None
    scenes: Optional[list[Scene]] = None


class ScriptRecord(BaseModel):
    id: str
    title: str
    contrarian_angle: str
    hook_score: int
    created_at: str
    source: Literal["GEMINI", "FALLBACK"]
    status: Literal["unbuilt", "queued", "rendering", "built"]
    auto_picked: bool = False
    judge_rationale: Optional[str] = None
    scenes: list[Scene]
    est_duration_sec: float


class JudgeDecisionSchema(BaseModel):
    winner_id: str
    curiosity_score: int = Field(..., ge=1, le=100)
    contrarian_score: int = Field(..., ge=1, le=100)
    visual_score: int = Field(..., ge=1, le=100)
    rationale: str


class RenderRecord(BaseModel):
    id: str
    script_id: str
    title: str
    origin: Literal["MANUAL PLAY", "5M AUTO-PICK", "1HR AUTO-PICK"]
    duration_sec: float
    video_url: str
    thumb_url: str
    file_size_bytes: int
    created_at: str
    timeline: dict[str, Any] = Field(default_factory=dict)


class SettingsPayload(BaseModel):
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.8-flash"
    tts_voice: str = "en-US-AndrewNeural"
    tts_rate: str = "+8%"
    music_track: str = "default_bed.wav"
    music_volume_db: float = -16.0


class SettingsUpdateRequest(BaseModel):
    gemini_api_key: Optional[str] = None
    gemini_model: Optional[str] = None
    tts_voice: Optional[str] = None
    tts_rate: Optional[str] = None
    music_track: Optional[str] = None
    music_volume_db: Optional[float] = None

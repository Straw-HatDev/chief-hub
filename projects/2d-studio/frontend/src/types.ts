export type AgentId =
  | "idea_generator"
  | "script_vault"
  | "judge_selector"
  | "voice_sfx"
  | "motion_engine"
  | "renders_vault";

export type AgentStatus = "STANDBY" | "FIRING" | "RENDERING" | "COMPLETE" | "ERROR";
export type SubStageStatus = "STANDBY" | "ACTIVE" | "DONE" | "ERROR";

export interface SubStageState {
  name: string;
  status: SubStageStatus;
  detail: string;
  progress?: number | null;
}

export interface CandidateScore {
  id: string;
  title: string;
  hook_score: number;
  contrarian_score: number;
  visual_score: number;
  total: number;
  rationale: string;
  winner: boolean;
}

export interface AgentLogEntry {
  agent_id: string;
  level: string;
  message: string;
  created_at: string;
}

export interface AgentState {
  id: AgentId;
  name: string;
  short_name: string;
  color: string;
  role: string;
  sub_nodes: string[];
  sub_stages?: SubStageState[];
  metrics?: Record<string, unknown>;
  status: AgentStatus;
  telemetry: string;
  last_run: string | null;
  latency_ms: number | null;
  sparkline: number[];
  logs: AgentLogEntry[];
}

export interface SessionUsage {
  active: boolean;
  uptime_seconds: number;
  total_tokens: number;
  prompt_tokens: number;
  completion_tokens: number;
  idea_tokens: number;
  judge_tokens: number;
  usage_mode: "GEMINI" | "FALLBACK" | "MIXED";
  scripts_created: number;
  videos_rendered: number;
}

export interface TimerState {
  next_script_sec: number;
  next_script_total: number;
  next_judge_sec: number;
  next_judge_total: number;
  idea_batch_size?: number;
}

export interface QueueState {
  active: number;
  pending: number;
  current_script_id: string | null;
}

export interface PulseEvent {
  from_agent: AgentId;
  to_agent: AgentId;
  from_color: string;
  to_color: string;
  label: string;
  particles: number;
  ts: number;
}

export type ProtagonistPose =
  | "idle_breathe"
  | "nod_headphones"
  | "laptop_grind"
  | "walking_forward"
  | "holding_cash"
  | "presenting_chart"
  | "calm_arms_crossed";

export type ProtagonistEmotion = "focused" | "skeptical" | "confident" | "shocked" | "smug";
export type PropType = "none" | "headphones" | "laptop" | "cash_stack" | "chart" | "phone";
export type CrowdAction =
  | "none"
  | "point_and_laugh"
  | "whisper_gossip"
  | "scroll_phones"
  | "stare_shocked"
  | "chase_behind";
export type CameraMotion = "slow_zoom" | "punch_in" | "static_hold" | "shake_impact";
export type SfxType = "none" | "whoosh_clean" | "ui_pop_crisp" | "cash_chime" | "sub_bass_hit";

export interface UICard {
  template: "counter" | "timeline" | "rule";
  label: string;
  value_from?: string | null;
  value_to?: string | null;
  headline?: string | null;
  subtext?: string | null;
}

export interface Scene {
  narration: string;
  protagonist_pose: ProtagonistPose;
  protagonist_emotion: ProtagonistEmotion;
  prop: PropType;
  crowd_action: CrowdAction;
  camera_motion: CameraMotion;
  ui_card?: UICard | null;
  highlight_words: string[];
  sfx: SfxType;
}

export interface ScriptRecord {
  id: string;
  title: string;
  contrarian_angle: string;
  hook_score: number;
  created_at: string;
  source: "GEMINI" | "FALLBACK";
  status: "unbuilt" | "queued" | "rendering" | "built";
  auto_picked: boolean;
  judge_rationale?: string | null;
  scenes: Scene[];
  est_duration_sec: number;
}

export interface WordTiming {
  word: string;
  start_ms: number;
  end_ms: number;
}

export interface TimelineScene extends Scene {
  scene_index: number;
  start_ms: number;
  end_ms: number;
  duration_ms: number;
  spoken_ms?: number;
  word_timings: WordTiming[];
}

export interface RenderPayload {
  script_id: string;
  title: string;
  fps: number;
  width: number;
  height: number;
  total_duration_ms: number;
  duration_sec: number;
  scenes: TimelineScene[];
}

export interface RenderRecord {
  id: string;
  script_id: string;
  title: string;
  origin: "MANUAL PLAY" | "5M AUTO-PICK" | "1HR AUTO-PICK";
  duration_sec: number;
  video_url: string;
  thumb_url: string;
  file_size_bytes: number;
  created_at: string;
  timeline: RenderPayload;
}

export interface SettingsData {
  gemini_api_key: string;
  gemini_model: string;
  tts_voice: string;
  tts_rate: string;
  music_track: string;
  music_volume_db: number;
  available_music: string[];
}

export interface HealthInfo {
  status: string;
  python_version: string;
  ffmpeg_ok: boolean;
  ffmpeg_path: string;
  sqlite_wal: boolean;
  music_tracks: string[];
  models: string[];
  voices: string[];
}

export type ActiveTab = "neural" | "vault" | "renders" | "settings";

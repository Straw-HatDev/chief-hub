import React, { useEffect, useState } from "react";
import { CheckCircle2, Eye, EyeOff, Music, Save, ShieldCheck, Upload } from "lucide-react";
import type { SettingsData } from "../types";

interface SettingsViewProps {
  settings: SettingsData | null;
  onSaveSettings: (updates: Partial<SettingsData>) => Promise<void>;
  onUploadMusic: (file: File) => Promise<void>;
}

interface HealthState {
  status: string;
  python_version: string;
  ffmpeg_ok: boolean;
  sqlite_wal: boolean;
  models: string[];
  voices: string[];
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onSaveSettings,
  onUploadMusic,
}) => {
  const [apiKey, setApiKey] = useState(settings?.gemini_api_key || "");
  const [showKey, setShowKey] = useState(false);
  const [model, setModel] = useState(settings?.gemini_model || "gemini-3.8-flash");
  const [voice, setVoice] = useState(settings?.tts_voice || "en-US-AndrewNeural");
  const [rate, setRate] = useState(settings?.tts_rate || "+8%");
  const [musicTrack, setMusicTrack] = useState(settings?.music_track || "default_bed.wav");
  const [musicVol, setMusicVol] = useState(settings?.music_volume_db ?? -16);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [health, setHealth] = useState<HealthState | null>(null);

  useEffect(() => {
    if (settings) {
      setApiKey(settings.gemini_api_key);
      setModel(settings.gemini_model);
      setVoice(settings.tts_voice);
      setRate(settings.tts_rate);
      setMusicTrack(settings.music_track);
      setMusicVol(settings.music_volume_db);
    }
  }, [settings]);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => setHealth(d))
      .catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    try {
      await onSaveSettings({
        gemini_api_key: apiKey.trim(),
        gemini_model: model,
        tts_voice: voice,
        tts_rate: rate,
        music_track: musicTrack,
        music_volume_db: Number(musicVol),
      });
      setSavedMsg("Settings persisted to SQLite.");
      setTimeout(() => setSavedMsg(""), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleMusicFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setUploading(true);
    try {
      await onUploadMusic(f);
      setSavedMsg(`Uploaded & activated '${f.name}'.`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-5">
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="glass-panel rounded-2xl p-4 flex items-center justify-between">
          <div>
            <h1 className="font-display text-lg font-bold tracking-wide text-slate-100">
              STUDIO SETTINGS & ENGINE HEALTH
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Configure Gemini API credentials, Edge-TTS neural voice pacing, and background music mastering.
            </p>
          </div>
          {savedMsg && (
            <span className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-300 bg-emerald-500/15 px-3 py-1 rounded-full border border-emerald-400/30">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {savedMsg}
            </span>
          )}
        </div>

        <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* AI Model Configuration */}
          <div className="glass-panel rounded-2xl p-4 space-y-3.5">
            <h2 className="font-display text-sm font-bold text-[#00E5FF] uppercase tracking-wider">
              Google GenAI Configuration
            </h2>

            <div>
              <label className="text-[11px] font-mono text-slate-400 block mb-1">
                GEMINI API KEY (OPTIONAL — FALLBACK MODE RUNS WITHOUT KEY)
              </label>
              <div className="relative">
                <input
                  type={showKey ? "text" : "password"}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="AIza..."
                  className="w-full rounded-xl bg-[#050914] pl-3 pr-9 py-2 text-xs font-mono text-slate-100 hairline-border focus:outline-none focus:border-[#00E5FF]"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-mono text-slate-400 block mb-1">
                GEMINI MODEL
              </label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full rounded-xl bg-[#050914] px-3 py-2 text-xs font-mono text-slate-100 hairline-border focus:outline-none focus:border-[#00E5FF]"
              >
                <option value="gemini-3.8-flash">gemini-3.8-flash (Default · Highest Quality)</option>
                <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Zero-Billing High Volume)</option>
              </select>
            </div>
          </div>

          {/* Voice & Audio Mastering */}
          <div className="glass-panel rounded-2xl p-4 space-y-3.5">
            <h2 className="font-display text-sm font-bold text-[#F59E0B] uppercase tracking-wider">
              Voice & Studio Audio Master
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-mono text-slate-400 block mb-1">
                  EDGE-TTS VOICE
                </label>
                <select
                  value={voice}
                  onChange={(e) => setVoice(e.target.value)}
                  className="w-full rounded-xl bg-[#050914] px-3 py-2 text-xs font-mono text-slate-100 hairline-border"
                >
                  <option value="en-US-AndrewNeural">en-US-AndrewNeural (Default)</option>
                  <option value="en-US-BrianNeural">en-US-BrianNeural</option>
                  <option value="en-GB-RyanNeural">en-GB-RyanNeural</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-mono text-slate-400 block mb-1">
                  SHORTS PACING RATE
                </label>
                <select
                  value={rate}
                  onChange={(e) => setRate(e.target.value)}
                  className="w-full rounded-xl bg-[#050914] px-3 py-2 text-xs font-mono text-slate-100 hairline-border"
                >
                  <option value="+0%">+0% (Natural)</option>
                  <option value="+5%">+5% (Crisp)</option>
                  <option value="+8%">+8% (Default Shorts)</option>
                  <option value="+12%">+12% (Fast)</option>
                  <option value="+18%">+18% (Hyper)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-mono text-slate-400 block mb-1">
                  BACKGROUND MUSIC BED
                </label>
                <select
                  value={musicTrack}
                  onChange={(e) => setMusicTrack(e.target.value)}
                  className="w-full rounded-xl bg-[#050914] px-3 py-2 text-xs font-mono text-slate-100 hairline-border"
                >
                  {(settings?.available_music || ["default_bed.wav"]).map((trk) => (
                    <option key={trk} value={trk}>
                      {trk}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-mono text-slate-400 block mb-1">
                  DUCK LEVEL ({musicVol} dB)
                </label>
                <input
                  type="range"
                  min={-28}
                  max={-8}
                  step={1}
                  value={musicVol}
                  onChange={(e) => setMusicVol(Number(e.target.value))}
                  className="w-full mt-2 accent-[#F59E0B]"
                />
              </div>
            </div>

            <div className="pt-1 flex items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-xs font-medium text-slate-200 border border-slate-600/30 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#F59E0B]" />
                {uploading ? "Uploading..." : "Upload Custom Beat (.wav/.mp3)"}
                <input
                  type="file"
                  accept=".wav,.mp3,.m4a,.ogg"
                  onChange={handleMusicFile}
                  className="hidden"
                />
              </label>

              <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                <Music className="w-3.5 h-3.5" />
                -14 LUFS Master
              </span>
            </div>
          </div>

          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00E5FF] text-[#04070F] text-xs font-display font-bold tracking-wider uppercase hover:brightness-110 shadow-[0_0_24px_rgba(0,229,255,0.3)] disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? "Saving..." : "Save Studio Settings"}
            </button>
          </div>
        </form>

        {/* System Health Strip */}
        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <ShieldCheck className="w-4 h-4 text-[#10B981]" />
            <h2 className="font-display text-sm font-bold text-slate-200 uppercase tracking-wider">
              LOCAL RUNTIME VERIFICATION
            </h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-mono">
            <div className="rounded-xl bg-[#050914] p-3 hairline-border">
              <span className="text-slate-400 block text-[10px]">PYTHON RUNTIME</span>
              <span className="text-emerald-300 font-bold mt-1 block">
                {health ? `Python ${health.python_version}` : "Checking..."}
              </span>
            </div>
            <div className="rounded-xl bg-[#050914] p-3 hairline-border">
              <span className="text-slate-400 block text-[10px]">FFMPEG PIPELINE</span>
              <span className={`font-bold mt-1 block ${health?.ffmpeg_ok ? "text-emerald-300" : "text-amber-300"}`}>
                {health?.ffmpeg_ok ? "READY (H.264 + AAC)" : "Checking..."}
              </span>
            </div>
            <div className="rounded-xl bg-[#050914] p-3 hairline-border">
              <span className="text-slate-400 block text-[10px]">SQLITE STORAGE</span>
              <span className="text-emerald-300 font-bold mt-1 block">
                {health?.sqlite_wal ? "WAL MODE ACTIVE" : "Checking..."}
              </span>
            </div>
            <div className="rounded-xl bg-[#050914] p-3 hairline-border">
              <span className="text-slate-400 block text-[10px]">RENDER QUEUE</span>
              <span className="text-cyan-300 font-bold mt-1 block">SINGLE-WORKER FIFO</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

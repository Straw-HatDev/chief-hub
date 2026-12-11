from __future__ import annotations

import asyncio
import inspect
import subprocess
import wave
from pathlib import Path
from typing import Any

import edge_tts
import numpy as np

from backend.config import MUSIC_DIR, SFX_DIR, get_ffmpeg_exe
from backend.database import get_settings
from backend.models import ScriptRecord
from backend.sfx_synth import ensure_audio_assets
from backend.telemetry import telemetry

SAMPLE_RATE = 44100
SCENE_PAUSE_MS = 240


def _wav_duration_ms(wav_path: Path) -> float:
    with wave.open(str(wav_path), "rb") as wf:
        frames = wf.getnframes()
        rate = wf.getframerate() or SAMPLE_RATE
        return (frames / float(rate)) * 1000.0


def _pad_wav_silence(src_wav: Path, dst_wav: Path, target_duration_ms: float) -> None:
    with wave.open(str(src_wav), "rb") as wf:
        params = wf.getparams()
        raw = wf.readframes(wf.getnframes())
    samples = np.frombuffer(raw, dtype=np.int16)
    target_frames = int(round((target_duration_ms / 1000.0) * params.framerate))
    target_samples = target_frames * params.nchannels
    if samples.size < target_samples:
        padded = np.zeros(target_samples, dtype=np.int16)
        padded[: samples.size] = samples
    else:
        padded = samples[:target_samples]
    with wave.open(str(dst_wav), "wb") as wf:
        wf.setparams(params)
        wf.writeframes(padded.tobytes())


def _synthesize_offline_speech_cadence(narration: str, out_wav: Path) -> tuple[float, list[dict[str, Any]]]:
    """Deterministic fallback audio bed if edge-tts is unreachable offline."""
    words = [w for w in narration.strip().split() if w]
    if not words:
        words = ["..."]
    dur_sec = max(1.2, len(words) / 2.85)
    n = int(SAMPLE_RATE * dur_sec)
    t = np.linspace(0.0, dur_sec, n, endpoint=False)
    sig = np.zeros(n, dtype=np.float64)

    timings: list[dict[str, Any]] = []
    total_chars = sum(max(2, len(w)) for w in words)
    cursor_ms = 0.0
    total_ms = dur_sec * 1000.0
    for idx, word in enumerate(words):
        w_ms = (max(2, len(word)) / float(total_chars)) * total_ms
        s_idx = int((cursor_ms / 1000.0) * SAMPLE_RATE)
        e_idx = min(n, int(((cursor_ms + w_ms * 0.78) / 1000.0) * SAMPLE_RATE))
        if e_idx > s_idx:
            wt = np.linspace(0.0, 1.0, e_idx - s_idx)
            env = np.sin(np.pi * wt) ** 0.7
            freq = 140.0 + (idx % 5) * 18.0
            sig[s_idx:e_idx] += 0.14 * env * (
                np.sin(2 * np.pi * freq * t[s_idx:e_idx])
                + 0.4 * np.sin(2 * np.pi * (freq * 2.0) * t[s_idx:e_idx])
            )
        timings.append(
            {
                "word": word,
                "start_ms": round(cursor_ms, 1),
                "end_ms": round(cursor_ms + w_ms, 1),
            }
        )
        cursor_ms += w_ms

    pcm = np.clip(sig, -0.95, 0.95)
    interleaved = np.empty(pcm.size * 2, dtype=np.int16)
    interleaved[0::2] = (pcm * 32767.0).astype(np.int16)
    interleaved[1::2] = (pcm * 32767.0).astype(np.int16)
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(interleaved.tobytes())
    return total_ms, timings


def _proportional_word_timings(narration: str, spoken_ms: float) -> list[dict[str, Any]]:
    words = [w for w in narration.strip().split() if w]
    if not words:
        return []
    weights = [max(2, len(w)) for w in words]
    total_w = float(sum(weights))
    cursor = 0.0
    out: list[dict[str, Any]] = []
    for w, wt in zip(words, weights):
        dur = (wt / total_w) * max(spoken_ms, 300.0)
        out.append({"word": w, "start_ms": round(cursor, 1), "end_ms": round(cursor + dur, 1)})
        cursor += dur
    return out


async def _synth_edge_tts_scene(
    narration: str,
    voice: str,
    rate: str,
    mp3_path: Path,
    raw_wav_path: Path,
) -> tuple[float, list[dict[str, Any]]]:
    ffmpeg = get_ffmpeg_exe()
    comm_kwargs: dict[str, Any] = {"text": narration, "voice": voice, "rate": rate}
    sig = inspect.signature(edge_tts.Communicate.__init__)
    if "boundary" in sig.parameters:
        comm_kwargs["boundary"] = "WordBoundary"

    word_events: list[dict[str, Any]] = []
    communicate = edge_tts.Communicate(**comm_kwargs)
    with open(mp3_path, "wb") as audio_file:
        async for chunk in communicate.stream():
            ctype = chunk.get("type")
            if ctype == "audio":
                audio_file.write(chunk["data"])
            elif ctype == "WordBoundary":
                offset_ms = float(chunk.get("offset", 0)) / 10_000.0
                dur_ms = float(chunk.get("duration", 0)) / 10_000.0
                text = str(chunk.get("text", "")).strip()
                if text:
                    word_events.append(
                        {
                            "word": text,
                            "start_ms": round(offset_ms, 1),
                            "end_ms": round(offset_ms + max(80.0, dur_ms), 1),
                        }
                    )

    if not mp3_path.exists() or mp3_path.stat().st_size < 128:
        raise RuntimeError("edge-tts produced empty audio")

    def _decode_to_wav() -> float:
        res = subprocess.run(
            [
                ffmpeg,
                "-y",
                "-i",
                str(mp3_path),
                "-ar",
                str(SAMPLE_RATE),
                "-ac",
                "2",
                "-c:a",
                "pcm_s16le",
                str(raw_wav_path),
            ],
            capture_output=True,
            text=True,
        )
        if res.returncode != 0:
            raise RuntimeError(f"FFmpeg decode failed: {res.stderr[-300:]}")
        return _wav_duration_ms(raw_wav_path)

    spoken_ms = await asyncio.to_thread(_decode_to_wav)
    if not word_events:
        word_events = _proportional_word_timings(narration, spoken_ms)
    return spoken_ms, word_events


async def synthesize_and_master(script: ScriptRecord, work_dir: Path) -> tuple[Path, dict[str, Any]]:
    ensure_audio_assets()
    work_dir.mkdir(parents=True, exist_ok=True)
    settings = get_settings()
    voice = settings.tts_voice or "en-US-AndrewNeural"
    rate = settings.tts_rate or "+8%"
    ffmpeg = get_ffmpeg_exe()

    scene_timelines: list[dict[str, Any]] = []
    padded_wavs: list[Path] = []
    sfx_events: list[tuple[str, float]] = []
    cursor_ms = 0.0

    total_scenes = len(script.scenes)
    total_words = 0
    for idx, scene in enumerate(script.scenes):
        await telemetry.set_agent_state(
            "voice_sfx",
            "FIRING",
            f"TTS & WordBoundary scene {idx + 1}/{total_scenes}...",
            activity=0.65 + 0.3 * ((idx + 1) / max(1, total_scenes)),
            sub_stage_updates={
                "Word Aligner": {
                    "status": "ACTIVE",
                    "detail": f"Scene {idx + 1}/{total_scenes} ({voice})",
                    "progress": (idx + 1) / float(max(1, total_scenes)),
                },
                "SFX Mixer": {"status": "STANDBY", "detail": "Awaiting narration", "progress": None},
                "Audio Master": {"status": "STANDBY", "detail": "-14 LUFS pending", "progress": None},
            },
            metrics_patch={
                "scene_current": idx + 1,
                "scene_total": total_scenes,
                "voice": voice,
                "rate": rate,
                "music_track": settings.music_track,
            },
        )

        mp3_path = work_dir / f"scene_{idx:02d}.mp3"
        raw_wav = work_dir / f"scene_{idx:02d}_raw.wav"
        pad_wav = work_dir / f"scene_{idx:02d}_pad.wav"

        spoken_ms = 0.0
        local_words: list[dict[str, Any]] = []
        last_err: Exception | None = None

        for attempt in range(2):
            try:
                spoken_ms, local_words = await _synth_edge_tts_scene(
                    scene.narration, voice, rate, mp3_path, raw_wav
                )
                last_err = None
                break
            except Exception as exc:
                last_err = exc
                await asyncio.sleep(0.4)

        if last_err is not None:
            await telemetry.set_agent_state(
                "voice_sfx",
                "FIRING",
                f"TTS fallback cadence on scene {idx + 1} ({type(last_err).__name__})",
                activity=0.7,
                log_level="WARN",
            )
            spoken_ms, local_words = await asyncio.to_thread(
                _synthesize_offline_speech_cadence, scene.narration, raw_wav
            )

        scene_dur_ms = max(1400.0, spoken_ms + SCENE_PAUSE_MS)
        await asyncio.to_thread(_pad_wav_silence, raw_wav, pad_wav, scene_dur_ms)
        padded_wavs.append(pad_wav)

        abs_words = [
            {
                "word": w["word"],
                "start_ms": round(cursor_ms + w["start_ms"], 1),
                "end_ms": round(cursor_ms + w["end_ms"], 1),
            }
            for w in local_words
        ]
        total_words += len(abs_words)

        if scene.sfx != "none":
            # UI card pops slightly after scene start; impact hits shortly after reveal
            sfx_offset = 90.0 if scene.sfx == "ui_pop_crisp" else 20.0
            sfx_events.append((scene.sfx, cursor_ms + sfx_offset))

        scene_dict = scene.model_dump()
        scene_dict["scene_index"] = idx
        scene_dict["start_ms"] = round(cursor_ms, 1)
        scene_dict["end_ms"] = round(cursor_ms + scene_dur_ms, 1)
        scene_dict["duration_ms"] = round(scene_dur_ms, 1)
        scene_dict["spoken_ms"] = round(spoken_ms, 1)
        scene_dict["word_timings"] = abs_words
        scene_timelines.append(scene_dict)

        cursor_ms += scene_dur_ms

    total_duration_ms = round(cursor_ms, 1)
    total_sec = round(total_duration_ms / 1000.0, 2)

    await telemetry.set_agent_state(
        "voice_sfx",
        "FIRING",
        f"Mastering {total_sec}s -14 LUFS voice, {len(sfx_events)} SFX & {settings.music_track}...",
        activity=0.95,
        log_level="INFO",
        sub_stage_updates={
            "Word Aligner": {"status": "DONE", "detail": f"{total_words} words aligned", "progress": 1.0},
            "SFX Mixer": {"status": "ACTIVE", "detail": f"{len(sfx_events)} SFX + {settings.music_track}", "progress": 0.65},
            "Audio Master": {"status": "ACTIVE", "detail": f"-14 LUFS ({total_sec}s)", "progress": 0.5},
        },
        metrics_patch={"duration_sec": total_sec},
    )

    concat_list = work_dir / "concat.txt"
    concat_lines = [f"file '{p.resolve().as_posix()}'" for p in padded_wavs]
    concat_list.write_text("\n".join(concat_lines), encoding="utf-8")

    narration_wav = work_dir / "narration_full.wav"
    master_wav = work_dir / "master_audio.wav"

    def _mix_master() -> None:
        r1 = subprocess.run(
            [
                ffmpeg,
                "-y",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(concat_list),
                "-c:a",
                "pcm_s16le",
                str(narration_wav),
            ],
            capture_output=True,
            text=True,
        )
        if r1.returncode != 0:
            raise RuntimeError(f"Concat narration failed: {r1.stderr[-300:]}")

        music_path = MUSIC_DIR / (settings.music_track or "default_bed.wav")
        if not music_path.exists():
            music_path = MUSIC_DIR / "default_bed.wav"

        total_sec = total_duration_ms / 1000.0
        fade_out_start = max(0.2, total_sec - 0.8)
        bed_vol_db = float(settings.music_volume_db if settings.music_volume_db is not None else -16.0)

        # Build FFmpeg filtergraph:
        # [0] = narration_full.wav -> highpass + gentle comp + -14 LUFS loudnorm
        # [1] = background bed (stream_loop -1) -> trim + volume duck + fade
        # [2..] = SFX clips delayed by adelay
        cmd: list[str] = [ffmpeg, "-y", "-i", str(narration_wav)]
        cmd.extend(["-stream_loop", "-1", "-i", str(music_path)])

        valid_sfx: list[tuple[Path, float]] = []
        for sfx_name, offset_ms in sfx_events:
            sfx_file = SFX_DIR / f"{sfx_name}.wav"
            if sfx_file.exists():
                cmd.extend(["-i", str(sfx_file)])
                valid_sfx.append((sfx_file, offset_ms))

        filters: list[str] = [
            "[0:a]highpass=f=85,acompressor=threshold=-18dB:ratio=3:attack=5:release=60:makeup=2,"
            "loudnorm=I=-14:TP=-1.5:LRA=9[voice]",
            f"[1:a]atrim=0:{total_sec:.3f},asetpts=PTS-STARTPTS,"
            f"volume={bed_vol_db:.1f}dB,afade=t=in:st=0:d=0.45,afade=t=out:st={fade_out_start:.3f}:d=0.75[bed]",
        ]

        mix_inputs = ["[voice]", "[bed]"]
        for i, (_, offset_ms) in enumerate(valid_sfx):
            inp_idx = 2 + i
            delay_int = max(0, int(round(offset_ms)))
            lbl = f"[sfx{i}]"
            filters.append(f"[{inp_idx}:a]adelay={delay_int}|{delay_int},volume=-4.5dB{lbl}")
            mix_inputs.append(lbl)

        filters.append(
            f"{''.join(mix_inputs)}amix=inputs={len(mix_inputs)}:duration=first:dropout_transition=0:normalize=0,"
            f"alimiter=limit=0.95[out]"
        )

        cmd.extend(
            [
                "-filter_complex",
                ";".join(filters),
                "-map",
                "[out]",
                "-ar",
                str(SAMPLE_RATE),
                "-ac",
                "2",
                "-c:a",
                "pcm_s16le",
                str(master_wav),
            ]
        )

        r2 = subprocess.run(cmd, capture_output=True, text=True)
        if r2.returncode != 0:
            raise RuntimeError(f"FFmpeg master mix failed: {r2.stderr[-400:]}")

    await asyncio.to_thread(_mix_master)

    timeline = {
        "script_id": script.id,
        "title": script.title,
        "fps": 30,
        "width": 1080,
        "height": 1920,
        "total_duration_ms": total_duration_ms,
        "duration_sec": round(total_duration_ms / 1000.0, 2),
        "word_count": total_words,
        "sfx_count": len(sfx_events),
        "music_track": settings.music_track,
        "scenes": scene_timelines,
    }
    return master_wav, timeline

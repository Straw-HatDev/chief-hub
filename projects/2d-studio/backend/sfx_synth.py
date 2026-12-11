from __future__ import annotations

import wave
from pathlib import Path
import numpy as np

from backend.config import MUSIC_DIR, SFX_DIR, ensure_directories

SAMPLE_RATE = 44100


def _write_stereo_wav(path: Path, left: np.ndarray, right: np.ndarray | None = None) -> None:
    if right is None:
        right = left
    left_c = np.clip(left, -0.98, 0.98)
    right_c = np.clip(right, -0.98, 0.98)
    interleaved = np.empty((left_c.size * 2,), dtype=np.int16)
    interleaved[0::2] = (left_c * 32767.0).astype(np.int16)
    interleaved[1::2] = (right_c * 32767.0).astype(np.int16)

    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(interleaved.tobytes())


def _gen_whoosh(path: Path) -> None:
    dur = 0.38
    n = int(SAMPLE_RATE * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    rng = np.random.default_rng(42)
    white = rng.standard_normal(n)

    # Simple time-varying low-pass / bandpass sweep via FFT + envelope shaping
    freqs = np.fft.rfftfreq(n, 1.0 / SAMPLE_RATE)
    spec = np.fft.rfft(white)
    # Pink-ish tilt + warm mid presence
    tilt = 1.0 / np.maximum(freqs, 60.0) ** 0.55
    tilt *= np.exp(-((freqs - 950.0) / 1400.0) ** 2) + 0.35
    shaped = np.fft.irfft(spec * tilt, n=n)
    shaped /= np.max(np.abs(shaped)) + 1e-6

    # Sub-air swell + Hann envelope
    env = np.sin(np.pi * (t / dur)) ** 1.6
    air_tone = 0.25 * np.sin(2 * np.pi * (140.0 + 180.0 * (t / dur)) * t)
    sig = (0.78 * shaped + air_tone) * env * 0.65
    # Slight stereo widening
    right = np.roll(sig, 18) * 0.96
    _write_stereo_wav(path, sig, right)


def _gen_ui_pop(path: Path) -> None:
    dur = 0.16
    n = int(SAMPLE_RATE * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    freq_env = 1340.0 * np.exp(-26.0 * t) + 520.0
    phase = 2 * np.pi * np.cumsum(freq_env) / SAMPLE_RATE
    tone = np.sin(phase) * np.exp(-28.0 * t)
    harmonic = 0.35 * np.sin(2.0 * phase) * np.exp(-42.0 * t)
    click = 0.25 * np.exp(-220.0 * t) * np.sin(2 * np.pi * 2400.0 * t)
    sig = (tone + harmonic + click) * 0.72
    _write_stereo_wav(path, sig, sig)


def _gen_cash_chime(path: Path) -> None:
    dur = 0.58
    n = int(SAMPLE_RATE * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)

    def bell(f: float, start: float, decay: float) -> np.ndarray:
        dt = np.maximum(t - start, 0.0)
        mask = (t >= start).astype(np.float64)
        mod = 0.35 * np.sin(2 * np.pi * (f * 2.41) * dt) * np.exp(-16.0 * dt)
        core = np.sin(2 * np.pi * f * dt + mod) + 0.35 * np.sin(2 * np.pi * (f * 2.0) * dt)
        return mask * core * np.exp(-decay * dt)

    c1 = bell(1318.51, 0.00, 9.5)   # E6
    c2 = bell(1975.53, 0.055, 8.5)  # B6
    c3 = bell(2637.02, 0.11, 7.2)   # E7
    sig = (c1 * 0.45 + c2 * 0.42 + c3 * 0.48) * 0.7
    left = sig * 0.98
    right = np.roll(sig, 24) * 0.98
    _write_stereo_wav(path, left, right)


def _gen_sub_bass_hit(path: Path) -> None:
    dur = 0.65
    n = int(SAMPLE_RATE * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)
    freq = 36.0 + 92.0 * np.exp(-18.0 * t)
    phase = 2 * np.pi * np.cumsum(freq) / SAMPLE_RATE
    sub = np.tanh(1.6 * np.sin(phase)) * np.exp(-4.6 * t)

    # Punch transient
    rng = np.random.default_rng(7)
    transient = rng.standard_normal(n) * np.exp(-85.0 * t) * 0.38
    mid_thump = 0.45 * np.sin(2 * np.pi * 165.0 * t) * np.exp(-26.0 * t)
    sig = (sub * 0.85 + transient + mid_thump) * 0.85
    _write_stereo_wav(path, sig, sig)


def _gen_default_bed(path: Path) -> None:
    # 24-second seamless dark obsidian ambient synth drone in D minor (D2, A2, F3, C4)
    dur = 24.0
    n = int(SAMPLE_RATE * dur)
    t = np.linspace(0.0, dur, n, endpoint=False)

    # Ensure exact integer cycle count for seamless looping
    def cycle_freq(target: float) -> float:
        return round(target * dur) / dur

    d2 = cycle_freq(73.42)
    a2 = cycle_freq(110.00)
    f3 = cycle_freq(174.61)
    c4 = cycle_freq(261.63)

    # Soft detuned pad layers + slow LFO shimmer
    lfo = 0.5 + 0.5 * np.sin(2 * np.pi * (2.0 / dur) * t)
    sub = 0.36 * np.sin(2 * np.pi * d2 * t)
    fifth = 0.24 * np.sin(2 * np.pi * a2 * t + 0.3)
    pad_l = (
        0.18 * np.sin(2 * np.pi * f3 * t)
        + 0.10 * np.sin(2 * np.pi * (f3 + 1.0 / dur) * t)
        + 0.08 * np.sin(2 * np.pi * c4 * t) * (0.4 + 0.6 * lfo)
    )
    pad_r = (
        0.18 * np.sin(2 * np.pi * f3 * t + 0.6)
        + 0.10 * np.sin(2 * np.pi * (f3 - 1.0 / dur) * t)
        + 0.08 * np.sin(2 * np.pi * c4 * t + 0.4) * (0.4 + 0.6 * (1.0 - lfo))
    )
    # Subtle 120 BPM muted pulse
    beat_env = np.exp(-9.0 * ((t * 2.0) % 1.0)) * 0.12
    pulse = beat_env * np.sin(2 * np.pi * d2 * t)

    left = (sub + fifth + pad_l + pulse) * 0.42
    right = (sub + fifth + pad_r + pulse) * 0.42
    _write_stereo_wav(path, left, right)


def ensure_audio_assets() -> None:
    ensure_directories()
    generators = {
        SFX_DIR / "whoosh_clean.wav": _gen_whoosh,
        SFX_DIR / "ui_pop_crisp.wav": _gen_ui_pop,
        SFX_DIR / "cash_chime.wav": _gen_cash_chime,
        SFX_DIR / "sub_bass_hit.wav": _gen_sub_bass_hit,
        MUSIC_DIR / "default_bed.wav": _gen_default_bed,
    }
    for file_path, fn in generators.items():
        if not file_path.exists() or file_path.stat().st_size < 1024:
            fn(file_path)

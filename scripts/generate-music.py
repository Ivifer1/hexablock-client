#!/usr/bin/env python3
"""
Generate seamless-loop background music tracks for HexaBlock Suite.

Produces three stereo AAC (.m4a) loops in assets/audio/:
  - music-menu.m4a      (72 BPM, Cmaj9 / Am9 / Fmaj9 / G6 — warm ambient menu)
  - music-gameplay.m4a  (84 BPM, Dmaj9 / Bm7 / Gmaj7 / A6 — focused puzzle flow)
  - music-relic.m4a     (78 BPM, Dm9 / Bbmaj7 / Gm9 / A7sus4 — mystical roguelike)

Uses only Python stdlib + macOS `afconvert` (falls back to keeping .wav if afconvert is unavailable).
"""

from __future__ import annotations

import math
import os
import shutil
import struct
import subprocess
import tempfile
import wave
from pathlib import Path

SAMPLE_RATE = 44100
TWO_PI = 2.0 * math.pi


def midi_to_hz(midi: float) -> float:
    return 440.0 * (2.0 ** ((midi - 69.0) / 12.0))


def add_wrapped_sample(buf: list[float], idx: int, val: float) -> None:
    buf[idx % len(buf)] += val


def render_pad_chord(
    left: list[float],
    right: list[float],
    start_sec: float,
    dur_sec: float,
    midi_notes: list[int],
    amp: float,
    lfo_hz: float = 0.25,
    warmth: float = 0.22,
) -> None:
    """Render a warm, slowly breathing stereo pad chord with seamless loop wrapping."""
    total = len(left)
    start_i = int(start_sec * SAMPLE_RATE)
    attack_s = min(0.85, dur_sec * 0.28)
    release_s = min(1.1, dur_sec * 0.35)
    total_dur = dur_sec + release_s
    n_samples = int(total_dur * SAMPLE_RATE)
    per_note = amp / max(len(midi_notes), 1)

    for note_idx, midi in enumerate(midi_notes):
        base_hz = midi_to_hz(midi)
        # Subtle stereo detune & pan per voice
        pan = -0.35 + 0.7 * (note_idx / max(len(midi_notes) - 1, 1))
        g_l = math.cos((pan + 1.0) * math.pi * 0.25)
        g_r = math.sin((pan + 1.0) * math.pi * 0.25)
        detune_hz = base_hz * (1.0 + (note_idx - 1.5) * 0.0014)

        for k in range(n_samples):
            t = k / SAMPLE_RATE
            if t < attack_s:
                env = 0.5 - 0.5 * math.cos(math.pi * (t / attack_s))
            elif t < dur_sec:
                env = 1.0
            else:
                rel_u = (t - dur_sec) / release_s
                env = 0.5 + 0.5 * math.cos(math.pi * min(rel_u, 1.0))

            breath = 0.88 + 0.12 * math.sin(TWO_PI * lfo_hz * t + note_idx * 1.1)
            # Warm electric-piano/pad harmonic blend (fundamental + gentle 2nd + whisper 3rd)
            s = (
                0.72 * math.sin(TWO_PI * base_hz * t)
                + 0.28 * math.sin(TWO_PI * detune_hz * t)
                + warmth * math.sin(TWO_PI * (base_hz * 2.0) * t) * math.exp(-t * 0.55)
                + (warmth * 0.3) * math.sin(TWO_PI * (base_hz * 3.0) * t) * math.exp(-t * 1.1)
            )
            sample = s * env * breath * per_note
            idx = (start_i + k) % total
            left[idx] += sample * g_l
            right[idx] += sample * g_r


def render_pluck(
    left: list[float],
    right: list[float],
    start_sec: float,
    midi: int,
    amp: float,
    decay_sec: float = 0.65,
    pan: float = 0.0,
    timbre: str = "kalimba",
) -> None:
    """Render a soft kalimba, marimba, or mystical bell pluck with wrapped tail."""
    total = len(left)
    start_i = int(start_sec * SAMPLE_RATE)
    hz = midi_to_hz(midi)
    dur = decay_sec * 3.4
    n_samples = int(dur * SAMPLE_RATE)

    g_l = math.cos((pan + 1.0) * math.pi * 0.25)
    g_r = math.sin((pan + 1.0) * math.pi * 0.25)

    for k in range(n_samples):
        t = k / SAMPLE_RATE
        attack = min(1.0, t / 0.006)
        env = attack * math.exp(-t / decay_sec)
        if timbre == "kalimba":
            # Woody fundamental + bright fast-decaying 2nd & 2.92x tine overtone
            s = (
                0.78 * math.sin(TWO_PI * hz * t)
                + 0.18 * math.sin(TWO_PI * (hz * 2.0) * t) * math.exp(-t / (decay_sec * 0.35))
                + 0.09 * math.sin(TWO_PI * (hz * 2.92) * t) * math.exp(-t / 0.055)
            )
        elif timbre == "marimba":
            # Hollow warm marimba: strong fundamental + subtle 4th harmonic click
            s = (
                0.85 * math.sin(TWO_PI * hz * t)
                + 0.16 * math.sin(TWO_PI * (hz * 4.0) * t) * math.exp(-t / 0.045)
                + 0.06 * math.sin(TWO_PI * (hz * 2.0) * t) * math.exp(-t / 0.14)
            )
        else:
            # Mystical celesta / relic chime: crystalline 2nd + shimmer 3.01x overtone
            s = (
                0.68 * math.sin(TWO_PI * hz * t)
                + 0.22 * math.sin(TWO_PI * (hz * 2.0) * t) * math.exp(-t / (decay_sec * 0.7))
                + 0.12 * math.sin(TWO_PI * (hz * 3.008) * t) * math.exp(-t / (decay_sec * 0.45))
            )
        val = s * env * amp
        idx = (start_i + k) % total
        left[idx] += val * g_l
        right[idx] += val * g_r


def render_bass(
    left: list[float],
    right: list[float],
    start_sec: float,
    dur_sec: float,
    midi: int,
    amp: float,
) -> None:
    """Render a soft, rounded sub-bass note (centered)."""
    total = len(left)
    start_i = int(start_sec * SAMPLE_RATE)
    hz = midi_to_hz(midi)
    n_samples = int((dur_sec + 0.25) * SAMPLE_RATE)
    for k in range(n_samples):
        t = k / SAMPLE_RATE
        attack = min(1.0, t / 0.035)
        if t < dur_sec:
            env = attack * (0.75 + 0.25 * math.exp(-t * 1.4))
        else:
            env = attack * 0.75 * max(0.0, 1.0 - (t - dur_sec) / 0.25)
        s = 0.85 * math.sin(TWO_PI * hz * t) + 0.15 * math.sin(TWO_PI * hz * 2.0 * t)
        val = s * env * amp
        idx = (start_i + k) % total
        left[idx] += val * 0.707
        right[idx] += val * 0.707


def render_soft_tick(
    left: list[float],
    right: list[float],
    start_sec: float,
    amp: float,
    pan: float = 0.0,
    pitch_hz: float = 2400.0,
) -> None:
    """Render a very subtle, organic muted percussive tick (no harsh noise)."""
    total = len(left)
    start_i = int(start_sec * SAMPLE_RATE)
    n_samples = int(0.045 * SAMPLE_RATE)
    g_l = math.cos((pan + 1.0) * math.pi * 0.25)
    g_r = math.sin((pan + 1.0) * math.pi * 0.25)
    for k in range(n_samples):
        t = k / SAMPLE_RATE
        env = math.exp(-t / 0.008)
        s = 0.6 * math.sin(TWO_PI * pitch_hz * t) + 0.4 * math.sin(TWO_PI * (pitch_hz * 1.47) * t)
        val = s * env * amp
        idx = (start_i + k) % total
        left[idx] += val * g_l
        right[idx] += val * g_r


def apply_ping_pong_delay(
    left: list[float],
    right: list[float],
    delay_sec: float,
    feedback: float = 0.28,
    wet: float = 0.26,
) -> None:
    """Apply a circular ping-pong delay that wraps cleanly around the loop boundary."""
    n = len(left)
    d = int(delay_sec * SAMPLE_RATE) % n
    out_l = left[:]
    out_r = right[:]
    tap_l = left[:]
    tap_r = right[:]
    gain = wet
    for _ in range(3):
        next_l = [0.0] * n
        next_r = [0.0] * n
        for i in range(n):
            j = (i + d) % n
            next_l[j] = tap_r[i] * gain
            next_r[j] = tap_l[i] * gain
            out_l[j] += next_l[j]
            out_r[j] += next_r[j]
        tap_l, tap_r = next_l, next_r
        gain *= feedback
    left[:] = out_l
    right[:] = out_r


def soft_limit_and_normalize(left: list[float], right: list[float], target_peak: float = 0.72) -> None:
    """Apply gentle tanh saturation and peak normalization for warm, non-clipping audio."""
    peak = max(max(abs(x) for x in left), max(abs(x) for x in right), 1e-6)
    scale = target_peak / peak
    for i in range(len(left)):
        left[i] = math.tanh(left[i] * scale * 1.15) * 0.92
        right[i] = math.tanh(right[i] * scale * 1.15) * 0.92


def build_menu_track() -> tuple[list[float], list[float]]:
    """72 BPM, 4 bars (16 beats = 13.333s) — warm ambient Cmaj9 -> Am9 -> Fmaj9 -> G6."""
    bpm = 72.0
    beat = 60.0 / bpm
    total_sec = 16.0 * beat
    n = int(round(total_sec * SAMPLE_RATE))
    left = [0.0] * n
    right = [0.0] * n

    chords = [
        (0, [48, 55, 59, 62, 64]),  # Cmaj9
        (4, [45, 52, 55, 59, 60]),  # Am9
        (8, [41, 48, 52, 55, 57]),  # Fmaj9
        (12, [43, 50, 55, 59, 62]), # G6/9
    ]
    for b, notes in chords:
        render_pad_chord(left, right, b * beat, 3.9 * beat, notes, amp=0.36, lfo_hz=0.22, warmth=0.2)
        render_bass(left, right, b * beat, 3.6 * beat, notes[0] - 12, amp=0.20)

    # Gentle floating kalimba melody (C major pentatonic)
    melody = [
        (0.5, 72, -0.3), (1.5, 76, 0.25), (2.5, 79, -0.2), (3.5, 74, 0.3),
        (4.5, 72, -0.25), (5.5, 71, 0.2), (6.5, 76, -0.3), (7.5, 72, 0.25),
        (8.5, 69, -0.2), (9.5, 72, 0.3), (10.5, 76, -0.25), (11.5, 79, 0.2),
        (12.5, 74, -0.3), (13.5, 71, 0.25), (14.5, 74, -0.15), (15.5, 76, 0.15),
    ]
    for b, midi, pan in melody:
        render_pluck(left, right, b * beat, midi, amp=0.19, decay_sec=0.85, pan=pan, timbre="kalimba")

    apply_ping_pong_delay(left, right, delay_sec=beat * 0.75, feedback=0.35, wet=0.26)
    soft_limit_and_normalize(left, right, target_peak=0.68)
    return left, right


def build_gameplay_track() -> tuple[list[float], list[float]]:
    """84 BPM, 4 bars (16 beats = 11.428s) — focused marimba/kalimba puzzle flow in D major."""
    bpm = 84.0
    beat = 60.0 / bpm
    total_sec = 16.0 * beat
    n = int(round(total_sec * SAMPLE_RATE))
    left = [0.0] * n
    right = [0.0] * n

    chords = [
        (0, [50, 57, 61, 64, 66]),  # Dmaj9
        (4, [47, 54, 57, 61, 62]),  # Bm9
        (8, [43, 50, 54, 57, 59]),  # Gmaj9
        (12, [45, 52, 57, 61, 64]), # A6/9
    ]
    for b, notes in chords:
        render_pad_chord(left, right, b * beat, 3.85 * beat, notes, amp=0.27, lfo_hz=0.3, warmth=0.16)
        render_bass(left, right, b * beat, 1.7 * beat, notes[0] - 12, amp=0.22)
        render_bass(left, right, (b + 2.0) * beat, 1.5 * beat, notes[0] - 12, amp=0.16)

    # Rhythmic marimba ostinato (steady, hypnotic, non-intrusive)
    ostinato_bars = [
        [62, 66, 69, 66, 74, 69, 66, 69],  # D
        [59, 62, 66, 62, 71, 66, 62, 66],  # Bm
        [55, 59, 62, 59, 67, 62, 59, 62],  # G
        [57, 61, 64, 61, 69, 64, 61, 64],  # A
    ]
    for bar_idx, seq in enumerate(ostinato_bars):
        for step_idx, midi in enumerate(seq):
            t_beat = bar_idx * 4.0 + step_idx * 0.5
            accent = 0.19 if step_idx % 2 == 0 else 0.13
            pan = -0.28 if step_idx % 2 == 0 else 0.28
            render_pluck(left, right, t_beat * beat, midi, amp=accent, decay_sec=0.42, pan=pan, timbre="marimba")

    # Gentle upper sparkle counter-melody
    sparkles = [
        (1.0, 78, 0.35), (3.0, 76, -0.35),
        (5.0, 74, 0.3), (7.0, 73, -0.3),
        (9.0, 74, 0.35), (11.0, 78, -0.35),
        (13.0, 76, 0.3), (15.0, 73, -0.3),
    ]
    for b, midi, pan in sparkles:
        render_pluck(left, right, b * beat, midi, amp=0.12, decay_sec=0.65, pan=pan, timbre="kalimba")

    # Subtle organic pulse ticks on offbeats
    for b in range(16):
        render_soft_tick(left, right, (b + 0.5) * beat, amp=0.045, pan=(-0.2 if b % 2 == 0 else 0.2), pitch_hz=2100.0)

    apply_ping_pong_delay(left, right, delay_sec=beat * 0.5, feedback=0.3, wet=0.22)
    soft_limit_and_normalize(left, right, target_peak=0.68)
    return left, right


def build_relic_track() -> tuple[list[float], list[float]]:
    """78 BPM, 4 bars (16 beats = 12.307s) — mystical roguelike D Dorian/Aeolian atmosphere."""
    bpm = 78.0
    beat = 60.0 / bpm
    total_sec = 16.0 * beat
    n = int(round(total_sec * SAMPLE_RATE))
    left = [0.0] * n
    right = [0.0] * n

    chords = [
        (0, [50, 53, 57, 60, 64]),  # Dm9
        (4, [46, 53, 57, 60, 62]),  # Bbmaj9
        (8, [43, 50, 53, 57, 58]),  # Gm9
        (12, [45, 52, 55, 57, 62]), # A7sus4
    ]
    for b, notes in chords:
        render_pad_chord(left, right, b * beat, 3.95 * beat, notes, amp=0.36, lfo_hz=0.18, warmth=0.28)
        # Deep hypnotic roguelike pulse bass
        render_bass(left, right, b * beat, 1.4 * beat, notes[0] - 12, amp=0.26)
        render_bass(left, right, (b + 1.5) * beat, 1.0 * beat, notes[0] - 12, amp=0.15)
        render_bass(left, right, (b + 3.0) * beat, 0.9 * beat, notes[0] - 12, amp=0.18)

    # Crystalline relic chime arpeggio
    chime_pattern = [
        (0.0, 74, -0.35), (0.75, 77, 0.35), (1.5, 81, -0.25), (2.5, 76, 0.25), (3.25, 72, -0.3),
        (4.0, 70, 0.35), (4.75, 74, -0.35), (5.5, 77, 0.25), (6.5, 81, -0.25), (7.25, 74, 0.3),
        (8.0, 74, -0.35), (8.75, 70, 0.35), (9.5, 77, -0.25), (10.5, 74, 0.25), (11.25, 69, -0.3),
        (12.0, 76, 0.35), (12.75, 74, -0.35), (13.5, 72, 0.25), (14.5, 69, -0.25), (15.25, 73, 0.3),
    ]
    for b, midi, pan in chime_pattern:
        render_pluck(left, right, b * beat, midi, amp=0.17, decay_sec=0.95, pan=pan, timbre="bell")

    # Subtle ritualistic muted ticks
    for b in range(16):
        if b % 4 in (0, 2, 3):
            render_soft_tick(left, right, (b + 0.5) * beat, amp=0.04, pan=0.15 if b % 2 == 0 else -0.15, pitch_hz=1650.0)

    apply_ping_pong_delay(left, right, delay_sec=beat * 0.75, feedback=0.42, wet=0.32)
    soft_limit_and_normalize(left, right, target_peak=0.68)
    return left, right


def write_wav(path: Path, left: list[float], right: list[float]) -> None:
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        frames = bytearray()
        for l_s, r_s in zip(left, right):
            l_i = max(-32767, min(32767, int(l_s * 32767.0)))
            r_i = max(-32767, min(32767, int(r_s * 32767.0)))
            frames += struct.pack("<hh", l_i, r_i)
        wf.writeframes(bytes(frames))


def export_track(name: str, left: list[float], right: list[float], out_dir: Path) -> Path:
    afconvert = shutil.which("afconvert")
    if afconvert:
        with tempfile.TemporaryDirectory() as tmp:
            wav_path = Path(tmp) / f"{name}.wav"
            write_wav(wav_path, left, right)
            m4a_path = out_dir / f"{name}.m4a"
            subprocess.run(
                [afconvert, "-f", "m4af", "-d", "aac", "-b", "128000", str(wav_path), str(m4a_path)],
                check=True,
            )
            return m4a_path
    wav_out = out_dir / f"{name}.wav"
    write_wav(wav_out, left, right)
    return wav_out


def main() -> None:
    repo_root = Path(__file__).resolve().parent.parent
    out_dir = repo_root / "assets" / "audio"
    out_dir.mkdir(parents=True, exist_ok=True)

    tracks = [
        ("music-menu", build_menu_track),
        ("music-gameplay", build_gameplay_track),
        ("music-relic", build_relic_track),
    ]
    for name, builder in tracks:
        left, right = builder()
        out_path = export_track(name, left, right, out_dir)
        size_kb = os.path.getsize(out_path) / 1024.0
        print(f"Generated {out_path.relative_to(repo_root)} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()

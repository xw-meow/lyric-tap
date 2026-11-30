#!/usr/bin/env python3
"""Generate the 60-second demo track for LyricTap.

Pure standard-library synthesis: warm pads, a soft beat, and a singable lead
line used to demonstrate lyric alignment. Output is a 44.1 kHz stereo WAV;
the repo ships a compressed AAC version.
"""
from __future__ import annotations

import math
import random
import struct
import wave
from array import array
from pathlib import Path

SR = 44_100
DURATION = 60.0
N = int(SR * DURATION)
BEAT = 60.0 / 96.0
BAR = BEAT * 4
rng = random.Random(17)

left = array("f", [0.0]) * N
right = array("f", [0.0]) * N


def midi(n: float) -> float:
    return 440.0 * (2.0 ** ((n - 69) / 12.0))


def pan_gains(pan: float) -> tuple[float, float]:
    """Equal-power pan, pan in [-1, 1]."""
    angle = (pan + 1.0) * math.pi / 4.0
    return math.cos(angle), math.sin(angle)


def add_sample(i: int, value: float, pan: float = 0.0) -> None:
    if 0 <= i < N:
        gl, gr = pan_gains(pan)
        left[i] += value * gl
        right[i] += value * gr


# Warm, slightly detuned chord pad -------------------------------------------------
CHORDS = [
    ("Am7", 45, [57, 60, 64, 67]),
    ("Fmaj7", 41, [53, 57, 60, 64]),
    ("Cmaj7", 48, [55, 59, 60, 64]),
    ("G6", 43, [55, 59, 62, 64]),
]

for bar in range(24):
    chord_name, root, notes = CHORDS[bar % 4]
    start = bar * BAR
    length = BAR + 0.5
    n_start = int(start * SR)
    n_len = int(length * SR)
    for note_i, note in enumerate(notes):
        detune = (note_i - 1.5) * 0.045
        freq = midi(note) * (1.0 + detune / 100.0)
        pan = -0.35 + note_i * 0.22
        gl, gr = pan_gains(pan)
        for j in range(n_len):
            t = j / SR
            env = min(1.0, t / 0.65) * math.exp(-0.055 * max(0.0, t - 0.9))
            if t > length - 0.75:
                env *= max(0.0, (length - t) / 0.75)
            phase = 2.0 * math.pi * freq * t
            tremolo = 1.0 + 0.035 * math.sin(2.0 * math.pi * 0.13 * t + note_i)
            tone = (
                math.sin(phase + detune)
                + 0.22 * math.sin(2.0 * phase + 0.2)
                + 0.08 * math.sin(3.0 * phase + 0.4)
            )
            v = tone * env * 0.034 * tremolo
            idx = n_start + j
            if idx < N:
                left[idx] += v * gl
                right[idx] += v * gr

# Low, round bass ------------------------------------------------------------------
for bar in range(24):
    chord_name, root, notes = CHORDS[bar % 4]
    base = midi(root - 12)
    for beat in range(4):
        start = bar * BAR + beat * BEAT
        length = 0.48 if beat % 2 == 0 else 0.32
        n_start = int(start * SR)
        n_len = int(length * SR)
        for j in range(n_len):
            t = j / SR
            env = min(1.0, t / 0.012) * math.exp(-4.2 * t)
            phase = 2.0 * math.pi * base * t
            v = (math.sin(phase) + 0.2 * math.sin(2 * phase)) * env * 0.2
            idx = n_start + j
            if idx < N:
                left[idx] += v * 0.92
                right[idx] += v * 0.92

# Drums ---------------------------------------------------------------------------
def add_kick(start: float, gain: float) -> None:
    n_start = int(start * SR)
    n_len = int(0.42 * SR)
    for j in range(n_len):
        t = j / SR
        env = math.exp(-13.0 * t)
        freq = 48.0 + 86.0 * math.exp(-34.0 * t)
        v = math.sin(2.0 * math.pi * freq * t) * env * gain
        idx = n_start + j
        if idx < N:
            left[idx] += v
            right[idx] += v


def add_snare(start: float, gain: float) -> None:
    n_start = int(start * SR)
    n_len = int(0.26 * SR)
    prev = 0.0
    for j in range(n_len):
        t = j / SR
        white = rng.uniform(-1.0, 1.0)
        # one-pole high-pass for airy noise
        hp = white - prev * 0.94
        prev = white
        body = math.sin(2.0 * math.pi * 183.0 * t) * math.exp(-16.0 * t) * 0.22
        env = math.exp(-17.0 * t)
        v = (hp * 0.33 + body) * env * gain
        idx = n_start + j
        if idx < N:
            left[idx] += v * 0.9
            right[idx] += v * 0.88


def add_hat(start: float, gain: float, pan: float) -> None:
    n_start = int(start * SR)
    n_len = int(0.075 * SR)
    prev = 0.0
    gl, gr = pan_gains(pan)
    for j in range(n_len):
        t = j / SR
        white = rng.uniform(-1.0, 1.0)
        hp = white - prev * 0.72
        prev = white
        env = math.exp(-55.0 * t)
        v = hp * env * gain
        idx = n_start + j
        if idx < N:
            left[idx] += v * gl
            right[idx] += v * gr


for bar in range(24):
    bar_start = bar * BAR
    if bar >= 2:
        for beat in (0, 2):
            add_kick(bar_start + beat * BEAT, 0.55 if bar >= 4 else 0.32)
        for beat in (1, 3):
            add_snare(bar_start + beat * BEAT, 0.25 if bar >= 4 else 0.12)
        if bar >= 4:
            for half in range(8):
                add_hat(bar_start + half * BEAT / 2, 0.07 if half % 2 else 0.11, -0.25 if half % 2 else 0.25)

# Vinyl texture -------------------------------------------------------------------
prev = 0.0
for i in range(N):
    t = i / SR
    white = rng.uniform(-1.0, 1.0)
    lp = prev * 0.995 + white * 0.005
    prev = lp
    bed = lp * 0.012
    left[i] += bed
    right[i] += bed

# Occasional crackle
for _ in range(340):
    start = rng.uniform(0, DURATION)
    n_start = int(start * SR)
    amp = rng.uniform(0.004, 0.02)
    for j in range(rng.randint(8, 42)):
        idx = n_start + j
        if idx < N:
            v = amp * math.exp(-j / 12.0) * (1 if j % 2 == 0 else -1)
            left[idx] += v
            right[idx] += v * 0.7

# Lead phrases --------------------------------------------------------------------
# Each tuple is (midi note, duration in beats). The phrases are designed to sit
# above one lyric line each: 9 phrases of roughly 3.3 seconds.
PHRASES = [
    [(69, 1.0), (72, 1.0), (74, 1.5), (72, 0.5), (69, 1.5)],
    [(67, 1.0), (69, 1.0), (72, 1.5), (69, 1.0), (67, 1.0)],
    [(64, 1.0), (67, 1.0), (69, 1.5), (72, 1.5), (69, 1.0)],
    [(72, 1.0), (74, 1.0), (76, 1.5), (74, 1.0), (72, 1.0)],
    [(69, 1.0), (72, 1.0), (76, 1.5), (74, 1.0), (72, 1.0)],
    [(67, 1.0), (69, 1.0), (72, 1.5), (69, 1.5), (67, 1.0)],
    [(64, 1.0), (67, 1.0), (72, 1.5), (69, 1.0), (67, 1.0)],
    [(69, 1.0), (67, 1.0), (64, 1.5), (67, 1.5), (69, 1.0)],
    [(64, 2.0), (67, 1.0), (69, 3.0)],
]

lead = array("f", [0.0]) * N


def add_lead_note(start: float, midi_note: int, length: float, gain: float = 0.16) -> None:
    n_start = int(start * SR)
    n_len = int(length * SR)
    freq = midi(midi_note)
    for j in range(n_len):
        t = j / SR
        attack = min(1.0, t / 0.055)
        release = max(0.0, min(1.0, (length - t) / 0.16))
        env = attack * release * (0.9 + 0.1 * math.exp(-2.0 * t))
        vibrato = 1.0 + 0.0055 * math.sin(2.0 * math.pi * 5.1 * t) * min(1.0, t / 0.45)
        phase = 2.0 * math.pi * freq * vibrato * t
        tone = (
            math.sin(phase)
            + 0.28 * math.sin(2.0 * phase + 0.15)
            + 0.11 * math.sin(3.0 * phase + 0.4)
            + 0.045 * math.sin(5.0 * phase)
        )
        lead[n_start + j] += tone * env * gain


for phrase_i, phrase in enumerate(PHRASES):
    t = 10.0 + phrase_i * 5.0 + 0.42
    for note_i, (note, beats) in enumerate(phrase):
        length = beats * BEAT * 0.92
        add_lead_note(t, note, length, 0.145 if note_i == 0 else 0.125)
        if phrase_i in (3, 4, 7) and note_i % 2 == 0:
            add_lead_note(t, note - 12, length, 0.025)
        t += beats * BEAT

# Ping-pong quarter-note delay on the lead
delay_samples = int(BEAT * SR)
for i in range(delay_samples, N):
    lead[i] += lead[i - delay_samples] * 0.23

for i in range(N):
    t = i / SR
    pan = 0.08 * math.sin(2.0 * math.pi * 0.07 * t)
    gl, gr = pan_gains(pan)
    left[i] += lead[i] * gl
    right[i] += lead[i] * gr

# Soft master saturation + normalize ----------------------------------------------
peak = 1e-9
for i in range(N):
    left[i] = math.tanh(left[i] * 1.18)
    right[i] = math.tanh(right[i] * 1.18)
    peak = max(peak, abs(left[i]), abs(right[i]))

scale = 0.88 / peak
out = Path(__file__).resolve().parent.parent / "public" / "demo" / "night-flight.wav"
out.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(out), "wb") as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    frames = bytearray()
    for i in range(N):
        l = int(max(-1.0, min(1.0, left[i] * scale)) * 32767)
        r = int(max(-1.0, min(1.0, right[i] * scale)) * 32767)
        frames += struct.pack("<hh", l, r)
    wf.writeframes(frames)

print(f"wrote {out} ({out.stat().st_size / 1024 / 1024:.1f} MB)")

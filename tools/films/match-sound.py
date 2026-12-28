# Makes the match cut film's sound from nothing: python tools/films/match-sound.py <out.wav> [--measure]
# Needs numpy. The times are those of apps/docs/app/frames/match/cuts.ts.
#
# Small clicks lead, one where something is really touched. What only moves by itself has no click: the pulse carries it.
# Under them a light pulse sets the pace. It's one soft note, and brushed paper between, and it dips for each click.
# It never stops: it's lighter at the donut, opens at the globe, and its last step is the closing sound of the name.
import sys, wave
import numpy as np

SR, LONG = 48000, 20.0
N = int(SR * LONG)
rng = np.random.default_rng(11)
stems = {name: np.zeros((N, 2)) for name in ("near", "ring", "pulse", "air")}
touches = []  # when, and how much the pulse makes room for it
D, E, FS, A, B = 293.66, 329.63, 369.99, 440.0, 493.88  # from middle D


def clock(seconds):
    return np.arange(int(seconds * SR)) / SR


def ease(x):
    return np.sin(np.clip(x, 0, 1) * np.pi / 2) ** 2


def glide(x):
    """The curve the film's pointer moves on."""
    x = np.clip(x, 0, 1)
    return x**3 * (x * (x * 6 - 15) + 10)


def band(sound, low, high):
    size = len(sound) + SR // 10
    f = np.fft.rfftfreq(size, 1 / SR) + 1e-6
    keep = 1 / np.sqrt(1 + (low / f) ** 4) / np.sqrt(1 + (f / high) ** 4)
    return np.fft.irfft(np.fft.rfft(sound, size) * keep, size)[: len(sound)]


def put(stem, at, sound, gain=1.0, pan=0.0):
    if sound.ndim == 1:
        turn = (pan + 1) * np.pi / 4
        sound = np.stack([sound * np.cos(turn), sound * np.sin(turn)], 1)
    start = int(at * SR)
    sound = sound[: max(0, N - start)]
    stems[stem][start : start + len(sound)] += sound * gain


def struck(rings, seconds, contact, soft=0.0015, bright=5200):
    """Something solid, touched. rings: (pitch, loudness, how fast it dies)."""
    t = clock(seconds)
    body = sum(a * np.sin(2 * np.pi * p * rng.uniform(0.994, 1.006) * t) * np.exp(-t * d) for p, a, d in rings)
    touch = band(rng.normal(size=len(t)), 500, bright) * np.exp(-t / 0.003) * contact
    return (body + touch) * ease(t / soft) * ease((seconds - t) / 0.02)


# ---- The palette. Names as sound designers use them.
def click(at, size=1.0, back=0.08, gain=1.0, pan=0.0):
    """Two contacts, down and up, with a body: something was really pressed."""
    down = struck([(210 / size, 0.8, 62), (520 / size, 0.55, 105), (1240 / size, 0.24, 190), (2500 / size, 0.08, 320)], 0.15, 0.55)
    up = struck([(330 / size, 0.4, 120), (1310 / size, 0.24, 230), (2900 / size, 0.07, 340)], 0.09, 0.34, 0.001)
    touches.append((at, 1))
    put("near", at, down, gain, pan)
    put("near", at + back, up, gain * 0.5, pan)


def thock(at, pitch=185, gain=1.0, pan=0.0):
    """A rounded knock, short and dry: it has arrived."""
    touches.append((at, 1))
    put("near", at, struck([(pitch, 1, 46), (pitch * 2.4, 0.4, 95), (pitch * 4.9, 0.12, 180)], 0.18, 0.34), gain, pan)


def tick(at, pitch, gain=1.0, pan=0.0):
    put("near", at, struck([(pitch, 0.4, 210), (pitch * 2.62, 0.12, 330), (460, 0.25, 190)], 0.05, 0.3, 0.0008), gain, pan)


def pluck(at, pitch, gain=1.0, pan=0.0, long=9.0):
    """A clear bar of wood or glass, struck softly and left to ring."""
    rings = [(pitch, 1, long), (pitch * 2, 0.22, long * 2.1), (pitch * 3.93, 0.16, long * 4), (pitch * 9.2, 0.03, long * 12)]
    put("ring", at, struck(rings, min(1.6, 7 / long), 0.05, 0.003), gain, pan)


def brush(seconds, low, high, peak):
    """Paper or cloth, drawn past."""
    t = clock(seconds)
    x = t / seconds
    return band(rng.normal(size=len(t)), low, high) * np.where(x < peak, ease(x / peak), ease((1 - x) / (1 - peak)))


def pad(at, end, notes, opens, gain=1.0, into=0.5, out=0.7, stem="air"):
    """A held chord. opens: how bright it is, from 0 to 1, over its own time."""
    t = clock(end - at)
    light = np.interp(t, np.linspace(0, end - at, len(opens)), opens)
    sound = np.zeros((len(t), 2))
    for n, (pitch, loud) in enumerate(notes):
        for side in (0, 1):
            tone = 0
            wave_ = 2 * np.pi * pitch * (1 + (side - 0.5) * 0.0022) * t + rng.uniform(0, 6)
            for over in range(1, 7):
                if pitch * over < 3800:
                    tone = tone + np.sin(wave_ * over + over) / over**1.5 * light ** (over - 1)
            breathe = 1 + 0.12 * np.sin(2 * np.pi * (0.21 + n * 0.07) * t + side * 1.7 + n)
            sound[:, side] += tone * loud * breathe
    put(stem, at, sound * (ease(t / into) * ease((end - at - t) / out))[:, None], gain)


# ---- 0.0 Button. Trust: a click with a body, alone in the quiet. Then a small clear note for "saved".
click(0.26, 1.0, 0.08, 1.0)
pluck(0.76, A * 2, 0.2, 0.05, 10)

# ---- 1.2 Roll. Play: nothing is pressed. The pulse starts, and that's the feeling.
# ---- 2.1 Slide. Reaching, then arrival: taken hold of, drawn along felt, home with a thock.
tick(2.41, 640, 0.75, -0.35)
put("near", 2.46, brush(0.38, 300, 1500, 0.55), 0.16)
thock(2.83, 220, 0.85, 0.3)
tick(3.2, 1320, 0.4, 0.3)

# ---- 3.5 Pour, 4.3 Liquid. Ease: they're only pointed at, so no sound of their own.
# ---- 5.15 Hold. Patience, then relief: pressed in, small ticks close together as it fills, and it gives.
click(5.23, 1.12, 0.54, 0.7)
for n in range(7):
    tick(5.3 + 0.45 * (n / 7) ** 0.72, 520 + n * 55, 0.16 + n * 0.045, -0.24 + n * 0.08)
thock(5.76, 196, 0.95)
tick(6.02, 1175, 0.4, 0.05)

# ---- 6.35 Tabs. Order: a light click, and the pill lands.
click(6.61, 0.84, 0.07, 0.6, -0.1)
tick(6.88, 700, 0.35, 0.02)

# ---- 7.2 Switch. Certainty: the crispest click of all, and dry.
click(7.48, 0.76, 0.07, 0.95, 0.12)

# ---- 8.0 Slider. Precision: one tick for each degree it passes, a little higher each time.
x = np.linspace(0, 1, 6000)
said = np.round(15 + glide(x) * 8)
passes = 8.44 + 0.44 * x[1:][np.diff(said) > 0]
for n, moment in enumerate(passes):
    tick(moment, 880 * 2 ** (n / 12), 0.6 + 0.35 * n / len(passes) + rng.uniform(-0.06, 0.06), -0.2 + n * 0.06)
thock(8.92, 262, 0.35, 0.25)

# ---- 9.1 Colour. Warmth: taken hold of and let go. Between, the chord behind opens as the green deepens.
tick(9.52, 560, 0.5, -0.12)
tick(10.16, 700, 0.5, 0.0)

# ---- 10.4 Pages. Lightness: a quick, high click.
click(10.7, 0.72, 0.07, 0.62, 0.05)

# ---- 11.15 Calendar. Looking forward: a finger on paper, and the day lands.
put("near", 11.67, struck([(300, 0.7, 75), (680, 0.3, 130)], 0.11, 0.5, 0.002, 3000), 0.85, 0.12)
touches.append((11.67, 0.8))
tick(11.85, 990, 0.5, 0.15)

# ---- 12.15 Chat. Closeness: it's sent, and two soft notes answer.
click(12.57, 0.9, 0.07, 0.8, 0.2)
pluck(13.07, A, 0.14, -0.2, 9)
pluck(13.18, D * 2, 0.14, -0.14, 8)

# ---- 13.55 Donut. Calm: nothing is touched, and the pulse goes on, a little lighter.
# ---- 14.5 Globe. Wonder: no hit. The chord behind opens wide and light, and the pulse goes on under it.
# ---- 15.45 Expand. Release, 16.3 Input and 16.75 Date. Momentum: the pulse alone.
# ---- 17.2 Copy. The first click again: it's what you came for.
click(17.54, 1.0, 0.08, 1.0)

# ---- 17.86 The name. Quiet pride: one closing sound. A warm bar with its fifth and its octave, left to ring.
for pitch, loud, side, long, late in ((D, 0.4, -0.12, 2.3, 0), (A, 0.26, 0.22, 2.5, 0.012), (D * 2, 0.25, -0.25, 2.6, 0.024), (FS * 2, 0.13, 0.3, 3.2, 0.04), (D / 2, 0.22, 0, 2.4, 0)):
    pluck(17.9 + late, pitch, loud, side, long)

# ---- The pulse. 106.25 to the minute: ten of the cuts and seven of the touches fall within a frame or three of it.
STEP = 60 / 106.25 / 2
first = 17.9 - 60 * STEP
for n in range(60):
    at = first + n * STEP
    if at < 1.0:
        continue
    light = 0.82 if 13.4 < at < 14.4 else 1
    place = n % 8
    if place in (0, 3, 6):  # one note, long, long, short
        loud = {0: 1, 3: 0.7, 6: 0.82}[place] * min(1, 0.45 + (at - 1) * 0.3) * light
        note = D if place != 6 else A * 0.5
        rings = [(note, 1, 15), (note * 2, 0.3, 26), (note * 3.93, 0.1, 60)]
        put("pulse", at + rng.uniform(-0.003, 0.003), struck(rings, 0.34, 0.05, 0.004, 2400), loud, -0.12 + 0.12 * (place == 3))
    if at > 2.2 and place % 2:  # brushed paper, between
        put("pulse", at + rng.uniform(-0.004, 0.004), brush(0.07, 2200, 6500, 0.25), 0.2 * light * rng.uniform(0.75, 1.1), 0.25)

# ---- The air behind it: thin at first, warm with the colour, wide with the globe.
pad(1.1, 10.3, [(D / 2, 0.4), (A / 2, 0.7), (A, 0.4), (E * 2, 0.1)], [0.2, 0.35, 0.3, 0.35], 0.3, 1.8, 0.9)
pad(8.9, 15.1, [(D / 2, 0.4), (A / 2, 0.7), (FS, 0.6), (A, 0.4), (E * 2, 0.2)], [0.1, 0.6, 0.5, 0.45, 0.42], 0.46, 1.0, 0.9)
pad(14.2, 18.4, [(A / 2, 0.6), (D, 0.7), (FS, 0.6), (B, 0.5), (E * 2, 0.3), (FS * 2, 0.24)], [0.55, 0.75, 0.6, 0.45], 0.36, 0.9, 0.45)
pad(17.88, 20.0, [(A / 2, 0.5), (D, 0.7), (FS, 0.4), (A, 0.4)], [0.5, 0.35, 0.15], 0.34, 0.25, 1.6)


def room(sound, seconds, bright, before):
    t = clock(seconds)
    size = len(sound) + len(t)
    out = np.zeros_like(sound)
    for side in (0, 1):
        tail = band(rng.normal(size=len(t)), 200, bright) * np.exp(-t * 6.9 / seconds)
        tail = np.concatenate([np.zeros(int(before * SR)), tail])[: len(t)]
        tail /= np.sqrt((tail**2).sum())
        out[:, side] = np.fft.irfft(np.fft.rfft(sound[:, side], size) * np.fft.rfft(tail, size), size)[: len(sound)]
    return out


# How loud each is, and how much of the small and of the large room is around it.
MIX = {"near": (0.62, 0.16, 0.03), "ring": (0.42, 0.12, 0.3), "pulse": (0.145, 0.15, 0.1), "air": (0.075, 0, 0.12)}
t = clock(LONG)
# Whatever is behind steps back for a click, and comes in again over a fifth of a second.
behind = np.ones(N)
for at, much in touches:
    since = t - at
    behind *= 1 - 0.42 * much * np.where(since < 0, ease((since + 0.02) / 0.02), np.exp(-np.maximum(since, 0) / 0.09))
mix = 0
for name, (loud, small, large) in MIX.items():
    dry = stems[name] * loud
    if name in ("pulse", "air"):
        dry = dry * behind[:, None]
    mix = mix + dry + room(dry, 0.3, 6000, 0.004) * small + room(dry, 1.7, 3800, 0.02) * large
mix = np.stack([band(mix[:, side], 70, 12500) for side in (0, 1)], 1)
mix *= ease((LONG - t) / 0.7)[:, None]

# Turned up, and the few highest points held under the ceiling.
GAIN, CEILING, BLOCK = 2.85, 0.85, 48
mix *= GAIN
peak = np.abs(mix).max(1).reshape(-1, BLOCK).max(1)
need = np.minimum(1, CEILING / np.maximum(peak, 1e-9))
need = np.lib.stride_tricks.sliding_window_view(np.pad(need, 6, mode="edge"), 13).min(1)
need = np.convolve(np.pad(need, 6, mode="edge"), np.hanning(15)[1:-1] / np.hanning(15).sum(), "valid")
mix *= np.interp(np.arange(N), np.arange(len(need)) * BLOCK + BLOCK / 2, need)[:, None]
with wave.open(sys.argv[1], "wb") as file:
    file.setparams((2, 2, SR, N, "NONE", ""))
    file.writeframes((mix * 32767 + rng.uniform(-0.5, 0.5, mix.shape)).astype("<i2").tobytes())
if "--measure" in sys.argv:
    # What's behind the clicks, by itself: every step of the pulse has to be there, from the first to the closing sound.
    back = (stems["pulse"] * MIX["pulse"][0] + stems["air"] * MIX["air"][0]) * GAIN
    for name, sound in (("behind", back), ("behind, dipped", back * behind[:, None])):
        steps = [20 * np.log10(np.sqrt((sound[int(a * SR) : int((a + 0.5) * SR)] ** 2).mean()) + 1e-6) for a in np.arange(1.0, 17.6, 0.5)]
        print(name, "each half second from 1.0:", " ".join(f"{v:.0f}" for v in steps))
    level = [20 * np.log10(np.sqrt((mix[int(a * SR) : int((a + 0.1) * SR)] ** 2).mean()) + 1e-6) for a in np.arange(0, LONG - 0.05, 0.1)]
    for a in range(0, len(level), 10):
        print(f"{a / 10:5.1f}s " + " ".join(f"{v:4.0f}" for v in level[a : a + 10]))
    print("slider ticks", " ".join(f"{m:.2f}" for m in passes), "| most held back", f"{20 * np.log10(need.min()):.1f} dB")

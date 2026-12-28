# Makes the launch film's sound from nothing: python tools/films/sound.py <out.wav> [--measure]
# Needs numpy. Every time below is a time in the film (apps/docs/app/frames/launch/camera.ts, tools/films/launch.mjs).
#
# There is no score. A few small things are heard, all as if they were in one room, and the rest is left silent: the
# camera, the red light, the chart and the last of the three colours. The only notes are the save that works, two of the
# colours and the name, and they belong together.
import sys, wave
import numpy as np

SR, LONG = 48000, 28.5
N = int(SR * LONG)
rng = np.random.default_rng(5)
stems = {name: np.zeros((N, 2)) for name in ("near", "note", "low", "air")}


def put(stem, at, sound, gain=1.0, pan=0.0):
    """Adds a sound at a moment. pan: -1 left, 1 right."""
    if sound.ndim == 1:
        turn = (pan + 1) * np.pi / 4
        sound = np.stack([sound * np.cos(turn), sound * np.sin(turn)], 1)
    start = int(at * SR)
    sound = sound[: max(0, N - start)]
    stems[stem][start : start + len(sound)] += sound * gain


def clock(seconds):
    return np.arange(int(seconds * SR)) / SR


def ease(x):
    return np.sin(np.clip(x, 0, 1) * np.pi / 2) ** 2


def band(sound, low, high):
    """Keeps what lies between two pitches, with gentle edges."""
    size = len(sound) + SR // 10
    f = np.fft.rfftfreq(size, 1 / SR) + 1e-6
    keep = 1 / np.sqrt(1 + (low / f) ** 4) / np.sqrt(1 + (f / high) ** 4)
    return np.fft.irfft(np.fft.rfft(sound, size) * keep, size)[: len(sound)]


def struck(rings, seconds, contact, soft):
    """A small solid thing being touched. rings: (pitch, loudness, how fast it dies). contact: the touch itself."""
    t = clock(seconds)
    body = sum(a * np.sin(2 * np.pi * p * rng.uniform(0.985, 1.015) * t + rng.uniform(0, 1)) * np.exp(-t * d) for p, a, d in rings)
    touch = band(rng.normal(size=len(t)), 350, 3600) * np.exp(-t / 0.0035) * contact
    return (body + touch) * ease(t / soft) * ease((seconds - t) / 0.02)


def press(size=1.0):
    """A good switch: it goes down with a small thud, and comes back lighter."""
    down = struck([(172 / size, 1, 62), (405 / size, 0.5, 105), (890 / size, 0.2, 190), (1730 / size, 0.07, 320)], 0.14, 0.5, 0.0015)
    up = struck([(255 / size, 0.5, 110), (980 / size, 0.22, 230), (2100 / size, 0.06, 380)], 0.09, 0.32, 0.001)
    out = np.zeros(int(0.26 * SR))
    out[: len(down)] += down
    back = int(rng.uniform(0.082, 0.1) * SR)
    out[back : back + len(up)] += up * 0.5
    return out


def tap(pitch=520, soft=0.003):
    """A fingertip on card."""
    return struck([(pitch, 0.5, 130), (pitch * 1.83, 0.2, 210), (pitch * 0.46, 0.5, 90)], 0.09, 0.3, soft)


def bar(pitch, seconds=3.2):
    """A wooden bar struck with a soft mallet, over a tube that holds the note."""
    t = clock(seconds)
    out = np.zeros((len(t), 2))
    for ratio, loud, fall, side in ((1, 1, 1.5, 0.5), (1.0015, 0.5, 1.2, 0.35), (0.5, 0.34, 1.9, 0.5), (2, 0.1, 3.2, 0.62), (3.93, 0.09, 9, 0.6), (9.4, 0.015, 26, 0.4)):
        out += (np.sin(2 * np.pi * pitch * ratio * t) * loud * np.exp(-t * fall))[:, None] * [side, 1 - side]
    mallet = band(rng.normal(size=len(t)), 120, 700) * np.exp(-t * 90) * 0.05
    return (out + mallet[:, None]) * (ease(t / 0.007) * ease((seconds - t) / 0.6))[:, None]


def warmth(pitch, seconds, into, out):
    """A low note with no beginning: it's there, and then it isn't."""
    t = clock(seconds)
    both = np.zeros((len(t), 2))
    # The higher parts are what a phone can play of it.
    for ratio, loud, side in ((1, 1, 0.5), (2, 0.5, 0.42), (3, 0.24, 0.6), (4, 0.1, 0.32), (5, 0.05, 0.68)):
        slow = 1 + 0.08 * np.sin(2 * np.pi * rng.uniform(0.15, 0.3) * t + rng.uniform(0, 6))
        both += (np.sin(2 * np.pi * pitch * ratio * t + rng.uniform(0, 6)) * loud * slow)[:, None] * [side, 1 - side]
    return both * (ease(t / into) * ease((seconds - t) / out))[:, None]


def outside(seconds, low, high):
    """Air through leaves, heard from indoors."""
    t = clock(seconds)
    both = []
    for _ in (0, 1):
        wind = band(rng.normal(size=len(t)), 0.08, 0.5)
        wind = 1 + 0.45 * wind / np.abs(wind).max()
        both.append(band(rng.normal(size=len(t)), low, high) * wind)
    return np.stack(both, 1)


# ---- It fails. Close by, dry, then nothing at all to lean on.
put("near", 0.28, press(), 1.0)
put("near", 1.0, struck([(98, 1, 24), (151, 0.6, 34), (236, 0.22, 60)], 0.35, 0.12, 0.004), 1.15)

# The quiet of a room: with none at all, it would sound as if something broke.
put("air", 0, outside(LONG, 90, 420) * ease(clock(LONG) / 0.4)[:, None], 0.4)

# ---- It works: the first note there is.
put("near", 3.8, press(1.02), 0.9)
put("note", 4.76, bar(293.66), 0.5, 0)

# ---- The wall. The room it's in is suddenly large.
sky = outside(18.2, 180, 1500) * ease(clock(18.2) / 1.5)[:, None]
t = clock(18.2)
sky *= (1 - 0.65 * ease((t - 11.6) / 0.8) + 0.45 * ease((t - 13.2) / 1.2))[:, None]  # less of it while the line is typed
sky *= ease((18.2 - t) / 0.35)[:, None]  # and the night puts it out
put("air", 4.95, sky, 1.0)
put("low", 4.95, warmth(73.42, 3.6, 1.1, 2.3), 1.0)

# ---- One small thing at each stop, never the same one. The chart has none.
put("near", 7.92, tap(560), 0.95, 0.35)
put("note", 9.15, bar(440, 1.6), 0.13)
put("near", 10.95, tap(390, 0.005), 1.0, -0.3)
put("near", 11.6, tap(470, 0.005), 0.6, -0.25)
put("near", 15.75, struck([(610, 0.4, 150), (1240, 0.14, 240)], 0.08, 0.22, 0.004), 0.8, -0.4)
put("near", 16.5, struck([(148, 1, 48), (322, 0.55, 80), (705, 0.22, 140)], 0.2, 0.3, 0.002), 0.85, -0.2)

# ---- A line of code. A hand types in bursts.
for at, loud in ((17.74, 0.4), (17.85, 0.24), (17.93, 0.3), (18.09, 0.2), (18.16, 0.28), (18.4, 0.42)):
    put("near", at, tap(rng.uniform(640, 820), 0.0015), loud * 1.5, rng.uniform(-0.12, 0.12))
put("note", 18.5, bar(369.99, 2.4), 0.34, 0)
put("note", 19.5, bar(440, 2.2), 0.2, 0)

# ---- Night: a light switch, and the day outside is gone.
put("near", 22.95, press(1.25), 1.25)
put("low", 23.05, warmth(55, 3.4, 0.9, 2.2), 0.72)

# ---- The name. The note from the start, and one below it, left to end by itself.
put("note", 25.05, bar(146.83, 3.3), 0.46)
put("note", 25.05, bar(293.66, 3.0), 0.26)
put("low", 24.9, warmth(73.42, 3.4, 0.35, 2.6), 0.4)


def room(sound, seconds, bright, before):
    """The one place it all sounds in."""
    t = clock(seconds)
    size = len(sound) + len(t)
    out = np.zeros_like(sound)
    for side in (0, 1):
        tail = band(rng.normal(size=len(t)), 170, bright) * np.exp(-t * 6.9 / seconds)
        tail = np.concatenate([np.zeros(int(before * SR)), tail])[: len(t)]
        tail /= np.sqrt((tail**2).sum())
        out[:, side] = np.fft.irfft(np.fft.rfft(sound[:, side], size) * np.fft.rfft(tail, size), size)[: len(sound)]
    return out


# Loudness of each, dry, and how much of the small and of the large room is around it.
MIX = {"near": (0.42, 0.24, 0.05), "note": (0.5, 0.1, 0.42), "low": (0.18, 0, 0.1), "air": (0.0042, 0, 0)}
stems["air"] /= np.sqrt((stems["air"] ** 2).mean())
played = {}
for name, (loud, small, large) in MIX.items():
    dry = stems[name] * loud
    played[name] = dry + room(dry, 0.45, 4200, 0.006) * small + room(dry, 2.4, 2800, 0.03) * large
mix = sum(played.values())
mix = np.stack([band(mix[:, side], 30, 11000) for side in (0, 1)], 1)
mix *= ease((LONG - np.arange(N) / SR) / 0.5)[:, None]
scale = 0.5 / np.abs(mix).max()
mix *= scale
with wave.open(sys.argv[1], "wb") as file:
    file.setparams((2, 2, SR, N, "NONE", ""))
    file.writeframes((mix * 32767 + rng.uniform(-0.5, 0.5, mix.shape)).astype("<i2").tobytes())
if "--measure" in sys.argv:
    # Each part and the whole, every quarter of a second, in dB.
    print("  time   " + "".join(f"{name:>8}" for name in (*played, "all")))
    for at in np.arange(0, LONG, 0.25):
        cut = slice(int(at * SR), int((at + 0.25) * SR))
        parts = [stem[cut] * scale for stem in played.values()] + [mix[cut]]
        print(f"{at:6.2f}   " + "".join(f"{20 * np.log10(np.sqrt((x**2).mean()) + 1e-6):8.1f}" for x in parts))

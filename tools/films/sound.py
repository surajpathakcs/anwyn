# Makes the launch film's sound from nothing: python tools/films/sound.py <out.wav>
# Needs numpy. Every time below is a time in the film (apps/docs/app/frames/launch/camera.ts, tools/films/launch.mjs).
import sys, wave
import numpy as np

SR, LONG = 48000, 28.5
N = int(SR * LONG)
rng = np.random.default_rng(7)
BEAT = 0.5
stems = {name: np.zeros((N, 2)) for name in ("music", "low", "hits", "moves", "touch")}


def put(stem, at, sound, gain=1.0, pan=0.0):
    """Adds a sound at a moment. pan: -1 left, 1 right."""
    if sound.ndim == 1:
        turn = (pan + 1) * np.pi / 4
        sound = np.stack([sound * np.cos(turn), sound * np.sin(turn)], 1) * 1.2
    start = int(at * SR)
    if start < 0:
        sound, start = sound[-start:], 0
    sound = sound[: max(0, N - start)]
    stems[stem][start : start + len(sound)] += sound * gain


def clock(seconds):
    return np.arange(int(seconds * SR)) / SR


def soft(sound, into=0.002, out=0.01):
    a, b = int(into * SR), int(out * SR)
    sound = sound.copy()
    sound[:a] *= np.linspace(0, 1, a) ** 2
    sound[-b:] *= np.linspace(1, 0, b)
    return sound


def band(sound, low, high):
    """Keeps what lies between two pitches, with gentle edges."""
    size = len(sound) + SR // 10
    f = np.fft.rfftfreq(size, 1 / SR) + 1e-6
    keep = 1 / np.sqrt(1 + (low / f) ** 4) / np.sqrt(1 + (f / high) ** 4)
    return np.fft.irfft(np.fft.rfft(sound, size) * keep, size)[: len(sound)]


def note(name):
    step = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}[name[0]] + name.count("#")
    return 440 * 2 ** ((step - 9 + 12 * (int(name[-1]) - 4)) / 12)


def air(seconds, shape):
    """Noise whose pitch, width and loudness move. shape(part) -> (pitch, width in octaves, loudness)."""
    size, hop = 2048, 512
    n = int(seconds * SR)
    out = np.zeros((n + size * 2, 2))
    window = np.hanning(size)
    f = np.log2(np.fft.rfftfreq(size, 1 / SR) + 1)
    for at in range(0, n, hop):
        pitch, wide, loud = shape(at / n)
        gain = np.exp(-(((f - np.log2(pitch)) / wide) ** 2)) * loud / np.sqrt(pitch / 500)
        for side in (0, 1):
            out[at : at + size, side] += np.fft.irfft(np.fft.rfft(rng.normal(size=size) * window) * gain, size) * window
    return out[: n + size]


def felt(pitch, seconds=1.8, bright=1.0):
    """A soft piano-like note."""
    t = clock(seconds)
    out = np.zeros_like(t)
    for k in range(1, 9):
        if pitch * k > 9000:
            break
        wide = pitch * k * np.sqrt(1 + 0.0004 * k * k)
        out += np.sin(2 * np.pi * wide * t + k) * k ** (-1.7 / bright) * np.exp(-t * (1.6 + 0.9 * k) * (pitch / 330) ** 0.4)
    knock = band(rng.normal(size=len(t)), 300, 1800) * np.exp(-t * 130) * 0.25
    return soft(out + knock, 0.004, 0.2)


def glass(pitch, seconds=1.6):
    t = clock(seconds)
    parts = ((1, 1, 4), (2.76, 0.32, 7), (5.4, 0.12, 12))
    return soft(sum(a * np.sin(2 * np.pi * pitch * r * t) * np.exp(-t * d) for r, a, d in parts), 0.002, 0.2)


def pad(names, seconds, into, out, bright=900):
    t = clock(seconds)
    both = []
    for side in (0, 1):
        voice = np.zeros_like(t)
        for name in names:
            for off in (-0.11, 0.0, 0.09):
                p = note(name) * 2 ** ((off + (0.03 if side else -0.03)) / 12)
                phase = rng.uniform(0, 6.28)
                for k in range(1, 14):
                    voice += np.sin(2 * np.pi * p * k * t + phase * k) / k / (1 + (p * k / bright) ** 2)
        both.append(voice)
    sound = np.stack(both, 1) / len(names)
    return sound * (np.clip(t / into, 0, 1) ** 1.5 * np.clip((seconds - t) / out, 0, 1) ** 1.5)[:, None]


def boom(seconds=2.6, top=95, end=36, fall=1.7):
    t = clock(seconds)
    pitch = end + (top - end) * np.exp(-t * 14)
    body = np.sin(2 * np.pi * np.cumsum(pitch) / SR) * np.exp(-t * fall)
    slap = band(rng.normal(size=len(t)), 60, 900) * np.exp(-t * 22) * 0.8
    return soft(np.tanh((body + slap) * 1.5) * 0.8, 0.001, 0.3)


def kick():
    t = clock(0.34)
    pitch = 46 + 95 * np.exp(-t * 38)
    return soft(np.sin(2 * np.pi * np.cumsum(pitch) / SR) * np.exp(-t * 11), 0.001, 0.05)


def press(low=1.0):
    """A key going down, and coming up again."""
    out = np.zeros(int(0.16 * SR))
    for at, gain, pitch in ((0, 1, 1), (0.07, 0.45, 1.35)):
        t = clock(0.08)
        thud = np.sin(2 * np.pi * 210 * low * pitch * t) * np.exp(-t * 95)
        tick = band(rng.normal(size=len(t)), 1800, 6500) * np.exp(-t * 420)
        wood = np.sin(2 * np.pi * 1250 * low * pitch * t) * np.exp(-t * 190) * 0.35
        start = int(at * SR)
        out[start : start + len(t)] += soft(thud + tick * 0.9 + wood, 0.0005) * gain
    return out


def tick(pitch=2600):
    t = clock(0.03)
    return soft(band(rng.normal(size=len(t)), pitch * 0.7, pitch * 1.6) * np.exp(-t * 330), 0.0004, 0.004)


def fly(start, end, gain, turn):
    """The camera goes by: rises, passes closest just after halfway, and falls away to one side."""
    long = end - start + 0.5
    near = (end - start) * 0.55 / long

    def shape(part):
        close = np.exp(-(((part - near) / (0.2 if part < near else 0.26)) ** 2))
        return 260 + 2100 * close, 0.95, close**1.3

    sound = air(long, shape)
    part = np.linspace(0, 1, len(sound))
    side = np.clip((part - near) * 2.4, -1, 1) * turn
    sound *= np.stack([np.cos((side + 1) * np.pi / 4), np.sin((side + 1) * np.pi / 4)], 1) * 1.4
    put("moves", start - 0.1, sound, gain)


def rise(end, seconds, gain, to=5200):
    put("moves", end - seconds, air(seconds, lambda p: (300 * (to / 300) ** p, 0.7, p**2.6))[: int(seconds * SR)], gain)


# ---- The opening: a save that fails.
put("low", 0, pad(["D2", "A2"], 5.2, 0.4, 0.5, 260), 0.1)
put("touch", 0.28, press(), 0.9)
for k in range(5):
    put("touch", 0.44 + k * 0.11, tick(1900 + k * 160), 0.16 + 0.05 * k, 0.2 * (-1) ** k)
rise(1.0, 0.7, 0.5)
put("hits", 1.0, boom(3, 120, 33, 1.5), 1.0)
for name, gain in (("D3", 0.5), ("D#3", 0.42), ("A3", 0.25)):
    put("hits", 1.0, felt(note(name), 2.6, 1.5), gain * 0.7)
for k, pitch in enumerate((311, 233)):  # the two notes of "no"
    put("hits", 1.0 + k * 0.13, soft(band(np.sign(np.sin(2 * np.pi * pitch * clock(0.12))), 100, 1500)), 0.17)
put("hits", 2.5, boom(1.6, 70, 38, 3), 0.42)
put("hits", 2.5, felt(note("D3"), 2, 1), 0.3)
put("touch", 3.8, press(), 0.9)
for k, name in enumerate(("A5", "D6")):
    put("touch", 4.52 + k * 0.09, glass(note(name)), 0.2 + 0.05 * k, 0.15)
rise(5.0, 0.95, 0.42, 7000)

# ---- The beat: from the pull back until the switch.
bars = [
    (5, "B1", ("B3", "D4", "F#4", "A4", "C#5")),
    (7, "G1", ("G3", "B3", "D4", "F#4", "A4")),
    (9, "D2", ("F#3", "A3", "D4", "E4", "A4")),
    (11, "A1", ("A3", "C#4", "E4", "F#4", "B4")),
    (13, "B1", ("B3", "D4", "F#4", "A4", "C#5")),
    (15, "G1", ("G3", "B3", "D4", "F#4", "A4")),
    (17, "D2", ("F#3", "A3", "D4", "E4", "A4")),
    (19, "A1", ("A3", "C#4", "E4", "F#4", "B4")),
    (21, "G1", ("G3", "B3", "D4", "F#4", "A4")),
]
STOP = 22.0
duck = np.ones(N)
for at in np.arange(5, STOP, BEAT):
    put("low", at, kick(), 0.85)
    t = clock(0.42)
    start = int(at * SR)
    duck[start : start + len(t)] = np.minimum(duck[start : start + len(t)], 0.35 + 0.65 * np.clip(t / 0.3, 0, 1) ** 1.4)
for at in np.arange(6.25, STOP, BEAT):
    put("music", at, tick(7800), 0.2, 0.25)
for at in np.arange(8.125, STOP, 0.25):
    put("music", at, tick(9500), 0.06 + 0.03 * rng.random(), -0.3)
for at in np.arange(6.5, STOP, 1):
    t = clock(0.2)
    put("music", at, soft(band(rng.normal(size=len(t)), 900, 5200) * np.exp(-t * 30)), 0.13)
order = (0, 2, 4, 1, 3, 2, 4, 3)
for at, root, chord in bars:
    long = min(2, STOP - at)
    put("music", at, pad(chord, long + 0.35, 0.12, 0.35, 750 + 60 * (at - 5)), 0.34)
    t = clock(long)
    p = note(root)
    line = np.tanh(1.6 * (np.sin(2 * np.pi * p * t) + 0.35 * np.sin(4 * np.pi * p * t)))
    gate = (np.clip((t % 0.25) / 0.012, 0, 1) * np.exp(-(t % 0.25) * 5.5))
    put("low", at, soft(line * gate, 0.004, 0.02), 0.34)
    for k in range(int(long / 0.25)):
        name = chord[order[k % 8]]
        high = 2 if k % 8 in (2, 6) else 1
        put("music", at + k * 0.25, felt(note(name) * high, 1.1, 1.15), 0.2 if k % 2 else 0.27, 0.45 * (-1) ** k)

# ---- The camera.
for k, (start, end, gain) in enumerate(
    ((4.9, 6.1, 1.0), (7.1, 8.0, 0.72), (10.1, 10.8, 0.66), (12.3, 13.0, 0.7), (14.6, 15.5, 0.66), (17.1, 18.0, 0.78), (21.5, 22.4, 0.8), (23.7, 25.7, 0.42))
):
    fly(start, end, gain, (-1) ** k)
put("hits", 5.0, boom(1.6, 110, 40, 2.8), 0.7)
put("hits", 6.0, boom(1.4, 80, 42, 3.4), 0.4)

# ---- What the hand does.
for at, low, gain in ((7.92, 1, 0.75), (10.95, 1.06, 0.75), (11.6, 1.12, 0.75), (13.2, 1, 0.75), (15.75, 1.2, 0.5), (16.5, 0.72, 0.95), (22.95, 0.8, 1.0)):
    put("touch", at, press(low), gain)
for k in range(14):  # the answer being written
    put("touch", 9.15 + k * 0.075, tick(3300 + 500 * rng.random()), 0.12, rng.uniform(0.1, 0.5))
for k, name in enumerate(("D5", "E5", "F#5", "A5", "B5", "D6", "E6", "F#6", "E6", "D6", "B5", "A5")):  # twelve bars grow
    put("touch", 13.25 + k * 0.034, glass(note(name), 0.6), 0.055, -0.1 + k * 0.07)
for start, end, letters in ((17.72, 18.4, 22), (18.92, 19.36, 7), (19.92, 20.36, 7)):
    for at in np.linspace(start, end, letters):
        put("touch", at + rng.uniform(-0.006, 0.006), tick(2300 + 900 * rng.random()), 0.3 + 0.12 * rng.random(), rng.uniform(-0.2, 0.2))
for at, names in ((18.5, ("F#4", "A4", "D5")), (19.5, ("A4", "C#5", "E5")), (20.5, ("C#5", "E5", "A5"))):  # the colours
    for k, name in enumerate(names):
        put("hits", at + k * 0.03, glass(note(name), 1.8), 0.17, 0.5 * (k - 1))
    put("hits", at, boom(0.9, 90, 44, 5), 0.34)
    put("moves", at, air(0.9, lambda p: (1400 + 2600 * p, 0.8, np.exp(-p * 4) * min(1, p * 14))), 0.3)

# ---- Night, and the name.
rise(23.0, 0.8, 0.3, 3000)
put("hits", 23.0, boom(4.2, 130, 29, 0.95), 1.15)
put("moves", 23.0, air(1.5, lambda p: (2600 * 0.09**p, 1.0, np.exp(-p * 3) * min(1, p * 20))), 0.7)
put("music", 23.0, pad(("G2", "D3", "A3", "B3"), 2.6, 0.5, 0.6, 480), 0.5)
for k, name in enumerate(("D2", "A2", "F#3", "D4", "E4", "A4", "D5")):
    put("hits", 25.0 + k * 0.018, felt(note(name), 3.4, 1.1), 0.36 if k < 2 else 0.27, (k - 3) * 0.14)
put("hits", 25.0, boom(3, 80, 36.7, 1.2), 0.6)
put("music", 25.0, pad(("D3", "A3", "E4", "F#4", "A4"), 3.5, 0.25, 2.2, 1300), 0.42)
for k, name in enumerate(("A5", "D6", "F#6")):
    put("touch", 25.5 + k * 0.25, glass(note(name), 2.4), 0.07, 0.4 * (k - 1))


def room(sound, seconds, bright, before=0.018):
    """The space it all sounds in."""
    t = clock(seconds)
    size = len(sound) + len(t)
    out = np.zeros_like(sound)
    for side in (0, 1):
        tail = band(rng.normal(size=len(t)), 180, bright) * np.exp(-t * 6.9 / seconds)
        tail = np.concatenate([np.zeros(int(before * SR)), tail])[: len(t)]
        tail /= np.sqrt((tail**2).sum())
        out[:, side] = np.fft.irfft(np.fft.rfft(sound[:, side], size) * np.fft.rfft(tail, size), size)[: len(sound)]
    return out


stems["music"] *= duck[:, None]
stems["moves"] *= (0.55 + 0.45 * duck)[:, None]
mix = sum(stems[name] * gain for name, gain in {"music": 0.56, "low": 0.4, "hits": 0.62, "moves": 1.6, "touch": 1.25}.items())
mix += room(stems["music"] * 0.16 + stems["hits"] * 0.24 + stems["moves"] * 0.36 + stems["touch"] * 0.34, 2.6, 5200)
mix = np.stack([band(mix[:, side], 26, 17000) for side in (0, 1)], 1)
# Nothing below 110 Hz differs between left and right: small speakers and phones lose it otherwise.
middle = mix.mean(1)
deep = band(middle, 5, 110)
mix = np.stack([mix[:, side] - band(mix[:, side], 5, 110) + deep for side in (0, 1)], 1)
mix = np.tanh(mix / np.quantile(np.abs(mix), 0.9995) * 0.95)  # only the loudest hits are rounded off
fade = np.clip((LONG - np.arange(N) / SR) / 0.7, 0, 1)
mix *= fade[:, None] * 0.89 / np.abs(mix).max()
with wave.open(sys.argv[1], "wb") as file:
    file.setparams((2, 2, SR, N, "NONE", ""))
    file.writeframes((mix * 32767).astype("<i2").tobytes())
if "--measure" in sys.argv:
    # How loud each quarter of a second is, in all and above 1 kHz.
    high = band(mix.mean(1), 1000, 17000)
    for at in np.arange(0, LONG, 0.25):
        cut = slice(int(at * SR), int((at + 0.25) * SR))
        both = [20 * np.log10(np.sqrt((x[cut] ** 2).mean()) + 1e-6) for x in (mix.mean(1), high)]
        print(f"{at:5.2f} {both[0]:6.1f} {both[1]:6.1f}")

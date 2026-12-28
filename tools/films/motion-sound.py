# Makes the motion film's sound from nothing: python tools/films/motion-sound.py <out.wav> [clicks|layer]
#
# It has two parts. The clicks are the small noise each component would make if it were a thing on a table, and their
# rhythm comes from the hand. The layer sits behind them: a soft pulse that sets the pace, and one closing chord.
# "clicks" or "layer" writes that part alone. Without either, both are written together.
import sys
import wave

import numpy as np

RATE, LONG = 48000, 16.6
rng = np.random.default_rng(11)
left, right = np.zeros(int(RATE * LONG)), np.zeros(int(RATE * LONG))


def seconds(n):
    return np.arange(int(n * RATE)) / RATE


def band(x, low, high, steep=2):
    """Keeps what's between two pitches."""
    f = np.fft.rfftfreq(len(x), 1 / RATE)
    f[0] = 1e-6
    keep = 1 / np.sqrt(1 + (low / f) ** (2 * steep)) / np.sqrt(1 + (f / high) ** (2 * steep))
    return np.fft.irfft(np.fft.rfft(x) * keep, len(x))


def put(at, x, gain, side=0.0):
    i = int(at * RATE)
    x = x[: max(0, len(left) - i)]
    left[i : i + len(x)] += x * gain * np.cos((side + 1) * np.pi / 4)
    right[i : i + len(x)] += x * gain * np.sin((side + 1) * np.pi / 4)


def struck(modes, long=0.4, snap=0.3, high=5000):
    """Something hit: its own few pitches dying away, and the touch itself."""
    t = seconds(long)
    x = sum(a * np.sin(2 * np.pi * f * t + rng.uniform(0, 1)) * np.exp(-t / d) for f, a, d in modes)
    x += snap * band(rng.standard_normal(len(t)), 700, high) * np.exp(-t / 0.0035)
    return x * np.minimum(1, t / 0.0008)


def rubbed(long, shape, low, high):
    """Something drawn over something: air and grain that follow the hand's speed."""
    t = np.linspace(0, 1, int(long * RATE))
    grain = 1 + 0.35 * band(rng.standard_normal(len(t)), 20, 90)
    return band(rng.standard_normal(len(t)), low, high) * shape(t) * grain


def soft(t):
    return t**3 * (t * (t * 6 - 15) + 10)


def when(part, start, end):
    """The moment a soft move has gone this far."""
    t = np.linspace(0, 1, 2000)
    return start + (end - start) * np.interp(part, soft(t), t)


bell = lambda t: np.sin(np.pi * t) ** 2  # noqa: E731

# The slide button: a runner in its groove, and the latch at the end.
put(0.1, struck([(210, 0.5, 0.03)], 0.15, 0.25), 0.16, -0.4)
put(0.16, rubbed(0.52, bell, 260, 1500), 0.10, 0.0)
put(0.665, struck([(148, 1, 0.05), (415, 0.5, 0.03), (1240, 0.18, 0.018)], 0.3, 0.5), 0.34, 0.35)
put(0.79, struck([(1480, 0.5, 0.05), (2210, 0.2, 0.03)], 0.25, 0.05), 0.06, 0.35)

# The switch: a spring goes over, and a lamp warms.
put(1.40, struck([(520, 0.4, 0.012), (1900, 0.2, 0.006)], 0.1, 0.7, 7000), 0.17, 0.3)
put(1.428, struck([(180, 1, 0.045), (640, 0.4, 0.02)], 0.25, 0.4), 0.30, 0.3)
t = seconds(1.0)
warm = (np.sin(2 * np.pi * 98 * t) + 0.4 * np.sin(2 * np.pi * 196 * t)) * np.minimum(1, t / 0.15) * np.exp(-t / 0.28)
put(1.44, warm, 0.05, 0.3)

# The slider: a tooth for each degree, close together where the hand is quick.
for n in range(15):
    at = when((n + 0.5) / 15, 2.28, 3.02)
    put(at, struck([(560 + n * 26, 0.6, 0.014), (1500 + n * 50, 0.15, 0.008)], 0.08, 0.2), 0.075 + 0.02 * (n % 3 == 0), -0.6 + n * 0.08)
put(3.02, struck([(130, 1, 0.05), (330, 0.4, 0.03)], 0.25, 0.2), 0.22, 0.55)

# The photograph: a blind drawn slowly across, left mostly alone.
put(3.41, struck([(240, 0.6, 0.025)], 0.12, 0.2), 0.10, 0.6)
put(3.45, rubbed(1.05, bell, 180, 900), 0.075, 0.0)

# Two throws: prints passing the thumb, the second lot quicker and lighter, both running down.
put(4.93, struck([(300, 0.5, 0.02)], 0.1, 0.3), 0.10, 0.4)
put(5.47, struck([(340, 0.4, 0.016)], 0.1, 0.25), 0.07, 0.4)
for n, at in enumerate([5.15, 5.27, 5.42, 5.67, 5.74, 5.83, 5.95, 6.10]):
    print_no = n if n < 3 else n - 3
    paper = rubbed(0.05 + print_no * 0.008, lambda u: np.exp(-u * 5), 500 + n * 40, 3200)
    put(at, paper, (0.15 if n < 3 else 0.12) - print_no * 0.02, 0.3 - print_no * 0.18)
    put(at, struck([(172 - n * 5, 1, 0.022)], 0.1, 0.0), 0.10 - print_no * 0.014, 0.3 - print_no * 0.18)

# The letter: cloth pulled off a table, then the gap closes.
put(6.53, rubbed(0.45, lambda u: u**1.5 * (1 - u) ** 0.4 * 2, 350, 2600), 0.095, -0.2)
put(7.06, struck([(112, 1, 0.06), (228, 0.35, 0.03)], 0.3, 0.12), 0.26, -0.3)

# The card: picked up, past three others, and down.
put(7.64, struck([(390, 0.5, 0.02), (880, 0.2, 0.012)], 0.12, 0.35), 0.13, 0.2)
for n, part in enumerate([0.2, 0.5, 0.8]):
    put(when(part, 7.67, 8.42), struck([(290 + n * 34, 0.8, 0.026), (760 + n * 60, 0.2, 0.014)], 0.14, 0.12), 0.11, 0.2)
put(8.45, struck([(138, 1, 0.055), (352, 0.6, 0.035), (905, 0.2, 0.016)], 0.3, 0.4), 0.32, 0.2)

# The number: wheels that run down and stop.
at, step = 8.84, 0.028
while at < 9.5:
    put(at, struck([(700 + rng.uniform(-60, 60), 0.5, 0.009), (1700, 0.12, 0.006)], 0.06, 0.22), 0.055, rng.uniform(-0.4, 0.4))
    at += step
    step *= 1.07
put(9.54, struck([(165, 1, 0.05), (450, 0.4, 0.025)], 0.25, 0.25), 0.22, 0.0)

# The world: a heavy ball on its bearing, which loses speed until there's nothing left.
put(9.94, struck([(96, 1, 0.07)], 0.3, 0.05), 0.20, -0.1)
put(9.98, rubbed(1.2, lambda u: np.minimum(1, u / 0.12) * (1 - u) ** 1.8, 60, 340), 0.20, 0.0)


# The pen. Nothing else is left in the room.
def pen(start, end, turns, gain, a, b):
    long = end - start
    t = np.linspace(0, 1, int(long * RATE))
    pull = 0.55 + 0.45 * np.abs(np.sin(np.pi * turns * t))
    x = band(rng.standard_normal(len(t)), 1300, 5200) * pull + 0.5 * band(rng.standard_normal(len(t)), 260, 800) * pull
    x *= np.minimum(1, np.minimum(t, 1 - t) * long / 0.02)
    put(start, x, gain, (a + b) / 2)
    put(start, struck([(310, 0.6, 0.014)], 0.06, 0.15), 0.07, a)


pen(11.55, 11.93, 2, 0.034, -0.5, -0.35)
pen(12.01, 12.17, 1, 0.029, -0.5, -0.3)
pen(12.27, 13.75, 13, 0.034, -0.3, 0.4)

# The name line: one low knock on the table, left to fade.
put(14.22, struck([(82.4, 1, 0.34), (164.8, 0.5, 0.22), (329, 0.14, 0.11)], 1.8, 0.08), 0.085, 0.0)

# All of it in one small room.
n = int(0.5 * RATE)
wet = []
for channel in (left, right):
    tail = band(rng.standard_normal(n), 200, 3800) * np.exp(-seconds(0.5) / 0.085)
    tail /= np.sqrt((tail**2).sum())
    size = len(channel) + n
    echo = np.fft.irfft(np.fft.rfft(channel, size) * np.fft.rfft(tail, size), size)[: len(channel)]
    wet.append(channel + 0.2 * echo)
out = np.stack(wet, 1)
# Knocks are brought down towards the rubbing and the pen, so nothing jumps out of the film.
level = np.sqrt(np.convolve((out**2).mean(1), np.hanning(1200) / np.hanning(1200).sum(), "same"))
out *= (1 / (1 + (level / 0.018) ** 1.1) ** 0.5)[:, None]
out *= 0.42 / np.abs(out).max() * 1.7
out = np.tanh(out / 0.5) * 0.5  # rounds off the last few peaks
out[-int(0.4 * RATE) :] *= np.linspace(1, 0, int(0.4 * RATE))[:, None]
PART = sys.argv[2] if len(sys.argv) > 2 else "both"
if PART == "clicks":
    with wave.open(sys.argv[1], "wb") as file:
        file.setnchannels(2)
        file.setsampwidth(2)
        file.setframerate(RATE)
        file.writeframes((out * 32767).astype("<i2").tobytes())
    sys.exit()


# --- The layer -----------------------------------------------------------------------------------------------------
# Its home note is E, the note of the knock under the name line.
clicks = out
rng = np.random.default_rng(23)  # its own, so the clicks never change
left, right = np.zeros(len(clicks)), np.zeros(len(clicks))
E3, B3, E4, F4, G4, B4 = 164.81, 246.94, 329.63, 369.99, 415.30, 493.88

# The clicks already fall close to sixteenths at 119.75 beats a minute. The pulse leans a few hundredths of a second
# either way to meet the main ones, as a player would.
STEP, FIRST = 60 / 119.75 / 4, 0.036
MAIN = [0.665, 1.428, 3.02, 5.15, 7.06, 8.45, 9.54, 14.22]
slots = [round((at - FIRST) / STEP) for at in MAIN]


def beat(n):
    """When the nth sixteenth falls."""
    return FIRST + n * STEP + np.interp(n, slots, [at - FIRST - k * STEP for at, k in zip(MAIN, slots)])


def over(points):
    """A level that moves through (second, value) points."""
    return lambda at: np.interp(at, *zip(*points))


# Barely there under the switch, a little more with each part, fullest at the globe, gone before the silence.
pace = over([(1.4, 0), (1.55, 0.35), (3.2, 0.55), (4.62, 0.68), (7.27, 0.78), (8.75, 0.85), (8.9, 0.62), (9.45, 0.72), (9.7, 1), (10.3, 0.75),
             (11.0, 0.12), (11.05, 0), (13.0, 0), (13.4, 0.12), (14.1, 0.26), (14.15, 0)])  # fmt: skip
light = over([(3.1, 0), (3.3, 0.35), (6.17, 0.6), (8.82, 0.9), (9.67, 1), (10.6, 0.25), (10.8, 0)])


def tap(note, bright, fall):
    """A fingertip on something soft: a rounded start and a short, dark note."""
    t = seconds(0.42)
    x = sum(np.sin(2 * np.pi * note * k * t) * np.exp(-t * (1 + 0.5 * k) / fall) * a for k, a in ((1, 1), (2, 0.62 * bright), (3, 0.24 * bright)))
    return x * np.sin(np.pi / 2 * np.minimum(1, t / 0.007)) ** 2


def air(long):
    """A brush, above where the clicks are."""
    t = seconds(0.12)
    return band(rng.standard_normal(len(t)), 6200, 10500) * np.minimum(1, t / 0.006) * np.exp(-t / long)


for n in range(slots[1], slots[-1]):
    at, place = beat(n), (n - slots[1]) % 4
    if place == 0:
        put(at, tap(E3, 1.0, 0.16), 0.27 * pace(at), -0.05)
        put(at, tap(E3 / 2, 0.5, 0.15), 0.15 * pace(at), 0.0)
    elif place == 2:
        put(at, tap(B3, 1.0, 0.13), 0.17 * pace(at), 0.12)
        put(at, air(0.03), 0.16 * light(at), 0.3)
    elif at > 7.2:  # the sixteenths come in for the last run up to the globe
        put(at, tap(E4, 0.7, 0.07), 0.065 * light(at), -0.3 if place == 1 else 0.3)
        put(at, air(0.014), 0.07 * light(at), -0.35)

# Held air behind the pulse. It opens slowly, and never moves off the home note.
t = np.arange(len(left)) / RATE
swell = over([(1.4, 0), (3.2, 0.25), (6.17, 0.42), (8.75, 0.66), (8.9, 0.5), (9.5, 0.6), (9.8, 1), (10.4, 0.8), (11.1, 0)])(t)
for note, a, shine in ((E3, 1, 0), (B3, 0.8, 0), (E4, 0.45, 0.2), (F4, 0.22, 0.5), (B4, 0.2, 0.7)):
    for channel, slip in ((left, -0.0011), (right, 0.0011)):
        channel += 0.035 * a * swell * np.maximum(0, swell - shine) / (1 - shine) * (
            np.sin(2 * np.pi * note * (1 + slip) * t + note) + 0.6 * np.sin(2 * np.pi * note * (1 - 0.4 * slip) * t))  # fmt: skip

# The end. All film long the pulse is a bare fifth. As the name arrives, the third joins it and the chord is whole.
t = seconds(16.45 - 14.22)
for note, a, fall, side in ((E3, 1, 0.75, 0), (B3, 0.62, 0.7, -0.35), (G4, 0.5, 0.62, 0.3), (E4, 0.32, 0.55, 0.1), (B4, 0.12, 0.4, -0.2)):
    x = np.sin(2 * np.pi * note * t) + 0.6 * np.sin(2 * np.pi * note * 1.0012 * t) + 0.12 * np.sin(4 * np.pi * note * t) * np.exp(-t / 0.2)
    x *= np.sin(np.pi / 2 * np.minimum(1, t / 0.045)) ** 2 * np.exp(-t / fall) * np.minimum(1, (t[-1] - t) / 0.35)
    put(14.22, x, 0.105 * a, side)

# The same room, a little further back.
n = int(0.9 * RATE)
wet = []
for channel in (left, right):
    tail = band(rng.standard_normal(n), 180, 3000) * np.exp(-seconds(0.9) / 0.16)
    tail /= np.sqrt((tail**2).sum())
    size = len(channel) + n
    wet.append(channel + 0.22 * np.fft.irfft(np.fft.rfft(channel, size) * np.fft.rfft(tail, size), size)[: len(channel)])
layer = np.stack(wet, 1)

# It steps back under each click, and starts to just before one.
CLICKS, LAYER = 10 ** (5.4 / 20), 10 ** (-0.0 / 20)
near = np.abs(clicks).max(1)
near = near[: len(near) // 48 * 48].reshape(-1, 48).max(1)
held, now = np.zeros(len(near)), 0.0
for i in range(len(near)):
    now = max(near[min(i + 6, len(near) - 1)], now * np.exp(-1 / 70))
    held[i] = now
dip = 1 - 0.5 * np.clip((held - 0.05) / 0.2, 0, 1)
dip = np.convolve(np.pad(dip, 4, mode="edge"), np.hanning(9) / np.hanning(9).sum(), "valid")
dip[int(14.15e3) :] = 1  # the closing chord and the knock are one sound
layer *= np.interp(np.arange(len(layer)) / 48, np.arange(len(dip)), dip)[:, None]
layer[int(11.2 * RATE) : int(11.55 * RATE)] = 0
hush = int(0.08 * RATE)
layer[int(11.2 * RATE) - hush : int(11.2 * RATE)] *= np.linspace(1, 0, hush)[:, None]
layer *= LAYER

result = layer if PART == "layer" else clicks * CLICKS + layer
print(f"peak {20 * np.log10(np.abs(result).max()):.1f} dB")
with wave.open(sys.argv[1], "wb") as file:
    file.setnchannels(2)
    file.setsampwidth(3)
    file.setframerate(RATE)
    whole = np.round(np.clip(result, -1, 1) * 8388607).astype("<i4")
    file.writeframes(whole.reshape(-1, 1).view("u1").reshape(-1, 4)[:, :3].tobytes())

"""Video 005 · CR7 por 24 horas
Procedural cinematic score + SFX, mixed under the ElevenLabs narration.
The voice only gets one linear gain (no EQ, compression, pitch or speed changes)."""
import json, re, sys, os, subprocess, tempfile, pathlib
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

ROOT = str(pathlib.Path(__file__).resolve().parent.parent)
OUT = sys.argv[1] if len(sys.argv) > 1 else ROOT + "/public/audio/ep005/mix_005.wav"
VOICE = sys.argv[2] if len(sys.argv) > 2 else ROOT + "/public/audio/ep005/narracion_005.mp3"
SR = 48000
VT = json.load(open(ROOT + "/src/ep005/voice-timings.json"))
END = VT["duration"]; VEND = VT["voiceEnd"]
N = int(END * SR); T = np.arange(N) / SR
rng = np.random.default_rng(5005)
WORDS = [w for l in VT["lines"] for w in l["words"]]
def norm(s): return re.sub(r"[¿?¡!,.:…]", "", s.lower())
def at(text, n=0): return [w["start"] for w in WORDS if norm(w["text"]) == norm(text)][n]
SHOTS = [float(x) for x in re.findall(r'\["[^"]+", ([\d.]+),', open(ROOT + "/src/ep005/time.ts").read())]

S = SHOTS
music = np.zeros((N, 2)); sfx = np.zeros((N, 2))

def lp(x, f, o=2): return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, "high", fs=SR, output="sos"), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], "band", fs=SR, output="sos"), x)

music = np.zeros((N, 2)); sfx = np.zeros((N, 2))

def add(buf, t0, sig, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i >= N or i + len(sig) <= 0: return
    if i < 0: sig = sig[-i:]; i = 0
    sig = sig[: N - i]
    l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
    buf[i:i + len(sig), 0] += sig * gain * l * 1.414
    buf[i:i + len(sig), 1] += sig * gain * r * 1.414

def env(n, a, d):  # attack/decay exponential
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)

def mtof(m): return 440 * 2 ** ((m - 69) / 12)

# ---------------- SFX ----------------
def whoosh(t0, g=0.35, dur=0.45):
    n = int(dur * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n)
    e = np.sin(np.pi * t / dur) ** 2
    lo = bp(x, 300, 1200) * (1 - t / dur) + bp(x, 1500, 6000) * (t / dur)
    add(sfx, t0 - dur * 0.55, lo * e, g, pan=-0.4)
    add(sfx, t0 - dur * 0.5, lo * e, g * 0.7, pan=0.4)

def boom(t0, g=0.8):
    n = int(1.6 * SR); t = np.arange(n) / SR
    f = 70 * np.exp(-t * 3) + 28
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.003, 0.5)
    s += lp(rng.standard_normal(n), 400) * env(n, 0.001, 0.12) * 0.6
    add(sfx, t0, s, g)

def tick(t0, g=0.25, f=3200, pan=0.0):
    n = int(0.03 * SR)
    s = bp(rng.standard_normal(n), f, f * 1.4) * env(n, 0.0005, 0.006)
    s += np.sin(2 * np.pi * f / 2 * np.arange(n) / SR) * env(n, 0.0005, 0.008) * 0.5
    add(sfx, t0, s, g, pan)

def heartbeat(t0, g=0.6):
    for dt, a in ((0, 1), (0.2, 0.7)):
        n = int(0.25 * SR); t = np.arange(n) / SR
        f = 60 * np.exp(-t * 10) + 38
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.004, 0.07)
        add(sfx, t0 + dt, lp(s, 200), g * a)

def zap(t0, g=0.18, f0=None, pan=0.0, bad=False):
    n = int(0.06 * SR); t = np.arange(n) / SR
    f0 = f0 or rng.uniform(1800, 4200)
    f = f0 * np.exp(-t * 25) + 600
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.018)
    if bad:
        n2 = int(0.18 * SR)
        s = np.sign(np.sin(2 * np.pi * 120 * np.arange(n2) / SR)) * env(n2, 0.002, 0.06) * 0.5
        s += bp(rng.standard_normal(n2), 2000, 5000) * env(n2, 0.001, 0.05)
    add(sfx, t0, s, g, pan)

def powerdown(t0, dur=0.45, g=0.4, up=False):
    n = int(dur * SR); t = np.arange(n) / SR
    f = 500 * np.exp(-t * 7) + 35 if not up else 35 + 500 * (t / dur) ** 2
    s = (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)))
    s *= (1 - t / dur) if not up else (t / dur)
    add(sfx, t0, lp(s, 2500), g)

def bonk(t0, g=0.6):
    n = int(0.35 * SR); t = np.arange(n) / SR
    f = 420 * np.exp(-t * 9) + 120
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.09)
    s += bp(rng.standard_normal(n), 800, 3000) * env(n, 0.0005, 0.01)
    add(sfx, t0, s, g)

def glitch(t0, dur=0.28, g=0.22):
    n = int(dur * SR)
    s = rng.standard_normal(n)
    s = np.repeat(s[::40], 40)[:n]
    s *= (np.arange(n) // 1200 % 2)
    add(sfx, t0, hp(s, 500), g, pan=rng.uniform(-.5, .5))

def sting(t0, g=0.45):  # startle / scare stinger: dissonant cluster
    n = int(1.4 * SR); t = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * mtof(m) * t * (1 + 0.003 * np.sin(t * 9))) for m in (74, 75, 80, 86))
    s = hp(s, 300) * env(n, 0.005, 0.45) * 0.3
    add(sfx, t0, s, g)

def chime(t0, g=0.25):
    for i, m in enumerate((74, 81, 86)):
        n = int(2.5 * SR); t = np.arange(n) / SR
        s = (np.sin(2 * np.pi * mtof(m) * t) + 0.2 * np.sin(2 * np.pi * mtof(m) * 2.76 * t)) * env(n, 0.002, 0.8)
        add(sfx, t0 + i * 0.12, s, g * 0.6, pan=(i - 1) * 0.4)

# riser into the surprise & final
def riser(t0, dur, g=0.25):
    n = int(dur * SR); t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    out = np.zeros(n)
    for a in range(0, n, 2400):
        f = 300 + 5000 * (a / n) ** 2
        b = min(n, a + 2400)
        out[a:b] = bp(noise[max(0, a - 2400):b], f, f * 1.6)[-(b - a):]
    tone = np.sin(2 * np.pi * np.cumsum(200 + 600 * (t / dur) ** 2) / SR) * 0.4
    add(music, t0, (out + tone) * (t / dur) ** 2, g)

# ---------- extra SFX for this episode ----------
def noise_sweep(t0, dur, f0, f1, g, pan=0.0, shape=None):
    n = int(dur * SR); x = rng.standard_normal(n); out = np.zeros(n); B = 2400
    for a in range(0, n, B):
        k = a / n; f = f0 + (f1 - f0) * k; b = min(n, a + B)
        out[a:b] = bp(x[max(0, a - B):b], max(40, f * 0.7), min(20000, f * 1.4))[-(b - a):]
    e = shape(np.arange(n) / n) if shape else np.sin(np.pi * np.arange(n) / n)
    add(sfx, t0, out * e, g, pan)

def wind(t0, dur, g, f=500, gust=3.0):
    n = int(dur * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n)
    w = bp(x, f * 0.5, f * 2.2) + 0.5 * bp(x, f * 3, f * 6)
    mod = 0.6 + 0.4 * np.sin(t * gust) * np.sin(t * gust * 1.7 + 1)
    e = np.minimum(1, t / 0.3) * np.minimum(1, (dur - t) / 0.3)
    add(sfx, t0, w * mod * e, g, -0.3); add(sfx, t0 + 0.013, w * mod[::-1] * e, g, 0.3)

def crack(t0, g=0.6):  # sonic crack / structural snap
    n = int(0.5 * SR); t = np.arange(n) / SR
    s = rng.standard_normal(n) * env(n, 0.0003, 0.04)
    s = hp(s, 1200) + lp(rng.standard_normal(n), 300) * env(n, 0.001, 0.15)
    add(sfx, t0, s, g)

def rumble(t0, dur, g):
    n = int(dur * SR); t = np.arange(n) / SR
    s = lp(rng.standard_normal(n), 120, 4) * 6 + 0.4 * np.sin(2 * np.pi * 34 * t)
    add(sfx, t0, s * np.minimum(1, t / 0.2) * np.exp(-t / (dur * 0.5)), g)

def screech(t0, dur=0.9, g=0.35):  # metal/planet braking grind
    n = int(dur * SR); t = np.arange(n) / SR
    f = 900 * np.exp(-t * 2.5) + 180
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = (np.sin(ph) + 0.6 * np.sin(ph * 2.03) + 0.4 * np.sign(np.sin(ph * 0.5))) * (1 - t / dur) ** 1.5
    s += bp(rng.standard_normal(n), 2000, 7000) * 0.4 * (1 - t / dur)
    add(sfx, t0, lp(s, 6000), g)

def wave_roar(t0, dur, g):
    n = int(dur * SR); t = np.arange(n) / SR
    s = lp(rng.standard_normal(n), 900) + 0.5 * bp(rng.standard_normal(n), 2000, 6000)
    add(sfx, t0, s * np.minimum(1, (t / dur) ** 1.5 * 1.3) * np.minimum(1, (dur - t) / 0.15), g)

def hit(t0, g=0.9):  # cinematic impact = boom + crack + sting body
    boom(t0, g); crack(t0, g * 0.4)


# ---------- MUSIC: sports-cinematic score, procedural ----------
BPM = 128; beat = 60 / BPM; bar = 4 * beat
ZERO = 52.77
SEC = [(0, 5.0, "hook"), (5.0, 7.7, "wake"), (7.7, 30.4, "drive"), (30.4, 36.8, "tired"), (36.8, 46.6, "tension"), (46.6, 50.2, "glory"), (50.2, ZERO, "freeze"), (ZERO, END, "comic")]
def sec_at(t):
    for a, b, n in SEC:
        if a <= t < b: return n
    return "comic"
CH = {"hook": [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]],
      "wake": [[60, 64, 67, 71], [57, 60, 64, 67]],
      "drive": [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]],
      "tired": [[45, 48, 52], [44, 48, 51]],
      "tension": [[50, 53, 57], [50, 53, 58], [50, 53, 57], [49, 52, 56]],
      "glory": [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]],
      "freeze": [[50, 53, 56]], "comic": [[60, 64, 67], [55, 59, 62]]}
def chord(t):
    c = CH[sec_at(t)]; return c[int(t / bar) % len(c)]
def saw(f, tt): return 2 * ((tt * f) % 1) - 1
def kick(t0, g):
    n = int(0.35 * SR); tt = np.arange(n) / SR
    add(music, t0, np.sin(2 * np.pi * np.cumsum(110 * np.exp(-tt * 22) + 45) / SR) * env(n, 0.002, 0.14), g)
def snare(t0, g):
    n = int(0.25 * SR); add(music, t0, (bp(rng.standard_normal(n), 900, 6000) + 0.4 * np.sin(2 * np.pi * 190 * np.arange(n) / SR)) * env(n, 0.001, 0.07), g)
def hat(t0, g, pan=0.3):
    n = int(0.05 * SR); add(music, t0, hp(rng.standard_normal(n), 7000) * env(n, 0.0005, 0.012), g, pan)
def stab(t0, ch, g, dur=0.35, cut=3000):
    n = int(dur * SR); tt = np.arange(n) / SR
    s = sum(saw(mtof(m + d), tt) for m in ch for d in (-0.08, 0.08))
    add(music, t0, lp(s, cut) * env(n, 0.004, dur * 0.4), g)
def tom(t0, g, f=110):
    n = int(0.5 * SR); tt = np.arange(n) / SR
    add(music, t0, np.sin(2 * np.pi * np.cumsum(f * np.exp(-tt * 6) + f * 0.5) / SR) * env(n, 0.002, 0.2), g)
# pads (all but comic/freeze)
for ci in range(int(END / bar) + 1):
    t0 = ci * bar; sc = sec_at(t0 + 0.01)
    if sc in ("comic",): continue
    ch = chord(t0 + 0.01); n = int(bar * SR * 1.15); tt = np.arange(n) / SR; s = np.zeros(n)
    for m in ch:
        for det in (-0.1, 0.1): s += saw(mtof(m + det), tt) * 0.5 + np.sin(2 * np.pi * mtof(m + det) * tt)
    s = lp(s, 1400 if sc != "freeze" else 500)
    e = np.minimum(1, tt / 0.3) * np.minimum(1, (bar * 1.15 - tt) / 0.3)
    g = {"tired": 0.010, "freeze": 0.014, "wake": 0.012}.get(sc, 0.011)
    i = int(t0 * SR); m2 = max(0, min(n, N - i)); seg_ = (s * e * g)[:m2]
    music[i:i + m2, 0] += seg_; music[i:i + m2, 1] += np.roll(seg_, 300)
for k in range(int(END / (beat / 4))):
    t0 = k * beat / 4; sc = sec_at(t0); ch = chord(t0); q = k % 16
    if sc == "hook":
        if q in (0, 6, 8, 14): kick(t0, 0.55)
        if q in (4, 12): snare(t0, 0.35)
        if q % 2 == 0: hat(t0, 0.07)
        if q in (0, 3, 6, 10): stab(t0, [m + 12 for m in ch], 0.05)
        if q % 2 == 0:
            n = int(0.15 * SR); tt = np.arange(n) / SR
            add(music, t0, lp(saw(mtof(ch[0] - 24), tt), 500) * env(n, 0.003, 0.08), 0.22)
    elif sc == "wake":
        if q % 2 == 0:
            m = ch[(k // 2) % len(ch)] + 12; n = int(0.4 * SR); tt = np.arange(n) / SR
            add(music, t0, np.sin(2 * np.pi * mtof(m) * tt) * env(n, 0.002, 0.15), 0.07, pan=0.4 * np.sin(k))
    elif sc == "drive":
        if q % 4 == 0: kick(t0, 0.5)
        if q in (4, 12): snare(t0, 0.3)
        if q % 2 == 1: hat(t0, 0.06)
        if q % 2 == 0:
            n = int(0.15 * SR); tt = np.arange(n) / SR
            add(music, t0, lp(saw(mtof(ch[0] - 24 + (12 if q % 8 == 6 else 0)), tt), 700) * env(n, 0.003, 0.07), 0.2)
        if q in (0, 3, 6, 10, 12):
            m = ch[(k // 3) % 3] + 24; n = int(0.25 * SR); tt = np.arange(n) / SR
            add(music, t0, lp(saw(mtof(m), tt), 4000) * env(n, 0.002, 0.06), 0.035, pan=0.5 * np.sin(k * 0.7))
    elif sc == "tension":
        dens = (t0 - 36.8) / 9.8
        if q % 4 == 0: kick(t0, 0.35 + 0.2 * dens)
        if q % 8 == 4: tom(t0, 0.25 + 0.2 * dens, 90)
        if dens > 0.5 and q % 2 == 0: tom(t0, 0.12 * dens, 140)
        if q % 2 == 1: hat(t0, 0.04 + 0.04 * dens)
        if q % 4 == 0:
            n = int(0.45 * SR); tt = np.arange(n) / SR
            add(music, t0, lp(saw(mtof(ch[0] - 24), tt), 400 + 800 * dens) * env(n, 0.005, 0.2), 0.22)
        if q % 8 == 0: stab(t0, [m + 12 for m in ch], 0.03 + 0.03 * dens, 0.6, 1500 + 2000 * dens)
    elif sc == "glory":
        if q in (0, 6, 8, 14): kick(t0, 0.55)
        if q in (4, 12): snare(t0, 0.4)
        hat(t0, 0.05 if q % 2 else 0.08)
        if q in (0, 8): stab(t0, [m + 12 for m in ch] + [ch[0] + 24], 0.07, 0.9, 5000)
        if q % 2 == 0:
            n = int(0.15 * SR); tt = np.arange(n) / SR
            add(music, t0, lp(saw(mtof(ch[0] - 24), tt), 800) * env(n, 0.003, 0.08), 0.22)
    elif sc == "comic":
        cb = 60 / 110 / 2; kk = int((t0 - ZERO) / cb)
        if abs(t0 - (ZERO + kk * cb)) < 1e-3 or True:
            pass
# comic: bouncy tuba + xylophone on its own grid
cb = 60 / 112 / 2
seq = [48, 55, 52, 55, 47, 55, 50, 55]
xy = [72, 76, 79, 76, 74, 77, 79, 83]
i = 0; t0 = ZERO + 1.1
while t0 < END - 0.6:
    n = int(0.22 * SR); tt = np.arange(n) / SR
    s = (np.sin(2 * np.pi * mtof(seq[i % 8] - 12) * tt) + 0.5 * saw(mtof(seq[i % 8] - 12), tt)) * env(n, 0.01, 0.09)
    add(music, t0, lp(s, 900), 0.28)
    if i % 2 == 0:
        n = int(0.3 * SR); tt = np.arange(n) / SR
        add(music, t0, (np.sin(2 * np.pi * mtof(xy[(i // 2) % 8]) * tt) + 0.3 * np.sin(2 * np.pi * mtof(xy[(i // 2) % 8]) * 3.9 * tt)) * env(n, 0.001, 0.08), 0.1, pan=0.3)
    i += 1; t0 += cb

# ---------------- SFX ----------------
def pop(t0, g=0.5):
    n = int(0.15 * SR); tt = np.arange(n) / SR
    add(sfx, t0, np.sin(2 * np.pi * np.cumsum(900 * np.exp(-tt * 20) + 300) / SR) * env(n, 0.001, 0.05), g)
def sparkle(t0, dur=1.2, g=0.18):
    for j in range(14):
        m = [84, 88, 91, 95, 96, 100][j % 6]; tt0 = t0 + j * dur / 14
        n = int(0.5 * SR); tt = np.arange(n) / SR
        add(sfx, tt0, np.sin(2 * np.pi * mtof(m) * tt) * env(n, 0.001, 0.15), g * (1 - j / 16), pan=np.sin(j * 1.3) * 0.7)
def ballkick(t0, g=0.6, big=False):
    n = int(0.3 * SR); tt = np.arange(n) / SR
    s = np.sin(2 * np.pi * np.cumsum(180 * np.exp(-tt * 30) + 70) / SR) * env(n, 0.001, 0.06)
    s += bp(rng.standard_normal(n), 600, 3500) * env(n, 0.0005, 0.012) * (1.5 if big else 0.8)
    add(sfx, t0, s, g)
    if big: boom(t0, g * 0.4)
def grass_step(t0, g=0.08):
    n = int(0.09 * SR); add(sfx, t0, bp(rng.standard_normal(n), 1500, 6000) * env(n, 0.002, 0.03) + lp(rng.standard_normal(n), 300) * env(n, 0.001, 0.02) * 0.5, g, pan=rng.uniform(-.2, .2))
def run_steps(a, b, rate=4.2, g=0.08):
    t = a
    while t < b: grass_step(t, g); t += 1 / rate
def netswish(t0, g=0.5):
    n = int(0.8 * SR); tt = np.arange(n) / SR
    add(sfx, t0, bp(rng.standard_normal(n), 1200, 7000) * np.minimum(1, tt / 0.01) * np.exp(-tt / 0.18), g)
    n2 = int(0.2 * SR); add(sfx, t0, lp(rng.standard_normal(n2), 200) * env(n2, 0.001, 0.06), g * 0.6)
def whistle(t0, dur=0.5, g=0.25):
    n = int(dur * SR); tt = np.arange(n) / SR
    f = 2950 + 120 * np.sign(np.sin(2 * np.pi * 28 * tt))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * bp(rng.standard_normal(n), 2500, 3500)
    add(sfx, t0, s * np.minimum(1, tt / 0.02) * np.minimum(1, (dur - tt) / 0.05), g)
def crowd(a, b, g, swell=None):
    n = int((b - a) * SR); tt = np.arange(n) / SR
    s = bp(rng.standard_normal(n), 300, 2200) * (0.7 + 0.3 * np.sin(tt * 1.3) * np.sin(tt * 0.7 + 1)) + 0.3 * bp(rng.standard_normal(n), 2500, 6000)
    e = np.minimum(1, tt / 0.4) * np.minimum(1, (b - a - tt) / 0.4)
    add(sfx, a, s * e, g, -0.25); add(sfx, a + 0.011, s[::-1] * e, g, 0.25)
def roar(t0, dur=2.5, g=0.6):
    n = int(dur * SR); tt = np.arange(n) / SR
    s = bp(rng.standard_normal(n), 250, 3000) + 0.4 * bp(rng.standard_normal(n), 3000, 7000)
    e = np.minimum(1, tt / 0.15) * np.exp(-np.maximum(0, tt - 0.6) / (dur * 0.45))
    add(sfx, t0, s * e, g, -0.3); add(sfx, t0 + 0.017, s[::-1] * e, g, 0.3)
def alarm(t0, dur, g=0.22):
    t = t0
    while t < t0 + dur:
        for d in (0, 0.09):
            n = int(0.06 * SR); tt = np.arange(n) / SR
            add(sfx, t + d, np.sign(np.sin(2 * np.pi * 2100 * tt)) * env(n, 0.002, 0.04) * 0.5, g)
        t += 0.32
def slide(t0, dur=0.6, g=0.3, up=False):
    n = int(dur * SR); tt = np.arange(n) / SR
    f = 1400 * np.exp(-tt * 3) + 300 if not up else 300 + 1100 * (tt / dur)
    s = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.02 * np.sin(2 * np.pi * 6 * tt))) / SR)
    add(sfx, t0, s * np.minimum(1, tt / 0.03) * np.minimum(1, (dur - tt) / 0.05), g)
def boing(t0, g=0.35):
    n = int(0.5 * SR); tt = np.arange(n) / SR
    f = 180 + 80 * np.sin(2 * np.pi * 9 * tt) * np.exp(-tt * 4)
    add(sfx, t0, np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.2), g)

for c in S[1:]: whoosh(c, 0.12)
# hook
run_steps(0.0, 0.8, 5, 0.1); ballkick(0.85, 0.8, True); whoosh(1.2, 0.3, 0.4); netswish(1.35, 0.6); roar(1.35, 3.0, 0.45)
crowd(0, 5.0, 0.07)
riser(2.4, 0.8, 0.2); hit(3.2, 0.5); sparkle(3.2, 1.4, 0.2); chime(3.25, 0.3)
# wake
alarm(5.0, 1.0, 0.2); powerdown(6.0, 0.9, 0.18, up=True); sparkle(6.1, 1.3, 0.18); chime(5.6, 0.25)
# hora 1
for w in ("hora", ): pass
for h in range(4): tick(at("hora", h) - 0.02, 0.4, 3000); boom(at("hora", h), 0.25)
ballkick(7.7 + 1.35, 0.4)
for tt_ in [0.15, 0.55, 0.95, 1.35, 2.4, 2.78]: ballkick(10.4 + tt_, 0.35)
bonk(10.4 + 1.85, 0.3)
# hora 5
whistle(13.5, 0.35, 0.18); crowd(13.5, 30.4, 0.05)
run_steps(13.5, 20.4, 4.3, 0.09)
t_ = 13.5
while t_ < 20.1: ballkick(t_, 0.12); t_ += 2 * np.pi / 13
whoosh(17.1, 0.3, 0.35); rumble(17.55, 0.4, 0.3)
ballkick(20.5, 0.8, True); netswish(21.2, 0.55); roar(21.2, 2.2, 0.4)
# hora 10
run_steps(23.25, 26.6, 4.3, 0.09); whoosh(25.45, 0.25, 0.6)
powerdown(26.4, 1.6, 0.12, up=True)
ballkick(28.0, 0.7, True); netswish(28.73, 0.55); roar(28.73, 1.8, 0.4)
# tired
for j in range(14):
    tb = 30.6 + j * max(0.36, 0.62 - j * 0.02)
    if tb < 36.7: heartbeat(tb, 0.5 + j * 0.02)
powerdown(30.6, 1.2, 0.15)
# hora 23 stadium
crowd(36.8, 52.9, 0.14); whistle(37.0, 0.25, 0.12)
ballkick(40.9, 0.35)
run_steps(40.9, 45.7, 4.5, 0.1)
t_ = 41.2
while t_ < 45.4: ballkick(t_, 0.12); t_ += 2 * np.pi / 12.5
rumble(42.1, 0.5, 0.3); whoosh(43.6, 0.3)
riser(44.4, 1.45, 0.3)
ballkick(45.9, 0.9, True); whoosh(46.4, 0.35, 0.6)
netswish(47.25, 0.7); hit(47.25, 0.6); roar(47.25, 4.5, 0.75); sparkle(47.3, 1.5, 0.15)
for j in range(8): pop(47.4 + j * 0.13, 0.12)
run_steps(47.85, 48.8, 5, 0.1); whoosh(48.85, 0.35); boom(49.55, 0.5); roar(49.6, 2.0, 0.5)
# freeze + countdown
for j in range(6): tick(50.2 + j * 0.5, 0.45, 2600 if j < 5 else 3600)
for s_ in (50.27, 50.77, 51.27, 51.77, 52.27): zap(s_, 0.08, 1500)
whistle(ZERO, 1.0, 0.3); glitch(ZERO, 0.4, 0.3); powerdown(ZERO + 0.05, 0.9, 0.45)
# comic
slide(54.75, 0.55, 0.3); bonk(55.25, 0.6); boing(55.35, 0.3); sparkle(55.4, 0.8, 0.1)
chime(57.4, 0.25); sparkle(58.5, 1.0, 0.15)
sting(61.95, 0.35); slide(61.95, 0.8, 0.18)

# ---------- VOICE + MIX ----------
tmp = tempfile.mktemp(suffix=".wav")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", VOICE, tmp], check=True)
v, vsr = sf.read(tmp); os.remove(tmp)
if v.ndim > 1: v = v.mean(1)
if vsr != SR: v = resample_poly(v, SR, vsr)  # sample-rate conversion only (pitch/speed untouched)
voice = np.zeros(N); voice[: min(N, len(v))] = v[:N]
vd = lp((np.abs(voice) > 0.02).astype(float), 3)
music *= (1 - 0.75 * np.clip(vd * 1.4, 0, 1))[:, None]
sfx *= (1 - 0.5 * np.clip(vd * 1.4, 0, 1))[:, None]
fade = np.clip((END - T) / 1.0, 0, 1) * np.clip(T / 0.02, 0, 1)
bed = (music * 0.85 + sfx * 0.9) * fade[:, None]
bed = np.tanh(bed * 1.1) / np.tanh(1.1)
sp = vd > 0.5
r = lambda x: 20 * np.log10(np.sqrt((x[sp] ** 2).mean()))
bed *= 10 ** ((r(voice) - 11 - r(bed.mean(1))) / 20)   # bed 10 dB under the narration
mix = bed + voice[:, None]
g = 0.89 / np.max(np.abs(mix))
mix *= g
print("voz %.1f dB / fondo %.1f dB / ganancia voz %.2f dB" % (r(voice), r(bed.mean(1)), 20 * np.log10(g)))
os.makedirs(os.path.dirname(OUT), exist_ok=True)
sf.write(OUT, mix.astype(np.float32), SR, subtype="PCM_16")
sf.write(os.path.join(os.path.dirname(OUT), "musica_y_efectos_005.wav"), (bed * g).astype(np.float32), SR, subtype="PCM_16")
print("ok", mix.shape, END)

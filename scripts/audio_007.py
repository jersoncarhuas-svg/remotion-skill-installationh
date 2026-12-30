"""Video 007 · Messi + CR7
Procedural cinematic score + SFX, mixed under the ElevenLabs narration.
The voice only gets one linear gain (no EQ, compression, pitch or speed changes)."""
import json, re, sys, os, subprocess, tempfile, pathlib
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

ROOT = str(pathlib.Path(__file__).resolve().parent.parent)
OUT = sys.argv[1] if len(sys.argv) > 1 else ROOT + "/public/audio/ep007/mix_007.wav"
VOICE = sys.argv[2] if len(sys.argv) > 2 else ROOT + "/public/audio/ep007/narracion_007.mp3"
SR = 48000
VT = json.load(open(ROOT + "/src/ep007/voice-timings.json"))
END = VT["duration"]; VEND = VT["voiceEnd"]
N = int(END * SR); T = np.arange(N) / SR
rng = np.random.default_rng(7007)
WORDS = [w for l in VT["lines"] for w in l["words"]]
def norm(s): return re.sub(r"[¿?¡!,.:…]", "", s.lower())
def at(text, n=0): return [w["start"] for w in WORDS if norm(w["text"]) == norm(text)][n]
SHOTS = [float(x) for x in re.findall(r'\["[^"]+", ([\d.]+),', open(ROOT + "/src/ep007/time.ts").read())]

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



# ---------- MUSIC: original procedural score ----------
BPM = 128; beat = 60 / BPM; bar = 4 * beat
ZERO = 0
SEC = [(0, 5.9, "hook"), (5.9, 17.45, "drive"), (17.45, 20.1, "mind"), (20.1, 23.4, "glory"), (23.4, 25.35, "silent"),
       (25.35, 32.3, "tired"), (32.3, 38.7, "tension"), (38.7, 47.25, "drive"), (47.25, END + 1, "glory")]
def sec_at(t):
    for a, b, n in SEC:
        if a <= t < b: return n
    return "glory"
CH = {"hook": [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]],
      "wake": [[60, 64, 67, 71], [57, 60, 64, 67]],
      "mind": [[62, 65, 69, 72], [58, 62, 65, 69]],
      "drive": [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]],
      "tired": [[45, 48, 52], [44, 48, 51]],
      "tension": [[50, 53, 57], [50, 53, 58], [50, 53, 57], [49, 52, 56]],
      "glory": [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]],
      "freeze": [[50, 53, 56]], "silent": [[50, 53, 56]], "comic": [[60, 64, 67], [55, 59, 62]]}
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
def bass(t0, m, g, cut=600, d=0.08):
    n = int(0.15 * SR); tt = np.arange(n) / SR
    add(music, t0, lp(saw(mtof(m), tt), cut) * env(n, 0.003, d), g)
for ci in range(int(END / bar) + 1):
    t0 = ci * bar; sc = sec_at(t0 + 0.01)
    if sc in ("comic", "silent"): continue
    ch = chord(t0 + 0.01); n = int(bar * SR * 1.15); tt = np.arange(n) / SR; s = np.zeros(n)
    for m in ch:
        for det in (-0.1, 0.1): s += saw(mtof(m + det), tt) * 0.5 + np.sin(2 * np.pi * mtof(m + det) * tt)
    s = lp(s, 1400 if sc != "freeze" else 500)
    e = np.minimum(1, tt / 0.3) * np.minimum(1, (bar * 1.15 - tt) / 0.3)
    g = {"tired": 0.010, "freeze": 0.014, "wake": 0.012, "mind": 0.012}.get(sc, 0.011)
    i = int(t0 * SR); m2 = max(0, min(n, N - i)); seg_ = (s * e * g)[:m2]
    music[i:i + m2, 0] += seg_; music[i:i + m2, 1] += np.roll(seg_, 300)
for k in range(int(END / (beat / 4))):
    t0 = k * beat / 4; sc = sec_at(t0); ch = chord(t0); q = k % 16
    if sc == "hook":
        if q in (0, 6, 8, 14): kick(t0, 0.55)
        if q in (4, 12): snare(t0, 0.35)
        if q % 2 == 0: hat(t0, 0.07); bass(t0, ch[0] - 24, 0.22, 500)
        if q in (0, 3, 6, 10): stab(t0, [m + 12 for m in ch], 0.05)
    elif sc in ("wake", "mind"):
        if q % 2 == 0:
            m = ch[(k // 2) % len(ch)] + 12; n = int(0.4 * SR); tt = np.arange(n) / SR
            add(music, t0, np.sin(2 * np.pi * mtof(m) * tt) * env(n, 0.002, 0.15), 0.07, pan=0.4 * np.sin(k))
        if sc == "mind" and q % 8 == 0: kick(t0, 0.3)
    elif sc == "drive":
        if q % 4 == 0: kick(t0, 0.5)
        if q in (4, 12): snare(t0, 0.3)
        if q % 2 == 1: hat(t0, 0.06)
        if q % 2 == 0: bass(t0, ch[0] - 24 + (12 if q % 8 == 6 else 0), 0.2, 700, 0.07)
        if q in (0, 3, 6, 10, 12):
            m = ch[(k // 3) % 3] + 24; n = int(0.25 * SR); tt = np.arange(n) / SR
            add(music, t0, lp(saw(mtof(m), tt), 4000) * env(n, 0.002, 0.06), 0.035, pan=0.5 * np.sin(k * 0.7))
    elif sc == "tension":
        dens = min(1, (t0 - 32.3) / 6.4)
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
        if q % 2 == 0: bass(t0, ch[0] - 24, 0.22, 800)
for a_, b_ in ((23.45, 25.3),):
    m = np.clip(np.minimum((a_ - T) / 0.08, (T - b_) / 0.3), 0, 1)
    music *= m[:, None]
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


def shutter(t0, g=0.25):
    n = int(0.06 * SR)
    for d in (0, 0.035):
        add(sfx, t0 + d, hp(rng.standard_normal(n), 2500) * env(n, 0.0005, 0.01), g, pan=rng.uniform(-.7, .7))
def bell(t0, g=0.35):
    for j in range(3):
        n = int(1.6 * SR); tt = np.arange(n) / SR
        s = sum(a * np.sin(2 * np.pi * 1320 * r * tt) for r, a in ((1, 1), (2.4, 0.4), (3.9, 0.2), (5.4, 0.1))) * env(n, 0.001, 0.35)
        add(sfx, t0 + j * 0.16, s, g * (1 - j * 0.25), pan=(j - 1) * 0.4)
def paper(t0, g=0.2): noise_sweep(t0, 0.25, 3000, 6000, g)
def dribble(a, b, sp=13, g=0.1):
    t_ = a
    while t_ < b: ballkick(t_, g); t_ += 2 * np.pi / sp

for c in S[1:]: whoosh(c, 0.12)
# 1 fusion
crowd(0, 9.3, 0.08)
for j in range(10): ballkick(0.1 + j * 0.45, 0.12)
whoosh(0.5, 0.25); boom(0.75, 0.3)
powerdown(0.4, 1.6, 0.22, up=True); rumble(0.8, 1.3, 0.25); riser(0.9, 1.1, 0.25)
hit(2.0, 0.7); sparkle(2.0, 1.6, 0.22); chime(2.05, 0.3); roar(2.1, 2.0, 0.35)
heartbeat(3.4, 0.4); zap(3.6, 0.1); zap(3.9, 0.1, 3000); whoosh(4.9, 0.25); sparkle(5.0, 0.8, 0.12)
# 3 keepy-ups
for j in range(8): ballkick(6.15 + j * 0.33, 0.3)
whoosh(8.5, 0.2); bonk(8.95, 0.25); ballkick(9.3, 0.3)
# split: Messi side
crowd(9.3, 23.4, 0.06); run_steps(9.5, 11.4, 4.4, 0.09); dribble(9.5, 11.3)
bonk(10.25, 0.25); bonk(10.75, 0.25); ballkick(11.45, 0.6, True); whoosh(11.6, 0.3); netswish(12.05, 0.5); roar(12.05, 1.2, 0.3); chime(12.1, 0.18)
# CR side
run_steps(13.3, 14.7, 5.5, 0.11); noise_sweep(13.3, 1.2, 300, 3000, 0.12)
ballkick(14.75, 1.0, True); crack(14.75, 0.4); netswish(15.17, 0.6); roar(15.2, 1.0, 0.3)
ballkick(15.4, 0.3); whoosh(15.7, 0.3, 0.5); bonk(15.95, 0.5); netswish(16.4, 0.5); roar(16.4, 1.0, 0.3)
# anticipation
for j in range(6): zap(17.6 + j * 0.16, 0.08, 2200 + j * 300, pan=np.sin(j * 2))
chime(18.2, 0.15); whoosh(19.1, 0.35); run_steps(19.05, 20.1, 4.6, 0.09)
# beat + leap
run_steps(20.1, 23.2, 4.5, 0.1); dribble(20.1, 21.3)
bonk(20.75, 0.3); bonk(21.15, 0.3); noise_sweep(21.1, 0.5, 2000, 500, 0.2)
whoosh(21.45, 0.35, 0.8); heartbeat(21.6, 0.5); boom(22.2, 0.25); roar(22.2, 1.0, 0.3)
# problem
sting(23.45, 0.4); glitch(23.45, 0.3, 0.2); powerdown(23.5, 1.2, 0.2)
for j in range(5): heartbeat(23.7 + j * 0.42, 0.55)
# brain
for j in range(14): zap(25.4 + j * 0.11, 0.08, pan=np.sin(j))
for j in range(3): zap(26.4 + j * 0.2, 0.15, bad=True)
# anatomy: accelerating heart, exhaustion
tb = 27.0
while tb < 32.0:
    heartbeat(tb, 0.55); tb += max(0.33, 0.62 - (tb - 27) * 0.06)
alarm(30.2, 1.2, 0.12); powerdown(31.4, 0.9, 0.3); boom(31.5, 0.4)
# world cup final
crowd(32.3, 38.7, 0.14); roar(32.4, 2.5, 0.25); whistle(32.5, 0.3, 0.1)
for j in range(8): heartbeat(35.1 + j * 0.45, 0.45)
ballkick(37.4, 0.4); ballkick(37.95, 0.35); run_steps(38.0, 40.5, 4.5, 0.1); dribble(38.0, 40.1)
# goal 1
bonk(39.55, 0.25); bonk(40.15, 0.25); riser(39.6, 0.95, 0.2)
ballkick(40.55, 0.9, True); whoosh(40.7, 0.3); netswish(41.0, 0.7); hit(41.0, 0.5); roar(41.0, 2.5, 0.6)
# goal 2
ballkick(41.55, 0.4); whoosh(41.9, 0.3, 0.6); run_steps(41.45, 42.3, 4.6, 0.1)
heartbeat(42.4, 0.5); bonk(42.99, 0.7); boom(42.99, 0.35); netswish(43.54, 0.7); hit(43.54, 0.55); roar(43.54, 2.5, 0.7)
# goal 3
ballkick(43.95, 0.45); ballkick(44.45, 0.35); run_steps(44.45, 46.5, 4.6, 0.11); dribble(44.5, 46.2)
bonk(45.5, 0.25); riser(45.3, 1.3, 0.3)
for j in range(3): heartbeat(45.6 + j * 0.3, 0.4)
ballkick(46.6, 1.1, True); crack(46.6, 0.4); whoosh(46.75, 0.45, 0.6); sparkle(46.7, 0.6, 0.15)
netswish(47.25, 0.9); hit(47.25, 0.9); roar(47.25, 5.0, 0.9); whistle(47.6, 1.2, 0.2)
for j in range(10): pop(47.5 + j * 0.12, 0.12)
sparkle(47.4, 1.6, 0.2); noise_sweep(47.6, 1.0, 1500, 600, 0.2)
# team
crowd(47.25, 56.65, 0.12); roar(50.3, 3.0, 0.45); chime(51.0, 0.2)
# next pair
hit(54.15, 0.4); sting(54.4, 0.15); pop(55.8, 0.35)
# subscribe + final energy
whoosh(56.7, 0.2); tick(57.05, 0.6, 1800); pop(57.05, 0.6); bell(57.12, 0.35); sparkle(57.2, 1.0, 0.15)
riser(58.6, 1.6, 0.28); powerdown(58.7, 1.5, 0.2, up=True); hit(59.5, 0.6); sparkle(59.55, 1.8, 0.2); chime(59.6, 0.3); roar(59.6, 2.6, 0.35)
for j in range(10): zap(59.8 + j * 0.2, 0.07, pan=np.sin(j * 1.7))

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
sf.write(os.path.join(os.path.dirname(OUT), "musica_y_efectos_007.wav"), (bed * g).astype(np.float32), SR, subtype="PCM_16")
print("ok", mix.shape, END)

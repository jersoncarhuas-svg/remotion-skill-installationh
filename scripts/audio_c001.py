"""Comercial 001 · 'Tres aromas, tres destinos'
Procedural cinematic score + SFX, mixed under the ElevenLabs narration.
The voice only gets one linear gain (no EQ, compression, pitch or speed changes)."""
import json, re, sys, os, subprocess, tempfile, pathlib
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

ROOT = str(pathlib.Path(__file__).resolve().parent.parent)
OUT = sys.argv[1] if len(sys.argv) > 1 else ROOT + "/public/audio/comercial001/mix_comercial001.wav"
VOICE = sys.argv[2] if len(sys.argv) > 2 else ROOT + "/public/audio/comercial001/narracion_comercial001.mp3"
SR = 48000
VT = json.load(open(ROOT + "/src/c001/voice-timings.json"))
END = VT["duration"]; VEND = VT["voiceEnd"]
N = int(END * SR); T = np.arange(N) / SR
rng = np.random.default_rng(1001)
WORDS = [w for l in VT["lines"] for w in l["words"]]
def norm(s): return re.sub(r"[¿?¡!,.:…]", "", s.lower())
def at(text, n=0): return [w["start"] for w in WORDS if norm(w["text"]) == norm(text)][n]
SHOTS = [float(x) for x in re.findall(r'\["[^"]+", ([\d.]+),', open(ROOT + "/src/c001/time.ts").read())]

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

# ---------- MUSIC: premium ad score, one tempo, four moods ----------
BPM = 100; beat = 60 / BPM; bar = 4 * beat
SEC = [(0, S[4], "intro"), (S[4], S[7], "citrus"), (S[7], S[11], "gold"), (S[11], S[15], "night"), (S[15], S[17], "trio"), (S[17], END, "finale")]
def sec_at(t):
    for a, b, n in SEC:
        if a <= t < b: return n
    return "finale"
CH = {"intro": [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]],
      "citrus": [[65, 69, 72, 76], [62, 65, 69, 72], [58, 62, 65, 69], [60, 64, 67, 70]],
      "gold": [[50, 53, 57, 60], [46, 50, 53, 57], [52, 56, 59, 62], [50, 53, 57, 60]],
      "night": [[45, 48, 52, 55], [41, 45, 48, 52], [43, 47, 50, 53], [40, 44, 47, 50]],
      "trio": [[53, 57, 60, 64], [55, 59, 62, 65], [57, 60, 64, 67], [59, 62, 65, 69]],
      "finale": [[60, 64, 67, 71], [57, 60, 64, 69], [53, 57, 60, 64], [55, 59, 62, 67]]}
def chord(t): return CH[sec_at(t)][int(t / bar) % 4]
def xfade(t, a, b, f=0.25): return np.clip((t - a) / f, 0, 1) * np.clip((b - t) / f, 0, 1)
# pads
pad = np.zeros(N)
for ci in range(int(END / (bar / 2)) + 1):
    t0 = ci * bar / 2; ch = chord(t0 + 0.01); n = int(bar / 2 * SR * 1.2); tt = np.arange(n) / SR; s = np.zeros(n)
    for m in ch:
        for det in (-0.07, 0.07): s += np.sin(2 * np.pi * mtof(m + det) * tt) + 0.3 * np.sin(4 * np.pi * mtof(m + det) * tt)
    e = np.minimum(1, tt / 0.25) * np.minimum(1, (bar / 2 * 1.2 - tt) / 0.3)
    i = int(t0 * SR); pad[i:i + n] += (s * e * 0.018)[: max(0, min(n, N - i))]
music += np.stack([pad, np.roll(pad, 500)], 1)
# per-section instruments on an 8th/16th grid
for k in range(int(END / (beat / 4))):
    t0 = k * beat / 4; sc = sec_at(t0); ch = chord(t0); q = k % 16
    if sc == "intro" and q % 4 == 0:  # soft piano arpeggio
        m = ch[(k // 4) % 4] + 12; n = int(1.2 * SR); tt = np.arange(n) / SR
        s = (np.sin(2 * np.pi * mtof(m) * tt) + 0.3 * np.sin(4 * np.pi * mtof(m) * tt)) * env(n, 0.004, 0.45)
        add(music, t0, s, 0.09, pan=0.3 * np.sin(k))
    if sc == "citrus":
        if q % 2 == 0:  # bright pluck arpeggio
            m = ch[[0, 1, 2, 3, 2, 1, 3, 2][(k // 2) % 8]] + 12; n = int(0.25 * SR); tt = np.arange(n) / SR
            s = (2 * ((tt * mtof(m)) % 1) - 1) * env(n, 0.002, 0.07)
            add(music, t0, lp(s, 5000), 0.06, pan=0.5 * np.sin(k * 0.7))
        if q in (0, 8):
            n = int(0.4 * SR); tt = np.arange(n) / SR
            add(music, t0, np.sin(2 * np.pi * np.cumsum(90 * np.exp(-tt * 18) + 48) / SR) * env(n, 0.002, 0.18), 0.5)
        if q in (4, 12):
            n = int(0.2 * SR); add(music, t0, bp(rng.standard_normal(n), 900, 5000) * env(n, 0.001, 0.05), 0.25)
        if q % 2 == 1:
            n = int(0.05 * SR); add(music, t0, hp(rng.standard_normal(n), 7000) * env(n, 0.001, 0.015), 0.08, pan=0.4)
    if sc == "gold":
        if q in (0, 10):
            n = int(0.5 * SR); tt = np.arange(n) / SR
            add(music, t0, np.sin(2 * np.pi * np.cumsum(70 * np.exp(-tt * 14) + 44) / SR) * env(n, 0.003, 0.25), 0.4)
        if q in (4, 12):  # finger snap
            n = int(0.08 * SR); add(music, t0, bp(rng.standard_normal(n), 1800, 4500) * env(n, 0.0005, 0.02), 0.25)
        if q in (0, 3, 6, 10, 13):  # oud-like pluck (harmonic minor colour)
            m = [62, 65, 69, 70, 73, 74][(k // 3) % 6]; n = int(0.6 * SR); tt = np.arange(n) / SR
            s = sum(np.sin(2 * np.pi * mtof(m) * h * tt) / h for h in (1, 2, 3, 4)) * env(n, 0.002, 0.18)
            add(music, t0, lp(s, 3000), 0.07, pan=-0.3)
        if q == 0:
            m = ch[0] - 12; n = int(bar * SR); tt = np.arange(n) / SR
            add(music, t0, np.sin(2 * np.pi * mtof(m) * tt) * env(n, 0.02, 1.2), 0.16)
    if sc == "night":
        m = ch[0] - 12; n = int(0.2 * SR); tt = np.arange(n) / SR
        if q % 2 == 0:  # pulsing synth bass
            s = (2 * ((tt * mtof(m)) % 1) - 1) * env(n, 0.003, 0.1)
            add(music, t0, lp(s, 600 + 400 * (q % 4 == 0)), 0.18)
        if q in (0, 8):
            n2 = int(0.5 * SR); tt2 = np.arange(n2) / SR
            add(music, t0, np.sin(2 * np.pi * np.cumsum(80 * np.exp(-tt2 * 14) + 42) / SR) * env(n2, 0.002, 0.25), 0.55)
        if q in (4, 12):
            n2 = int(0.25 * SR); add(music, t0, bp(rng.standard_normal(n2), 1200, 6000) * env(n2, 0.001, 0.08), 0.22)
        n3 = int(0.04 * SR); add(music, t0, hp(rng.standard_normal(n3), 8000) * env(n3, 0.0005, 0.01), 0.06 * (1.6 if q % 4 == 2 else 1), pan=0.3)
    if sc in ("trio", "finale"):
        if q % 4 == 0:
            m = ch[(k // 4) % 4] + 12; n = int(0.9 * SR); tt = np.arange(n) / SR
            s = (np.sin(2 * np.pi * mtof(m) * tt) + 0.3 * np.sin(4 * np.pi * mtof(m) * tt)) * env(n, 0.004, 0.35)
            add(music, t0, s, 0.08, pan=0.3 * np.sin(k))
        if q in (0, 8) and (sc == "trio" or t0 < END - 1.2):
            n = int(0.45 * SR); tt = np.arange(n) / SR
            add(music, t0, np.sin(2 * np.pi * np.cumsum(85 * np.exp(-tt * 16) + 46) / SR) * env(n, 0.002, 0.2), 0.42)
        if q in (4, 12):
            n = int(0.2 * SR); add(music, t0, bp(rng.standard_normal(n), 900, 5000) * env(n, 0.001, 0.05), 0.18)
        if q % 2 == 1:
            n = int(0.05 * SR); add(music, t0, hp(rng.standard_normal(n), 7000) * env(n, 0.001, 0.015), 0.06, pan=-0.4)

# ---------------- SFX ----------------
def pop(t0, g=0.5):
    n = int(0.15 * SR); tt = np.arange(n) / SR
    add(sfx, t0, np.sin(2 * np.pi * np.cumsum(900 * np.exp(-tt * 20) + 300) / SR) * env(n, 0.001, 0.05), g)
def spray(t0, g=0.45):
    n = int(0.55 * SR); tt = np.arange(n) / SR
    s = bp(rng.standard_normal(n), 2500, 11000) * np.minimum(1, tt / 0.01) * np.exp(-tt / 0.22)
    add(sfx, t0, s, g, pan=0.2)
def clink(t0, g=0.3):
    for f, a in ((2630, 1), (3970, 0.6), (5210, 0.35)):
        n = int(0.6 * SR); tt = np.arange(n) / SR
        add(sfx, t0, np.sin(2 * np.pi * f * tt) * env(n, 0.001, 0.12) * a, g)
def sparkle(t0, dur=1.2, g=0.18):
    for i in range(14):
        m = [84, 88, 91, 95, 96, 100][i % 6]; tt0 = t0 + i * dur / 14
        n = int(0.5 * SR); tt = np.arange(n) / SR
        add(sfx, tt0, np.sin(2 * np.pi * mtof(m) * tt) * env(n, 0.001, 0.15), g * (1 - i / 16), pan=np.sin(i * 1.3) * 0.7)
def step(t0, g=0.15):
    n = int(0.12 * SR); tt = np.arange(n) / SR
    add(sfx, t0, (lp(rng.standard_normal(n), 900) * 0.6 + bp(rng.standard_normal(n), 2000, 5000) * 0.3) * env(n, 0.001, 0.03), g)
def footsteps(a, b, rate, g=0.15):
    t = a
    while t < b: step(t, g); t += 1 / rate
def city_hum(t0, dur, g):
    n = int(dur * SR); tt = np.arange(n) / SR
    s = lp(rng.standard_normal(n), 300, 4) * 4 + bp(rng.standard_normal(n), 600, 1400) * 0.3 * (0.6 + 0.4 * np.sin(tt * 0.9))
    add(sfx, t0, s * np.minimum(1, tt / 0.4) * np.minimum(1, (dur - tt) / 0.4), g)

for c in S[1:]: whoosh(c, 0.16)
chime(0.05, 0.25); sparkle(at("palabra"), 0.8, 0.12)
footsteps(S[2] + 0.5, S[2] + 1.8, 3.2, 0.14)
for w in (at("tres", 1), at("tres", 2), at("huella") - 0.2): clink(w, 0.12); powerdown(w, 0.25, 0.08, up=True)
clink(S[4] + 0.15, 0.3); spray(S[4] + 1.0, 0.5)
riser(S[5] - 0.8, 0.8, 0.3); hit(S[5], 0.55); sparkle(S[5] + 0.05, 1.4, 0.2)
for w in ("energía", "frescura", "dulzura"): pop(at(w), 0.35)
chime(at("mandarin"), 0.35); sparkle(at("mandarin"), 0.8, 0.12)
clink(S[7] + 0.25, 0.3); spray(S[7] + 1.4, 0.5)
riser(S[8] - 0.7, 0.7, 0.25); boom(S[8], 0.5); sparkle(S[8] + 0.05, 1.2, 0.15)
footsteps(S[8] + 0.5, S[8] + 2.6, 2.0, 0.12)
for w in ("intenso", "cálido", "envolvente"): pop(at(w), 0.3)
chime(at("khamrah"), 0.35)
powerdown(S[11] + 0.05, 0.6, 0.2)
clink(S[11] + 0.35, 0.3); spray(S[11] + 1.05, 0.5)
riser(S[12] - 0.6, 0.6, 0.25); hit(S[12], 0.5)
city_hum(S[12], S[15] - S[12], 0.25)
footsteps(S[12] + 0.1, S[13], 2.6, 0.14)
for w in ("misterioso", "seductor"): pop(at(w), 0.3)
tick(at("decidido") - 0.05, 0.35, 3500); tick(at("decidido") + 0.03, 0.25, 2800)
chime(at("afnan"), 0.35)
hit(S[15], 0.5); sparkle(S[15], 1.5, 0.15)
riser(S[17] - 1.2, 1.15, 0.2); boom(S[17], 0.4)
whoosh(at("elige"), 0.3); sparkle(at("elige"), 1.0, 0.12)
chime(at("pedido"), 0.45); sparkle(at("pedido"), 1.4, 0.18)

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
sf.write(os.path.join(os.path.dirname(OUT), "musica_y_efectos_comercial001.wav"), (bed * g).astype(np.float32), SR, subtype="PCM_16")
print("ok", mix.shape, END)

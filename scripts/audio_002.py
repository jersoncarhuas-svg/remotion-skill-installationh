"""Episode 002 · '¿Y si la Tierra dejara de girar 5 segundos?'
Procedural cinematic score + SFX, mixed under the ElevenLabs narration.
The voice only gets one linear gain (no EQ, compression, pitch or speed changes)."""
import json, re, sys, os, subprocess, tempfile, pathlib
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

ROOT = str(pathlib.Path(__file__).resolve().parent.parent)
OUT = sys.argv[1] if len(sys.argv) > 1 else ROOT + "/public/audio/final002/mix_002.wav"
VOICE = sys.argv[2] if len(sys.argv) > 2 else ROOT + "/public/audio/elevenlabs002/narracion_002_elevenlabs.mp3"
SR = 48000
VT = json.load(open(ROOT + "/src/ep002/voice-timings.json"))
END = VT["duration"]; VEND = VT["voiceEnd"]
N = int(END * SR); T = np.arange(N) / SR
rng = np.random.default_rng(4042)
WORDS = [w for l in VT["lines"] for w in l["words"]]
def norm(s): return re.sub(r"[¿?¡!,.:…]", "", s.lower())
def at(text, n=0): return [w["start"] for w in WORDS if norm(w["text"]) == norm(text)][n]
SHOTS = [float(x) for x in re.findall(r'\["[^"]+", ([\d.]+),', open(ROOT + "/src/ep002/time.ts").read())]
STOP, RESTART, HIT2 = at("golpe", 0), at("girar", 1), at("golpe", 1)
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

# ---------- MUSIC ----------
BPM = 100; beat = 60 / BPM; bar = 4 * beat
def intensity(t):
    pts = [(0, .6), (SHOTS[2], .4), (STOP - 1.2, .55), (STOP, .2), (STOP + 0.5, .75), (SHOTS[12], .85), (SHOTS[15], 1.0), (SHOTS[17], .25),
           (SHOTS[19], .35), (SHOTS[20], .8), (SHOTS[23], .3), (END, .15)]
    xs, ys = zip(*pts); return np.interp(t, xs, ys)
I = intensity(T)
chords = [[52, 55, 59], [48, 52, 55], [55, 59, 62], [50, 54, 57]]  # Em C G D
pad = np.zeros(N)
for ci in range(int(END / bar) + 1):
    ch = chords[ci % 4]; t0 = ci * bar
    if t0 >= SHOTS[23]: ch = [52, 56, 59]  # E major resolve
    n = int(bar * SR * 1.15); t = np.arange(n) / SR; s = np.zeros(n)
    for m in ch + [ch[0] - 12]:
        for det in (-0.1, 0.0, 0.09):
            s += 2 * ((t * mtof(m + det)) % 1) - 1
    e = np.minimum(1, t / 0.5) * np.minimum(1, (bar * 1.15 - t) / 0.5)
    sg = lp(s * e, 1100) * 0.03
    i = int(t0 * SR); pad[i:i + n] += sg[: max(0, min(n, N - i))]
music += np.stack([pad, np.roll(pad, 300)], 1) * (0.6 + 0.6 * I)[:, None]
music += ((np.sin(2 * np.pi * mtof(28) * T) + 0.5 * np.sin(2 * np.pi * mtof(40) * T + np.sin(T * 0.6))) * 0.08)[:, None]

# string ostinato (8ths) — the sense of motion
step = beat / 2
for k in range(int(END / step)):
    t0 = k * step
    if t0 < SHOTS[2] or (STOP - 0.05 < t0 < STOP + 0.45) or (SHOTS[17] <= t0 < SHOTS[20]) or t0 >= SHOTS[23]: continue
    ch = chords[int(t0 / bar) % 4]
    m = (ch + [ch[0] + 12])[[0, 2, 1, 2, 3, 2, 1, 2][k % 8]]
    n = int(0.2 * SR); t = np.arange(n) / SR; f = mtof(m)
    tone = (2 * ((t * f) % 1) - 1 + 0.7 * (2 * ((t * f * 1.004) % 1) - 1)) * env(n, 0.004, 0.09)
    add(music, t0, lp(tone, 2600), 0.05 * intensity(t0) / 0.6, pan=0.45 * np.sin(k * 0.9))

# war drums (toms) during chaos
for k in range(int(END / beat) * 2):
    t0 = k * beat / 2
    chaos = (STOP + 0.45 <= t0 < SHOTS[17]) or (RESTART <= t0 < SHOTS[23])
    calm = SHOTS[2] <= t0 < STOP - 0.05
    if not (chaos or (calm and k % 4 == 0)): continue
    if chaos and k % 2 and not (k % 8 in (3, 7)): continue
    n = int(0.5 * SR); t = np.arange(n) / SR
    f = 95 * np.exp(-t * 14) + 48
    tom = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.2) + lp(rng.standard_normal(n), 900) * env(n, 0.001, 0.03) * 0.5
    add(music, t0, tom, (0.42 if chaos else 0.25) * intensity(t0))
    if chaos and k % 2 == 1:
        h = hp(rng.standard_normal(int(0.06 * SR)), 6000) * env(int(0.06 * SR), 0.001, 0.02)
        add(music, t0, h, 0.1, pan=0.35)

# bell motif in the calm openings and at the pole / ending
def bell(t0, m, g=0.18, pan=0.0):
    n = int(2.0 * SR); t = np.arange(n) / SR
    s = (np.sin(2 * np.pi * mtof(m) * t) + 0.25 * np.sin(2 * np.pi * mtof(m) * 3.01 * t)) * env(n, 0.002, 0.7)
    add(music, t0, s, g, pan)
for i, m in enumerate((76, 79, 83, 81)):
    bell(SHOTS[2] + 0.2 + i * beat, m, 0.12, (i - 1.5) * 0.3)
for i, m in enumerate((83, 79, 76)):
    bell(SHOTS[18] + 0.1 + i * beat * 1.5, m, 0.13, (i - 1) * 0.4)

# ---------- SFX timeline ----------
for c in SHOTS[1:]:
    whoosh(c, 0.3)
hit(0.02, 0.7)
noise_sweep(0.0, 2.1, 300, 1500, 0.22)              # planet spin swoosh
screech(at("cinco", 0) - 0.15, 0.7, 0.3); boom(at("cinco", 0), 0.7)
whoosh(at("cinco", 0) + 0.25, 0.4, 0.8)             # mascot flies off
for i in range(6): tick(SHOTS[2] + 0.9 + i * 0.16, 0.12, 2600 + i * 200)  # speed counter
wind(SHOTS[3], SHOTS[5] - SHOTS[3], 0.05, 400, 0.8)  # gentle city air
riser(STOP - 1.6, 1.6, 0.35)
screech(STOP - 0.2, 1.1, 0.45); hit(STOP, 1.0); rumble(STOP, 3.5, 0.5); glitch(STOP, 0.3, 0.2)
wind(STOP + 0.2, SHOTS[6] - STOP - 0.2, 0.12, 700, 3)
whoosh(SHOTS[6] + 0.2, 0.5, 0.9); wind(SHOTS[6], SHOTS[8] - SHOTS[6], 0.22, 900, 6)
crack(at("sonido"), 0.9); boom(at("sonido"), 0.6); crack(at("sonido") + 0.09, 0.5)
for k in range(10):
    bonk(SHOTS[8] + 0.2 + k * 0.42 + rng.uniform(0, 0.15), 0.25)  # tumbling cars/objects
wind(SHOTS[8], SHOTS[10] - SHOTS[8], 0.2, 700, 4)
whoosh(at("arrastrado") - 0.05, 0.6, 0.6)
noise_sweep(SHOTS[10], SHOTS[11] - SHOTS[10], 200, 900, 0.2)
wind(SHOTS[11], SHOTS[13] - SHOTS[11], 0.34, 1100, 9)
boom(at("cuatro"), 0.5)
powerdown(at("peor") - 0.1, 0.9, 0.25, up=True)
wind(SHOTS[13], SHOTS[15] - SHOTS[13], 0.3, 900, 7)
rumble(SHOTS[13], 3.2, 0.45)
for k in range(5): crack(at("partirían") - 0.3 + k * 0.17, 0.45)
hit(at("partirían"), 0.8)
rumble(at("partirían") + 0.2, 2.0, 0.5)
wave_roar(SHOTS[15], SHOTS[16] - SHOTS[15] + 0.3, 0.5); hit(SHOTS[16] + 0.1, 0.8); wave_roar(SHOTS[16], 1.6, 0.35)
noise_sweep(SHOTS[17], SHOTS[18] - SHOTS[17], 1200, 300, 0.12)
wind(SHOTS[18], SHOTS[19] - SHOTS[18], 0.06, 1500, 0.7)  # icy breeze
chime(at("polos"), 0.25)
for k in range(int((SHOTS[20] - SHOTS[19]) / 0.5)):
    tick(SHOTS[19] + k * 0.5, 0.3, 3000, pan=(-0.3 if k % 2 else 0.3)); 
for k in range(5): heartbeat(SHOTS[19] + 0.1 + k * 0.55, 0.5)
riser(SHOTS[19] + 0.4, at("cinco", 1) - SHOTS[19] - 0.4, 0.3); sting(at("cinco", 1), 0.45); boom(at("cinco", 1), 0.6)
powerdown(at("vuelve") - 0.1, RESTART - at("vuelve") + 0.1, 0.35, up=True)
hit(RESTART, 1.0); glitch(RESTART - 0.05, 0.35, 0.22); noise_sweep(RESTART, 1.2, 1500, 300, 0.3)
rumble(SHOTS[21], 1.5, 0.3)
hit(HIT2, 1.0); screech(HIT2 - 0.1, 0.8, 0.35); whoosh(HIT2 + 0.2, 0.5, 0.7); glitch(HIT2, 0.25, 0.2)
wind(HIT2, SHOTS[23] - HIT2, 0.25, 900, 6)
for k in range(5): bonk(SHOTS[22] + 0.1 + k * 0.33, 0.3)
chime(SHOTS[23] + 0.15, 0.3); boom(SHOTS[23], 0.4)
boom(VEND + 0.05, 0.5); chime(VEND + 0.45, 0.3)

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
bed *= 10 ** ((r(voice) - 10 - r(bed.mean(1))) / 20)   # bed 10 dB under the narration
mix = bed + voice[:, None]
g = 0.89 / np.max(np.abs(mix))
mix *= g
print("voz %.1f dB / fondo %.1f dB / ganancia voz %.2f dB" % (r(voice), r(bed.mean(1)), 20 * np.log10(g)))
os.makedirs(os.path.dirname(OUT), exist_ok=True)
sf.write(OUT, mix.astype(np.float32), SR, subtype="PCM_16")
sf.write(os.path.join(os.path.dirname(OUT), "musica_y_efectos_002.wav"), (bed * g).astype(np.float32), SR, subtype="PCM_16")
print("ok", mix.shape, END)

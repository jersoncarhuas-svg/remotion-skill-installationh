"""Episode 004 · '¿Qué pasaría si cayeras en un agujero negro?'
Procedural cinematic score + SFX, mixed under the ElevenLabs narration.
The voice only gets one linear gain (no EQ, compression, pitch or speed changes)."""
import json, re, sys, os, subprocess, tempfile, pathlib
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

ROOT = str(pathlib.Path(__file__).resolve().parent.parent)
OUT = sys.argv[1] if len(sys.argv) > 1 else ROOT + "/public/audio/final004/mix_004.wav"
VOICE = sys.argv[2] if len(sys.argv) > 2 else ROOT + "/public/audio/elevenlabs004/narracion_004_elevenlabs.mp3"
SR = 48000
VT = json.load(open(ROOT + "/src/ep004/voice-timings.json"))
END = VT["duration"]; VEND = VT["voiceEnd"]
N = int(END * SR); T = np.arange(N) / SR
rng = np.random.default_rng(4044)
WORDS = [w for l in VT["lines"] for w in l["words"]]
def norm(s): return re.sub(r"[¿?¡!,.:…]", "", s.lower())
def at(text, n=0): return [w["start"] for w in WORDS if norm(w["text"]) == norm(text)][n]
SHOTS = [float(x) for x in re.findall(r'\["[^"]+", ([\d.]+),', open(ROOT + "/src/ep004/time.ts").read())]
SUB = at("suscríbete")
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

# ---------- MUSIC: dark space score (D minor) ----------
BPM = 84; beat = 60 / BPM; bar = 4 * beat
def intensity(t):
    pts = [(0, .9), (S[2], .8), (S[3], .45), (S[5], .6), (S[8], .75), (S[9], .95), (S[11], .9), (S[12], .35), (S[15], .45), (S[17], .8),
           (S[18], .95), (S[20], .3), (S[22], .5), (S[23], .65), (at("aterradora"), 1.0), (END, .6)]
    xs, ys = zip(*pts); return np.interp(t, xs, ys)
I = intensity(T)
chords = [[38, 41, 45], [34, 38, 41], [36, 39, 43], [33, 37, 40]]  # Dm Bb Cm A
pad = np.zeros(N)
for ci in range(int(END / bar) + 1):
    ch = chords[ci % 4]; t0 = ci * bar
    n = int(bar * SR * 1.15); t = np.arange(n) / SR; s = np.zeros(n)
    for m in ch + [ch[0] - 12, ch[1] + 12]:
        for det in (-0.12, 0.0, 0.1):
            s += 2 * ((t * mtof(m + det)) % 1) - 1
    e = np.minimum(1, t / 0.9) * np.minimum(1, (bar * 1.15 - t) / 0.7)
    sg = lp(s * e, 1500) * 0.03
    i = int(t0 * SR); pad[i:i + n] += sg[: max(0, min(n, N - i))]
music += np.stack([pad, np.roll(pad, 600)], 1) * (0.5 + 0.7 * I)[:, None]
# sub drone with slow "gravitational" wobble
drone = np.sin(2 * np.pi * np.cumsum(mtof(26) * (1 + 0.01 * np.sin(T * 0.8))) / SR) + 0.4 * np.sin(2 * np.pi * mtof(38) * T + 2 * np.sin(T * 0.3))
music += (drone * 0.11 * (0.6 + 0.6 * I))[:, None]
# high shimmer (stars)
sh_ = sum(np.sin(2 * np.pi * mtof(m) * T + k) * (0.5 + 0.5 * np.sin(T * (0.7 + k * 0.3) + k)) for k, m in enumerate((86, 89, 93, 98)))
music += np.stack([sh_, np.roll(sh_, 900)], 1) * 0.006
# pulse ostinato
step = beat / 2
for k in range(int(END / step)):
    t0 = k * step
    if (S[20] <= t0 < S[22]) or (S[12] <= t0 < S[13]): continue
    ch = chords[int(t0 / bar) % 4]
    m = (ch + [ch[0] + 12])[[0, 2, 1, 2, 3, 2, 1, 2][k % 8]]
    n = int(0.2 * SR); tt = np.arange(n) / SR
    tone = (2 * ((tt * mtof(m)) % 1) - 1) * env(n, 0.003, 0.09)
    add(music, t0, lp(tone, 2200), 0.06 * intensity(t0) / 0.6, pan=0.5 * np.sin(k * 0.9))
# drums in danger sections
for k in range(int(END / beat)):
    t0 = k * beat
    if not ((t0 < S[3]) or (S[8] <= t0 < S[12]) or (S[17] <= t0 < S[19]) or (at("aterradora") - 1 <= t0 < END - 0.5)): continue
    n = int(0.5 * SR); tt = np.arange(n) / SR
    f = 75 * np.exp(-tt * 12) + 40
    add(music, t0, np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.25), 0.45 * intensity(t0))

# ---------- space SFX ----------
def warp(t0, dur, g, f0=220, f1=40, pan=0.0):  # gravitational pull: falling, wobbling tone + noise
    n = int(dur * SR); tt = np.arange(n) / SR
    f = f0 * (f1 / f0) ** (tt / dur) * (1 + 0.04 * np.sin(tt * 18 * (1 - tt / dur)))
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = (np.sin(ph) + 0.5 * np.sin(2.01 * ph) + 0.3 * np.sign(np.sin(0.5 * ph))) * 0.6
    s = lp(s, 1800) + bp(rng.standard_normal(n), 200, 1200) * 0.5
    add(sfx, t0, s * np.sin(np.pi * tt / dur) ** 0.7, g, pan)
def ticks(t0, t1, gap0, gap1, g=0.22, f=2600, pan=0.0):  # clock ticks whose spacing goes gap0 -> gap1
    t = t0; k = 0
    while t < t1:
        tick(t, g, f if k % 2 else f * 0.8, pan); k += 1
        t += gap0 + (gap1 - gap0) * ((t - t0) / max(1e-3, t1 - t0)) ** 1.5
def creak(t0, dur, g):  # stretching: rising-then-falling bowed tone
    n = int(dur * SR); tt = np.arange(n) / SR
    f = 140 + 520 * (tt / dur) ** 1.4 + 20 * np.sin(tt * 30)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = (np.sign(np.sin(ph)) * 0.4 + np.sin(ph * 1.5)) * np.minimum(1, tt / 0.2) * np.minimum(1, (dur - tt) / 0.1)
    add(sfx, t0, lp(s, 3500), g)
def pop(t0, g=0.5):
    n = int(0.15 * SR); tt = np.arange(n) / SR
    add(sfx, t0, np.sin(2 * np.pi * np.cumsum(900 * np.exp(-tt * 20) + 300) / SR) * env(n, 0.001, 0.05), g)
def suck(t0, dur, g):  # reverse whoosh into the horizon
    noise_sweep(t0, dur, 200, 5000, g, shape=lambda x: x ** 2.5)

hit(0.0, 1.0); sting(0.0, 0.55); warp(0.0, 4.6, 0.5)
ticks(0.05, 4.5, 0.25, 1.4, 0.2)
for c in S[1:]: whoosh(c, 0.2)
creak(at("espagueti") - 0.6, 1.2, 0.3); boom(at("espagueti"), 0.5)
noise_sweep(S[3], 2.0, 3000, 200, 0.35)   # pull-back
ticks(S[4], at("detiene") + 0.2, 0.3, 1.5, 0.28, 2400, -0.2)
powerdown(at("detiene"), 0.9, 0.45)
for k in range(4): heartbeat(S[4] + 0.3 + k * (0.7 + k * 0.25), 0.4)
rumble(at("gravedad") - 0.2, 3.0, 0.45); warp(S[5], 1.7, 0.35, 160, 50)
boom(at("pies"), 0.55); hit(at("fuerza"), 0.5); zap(at("cabeza"), 0.15, 2600)
creak(at("estirarse") - 0.9, 2.4, 0.32)
crack(at("desgarrarse"), 0.7); glitch(at("desgarrarse"), 0.35, 0.3); boom(at("desgarrarse") + 0.05, 0.6)
warp(S[10], 1.8, 0.4, 300, 60)
hit(at("espaguetificación"), 0.8); sting(at("espaguetificación"), 0.45)
ticks(S[12] + 0.2, S[16], 0.5, 0.5, 0.16, 3000, 0.5)                          # your clock: steady
ticks(S[12] + 0.25, at("desvaneciera") + 0.3, 0.5, 2.2, 0.16, 1800, -0.5)     # seen from far: slowing
powerdown(at("desvaneciera"), 1.2, 0.35)
chime(at("normalmente"), 0.2)
riser(at("horizonte") - 0.6, S[18] - at("horizonte") + 0.5, 0.35); suck(S[17] + 0.4, S[18] - S[17] - 0.3, 0.35)
boom(S[18] - 0.02, 0.9); rumble(S[18], 1.4, 0.5); sting(at("vuelta"), 0.4)
for k in range(6): zap(at("luz") + k * 0.18, 0.12, 3000 - k * 300, pan=-0.6 + k * 0.2)
glitch(at("escapar"), 0.25, 0.25); powerdown(at("escapar") + 0.2, 0.6, 0.3)
warp(S[20], 1.9, 0.35, 120, 30)
for k in range(5): heartbeat(S[20] + 0.2 + k * 0.85, 0.35)
chime(at("ciencia"), 0.18); sting(at("definitiva"), 0.2)
pop(at("comparte") + 0.2, 0.5); chime(at("comparte") + 0.25, 0.3); whoosh(at("comparte") + 1.3, 0.35)
riser(SUB - 1.3, 1.25, 0.22)
pop(SUB + 0.3, 0.8); chime(SUB + 0.35, 0.45)
for k in range(6): tick(SUB + 0.45 + k * 0.09, 0.25, 4200)  # bell ring
hit(at("aterradora"), 0.9); sting(at("aterradora"), 0.5); warp(at("aterradora"), END - at("aterradora"), 0.5, 260, 35)
rumble(at("aterradora"), END - at("aterradora"), 0.5)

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
sf.write(os.path.join(os.path.dirname(OUT), "musica_y_efectos_004.wav"), (bed * g).astype(np.float32), SR, subtype="PCM_16")
print("ok", mix.shape, END)

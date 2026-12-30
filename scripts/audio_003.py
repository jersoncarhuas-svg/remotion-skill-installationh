"""Episode 003 · '¿Qué pasaría si te tragara una ballena?'
Procedural cinematic score + SFX, mixed under the ElevenLabs narration.
The voice only gets one linear gain (no EQ, compression, pitch or speed changes)."""
import json, re, sys, os, subprocess, tempfile, pathlib
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

ROOT = str(pathlib.Path(__file__).resolve().parent.parent)
OUT = sys.argv[1] if len(sys.argv) > 1 else ROOT + "/public/audio/final003/mix_003.wav"
VOICE = sys.argv[2] if len(sys.argv) > 2 else ROOT + "/public/audio/elevenlabs003/narracion_003_elevenlabs.mp3"
SR = 48000
VT = json.load(open(ROOT + "/src/ep003/voice-timings.json"))
END = VT["duration"]; VEND = VT["voiceEnd"]
N = int(END * SR); T = np.arange(N) / SR
rng = np.random.default_rng(4042)
WORDS = [w for l in VT["lines"] for w in l["words"]]
def norm(s): return re.sub(r"[¿?¡!,.:…]", "", s.lower())
def at(text, n=0): return [w["start"] for w in WORDS if norm(w["text"]) == norm(text)][n]
SHOTS = [float(x) for x in re.findall(r'\["[^"]+", ([\d.]+),', open(ROOT + "/src/ep003/time.ts").read())]
SUB = 63.36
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

# ---------- MUSIC ----------
BPM = 92; beat = 60 / BPM; bar = 4 * beat
def intensity(t):
    pts = [(0, .7), (S[2], .45), (S[4], .6), (S[7], .35), (S[8], .45), (S[12], .5), (S[14], .3), (S[15], .7), (S[19], .8), (S[21], .9), (S[22], .4), (S[25], .35), (S[27], .55), (END, .2)]
    xs, ys = zip(*pts); return np.interp(t, xs, ys)
I = intensity(T)
chords = [[45, 48, 52], [41, 45, 48], [43, 46, 50], [40, 44, 47]]  # Am F Gm E
pad = np.zeros(N)
for ci in range(int(END / bar) + 1):
    ch = chords[ci % 4]; t0 = ci * bar
    if t0 >= S[27]: ch = [[45, 48, 52], [41, 45, 48], [43, 47, 50], [48, 52, 55]][ci % 4]  # brighter outro
    n = int(bar * SR * 1.15); t = np.arange(n) / SR; s = np.zeros(n)
    for m in ch + [ch[0] - 12]:
        for det in (-0.1, 0.0, 0.09):
            s += 2 * ((t * mtof(m + det)) % 1) - 1
    e = np.minimum(1, t / 0.7) * np.minimum(1, (bar * 1.15 - t) / 0.6)
    sg = lp(s * e, 700) * 0.035   # muffled: underwater
    i = int(t0 * SR); pad[i:i + n] += sg[: max(0, min(n, N - i))]
music += np.stack([pad, np.roll(pad, 400)], 1) * (0.6 + 0.6 * I)[:, None]
music += ((np.sin(2 * np.pi * mtof(33) * T) + 0.5 * np.sin(2 * np.pi * mtof(45) * T + np.sin(T * 0.5))) * 0.09)[:, None]

# pulse ostinato (tension), muted in calm moments
step = beat / 2
for k in range(int(END / step)):
    t0 = k * step
    if (S[7] <= t0 < S[8]) or (S[25] <= t0 < S[27]) or t0 < S[2]: continue
    ch = chords[int(t0 / bar) % 4]
    m = (ch + [ch[0] + 12])[[0, 2, 1, 2, 3, 2, 1, 2][k % 8]] - 12
    n = int(0.22 * SR); tt = np.arange(n) / SR; f = mtof(m)
    tone = (2 * ((tt * f) % 1) - 1) * env(n, 0.004, 0.1)
    add(music, t0, lp(tone, 1400), 0.07 * intensity(t0) / 0.6, pan=0.4 * np.sin(k * 0.9))
# low drums in danger sections
for k in range(int(END / beat)):
    t0 = k * beat
    if not ((S[0] <= t0 < S[2]) or (S[14] <= t0 < S[22]) or (S[27] + 2 <= t0 < VEND)): continue
    n = int(0.5 * SR); tt = np.arange(n) / SR
    f = 80 * np.exp(-tt * 12) + 42
    add(music, t0, np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.22), 0.4 * intensity(t0))

# whale song: slow gliding tones
def whale_song(t0, dur, f0, f1, g, pan=0.0):
    n = int(dur * SR); tt = np.arange(n) / SR
    f = f0 + (f1 - f0) * (0.5 - 0.5 * np.cos(np.pi * tt / dur)) + 8 * np.sin(tt * 5)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = (np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.15 * np.sin(3.01 * ph)) * np.sin(np.pi * tt / dur) ** 1.5
    add(sfx, t0, lp(s, 2500), g, pan)
def bubble(t0, g=0.12, pan=0.0):
    n = int(0.08 * SR); tt = np.arange(n) / SR
    f = rng.uniform(500, 1400) * (1 + 6 * tt)
    add(sfx, t0, np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.025), g, pan)
def bubbles(t0, dur, rate, g=0.12):
    for _ in range(int(dur * rate)): bubble(t0 + rng.uniform(0, dur), g * rng.uniform(0.4, 1), rng.uniform(-0.8, 0.8))
def underwater_bed(t0, dur, g):
    n = int(dur * SR); tt = np.arange(n) / SR
    s = lp(rng.standard_normal(n), 220, 4) * 5 * (0.7 + 0.3 * np.sin(tt * 0.7))
    add(sfx, t0, s * np.minimum(1, tt / 0.3) * np.minimum(1, (dur - tt) / 0.3), g)
def gulp(t0, g=0.6):
    n = int(0.6 * SR); tt = np.arange(n) / SR
    f = 160 * np.exp(-tt * 5) + 40
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.01, 0.2) + lp(rng.standard_normal(n), 500) * env(n, 0.005, 0.12) * 0.7
    add(sfx, t0, s, g)
def scratch(t0, g=0.4):
    n = int(0.35 * SR); tt = np.arange(n) / SR
    f = 900 * np.sin(tt * 40) + 1200
    s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * env(n, 0.002, 0.15) + bp(rng.standard_normal(n), 1500, 5000) * env(n, 0.001, 0.1)
    add(sfx, t0, s * 0.5, g)
def match_strike(t0, g=0.5, fire=True):
    n = int(0.25 * SR); s = bp(rng.standard_normal(n), 2500, 8000) * env(n, 0.002, 0.08)
    add(sfx, t0, s, g)
    if fire: noise_sweep(t0 + 0.08, 1.4, 400, 1200, g * 0.6, shape=lambda x: np.minimum(1, x * 6) * (1 - x))
def pop(t0, g=0.5):
    n = int(0.15 * SR); tt = np.arange(n) / SR
    add(sfx, t0, np.sin(2 * np.pi * np.cumsum(900 * np.exp(-tt * 20) + 300) / SR) * env(n, 0.001, 0.05), g)

# ---------- SFX timeline ----------
underwater_bed(0, END, 0.22)
for c in S[1:]: whoosh(c, 0.22)
hit(0.02, 0.6); riser(0.05, at("boca") - 0.05, 0.3)
whale_song(0.0, 2.8, 120, 70, 0.35, -0.3)
gulp(at("boca") + 0.15, 0.9); boom(at("boca") + 0.2, 0.6); bubbles(S[1] + 0.8, 1.5, 30, 0.14)
for k in range(5): heartbeat(S[2] + 0.2 + k * 0.7, 0.45)
bubbles(S[3], 2, 12, 0.1)
bubbles(S[4], 1.8, 18, 0.12)
for k in range(4): bonk(S[4] + 1.35 + k * 0.12, 0.12)
whale_song(S[5], 2.5, 90, 60, 0.3, 0.3)
rumble(at("lengua") - 0.2, 2.2, 0.5)
chime(at("salvarte") - 0.1, 0.25)
whale_song(S[8], 2.4, 180, 260, 0.35, -0.2)
zap(at("garganta") + 0.05, 0.25, 2200); powerdown(at("puño") - 0.2, 0.5, 0.25)
bonk(S[10] + 0.6, 0.35); bonk(S[10] + 1.3, 0.35)
whoosh(at("escupiera") + 0.1, 0.6, 0.7); bubbles(at("escupiera") + 0.1, 1.2, 40, 0.16); boom(at("escupiera") + 0.1, 0.4)
whale_song(S[12], 2.6, 140, 90, 0.3, 0.2); gulp(S[12] + 1.9, 0.5)
bubbles(S[13], 2.5, 20, 0.12); chime(at("soltó"), 0.2)
sting(at("cachalote") - 0.1, 0.5); boom(at("cachalote") - 0.05, 0.8)
for k in range(8): tick(S[15] + k * 0.25, 0.25, 900, pan=0.5 * np.sin(k))  # sperm-whale clicks
for k in range(10): tick(S[16] + k * 0.22, 0.2, 1100, pan=-0.4)
whoosh(S[17] + 0.2, 0.5, 1.8); gulp(S[17] + 1.8, 0.6)
gulp(at("completos"), 0.8); boom(at("completos"), 0.4)
underwater_bed(S[19], S[22] - S[19], 0.25)
for k in range(int((S[22] - S[19]) / 0.62)): heartbeat(S[19] + k * (0.62 - k * 0.006), 0.55)
bubbles(S[20], 1.6, 14, 0.12)
sting(at("casi") - 0.05, 0.4)
match_strike(S[22] + 0.45, 0.6, True); chime(S[22] + 0.6, 0.2)
scratch(at("salvaría") - 0.1, 0.55)
match_strike(at("oxígeno", 1) + 0.15, 0.5, False); pop(at("encendería") + 0.6, 0.3)
whale_song(S[25] + 0.3, 2.0, 70, 50, 0.4, -0.4)
for k, tt in enumerate((at("volverías") + 0.0, at("volverías") + 0.15)): pop(tt, 0.35)
riser(SUB - 1.6, 1.5, 0.25)
pop(SUB, 0.8); chime(SUB + 0.05, 0.45); bubbles(SUB, 1.0, 40, 0.15)
for k in range(6): tick(SUB + 0.15 + k * 0.09, 0.25, 4200)  # bell ring
boom(VEND + 0.1, 0.35)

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
sf.write(os.path.join(os.path.dirname(OUT), "musica_y_efectos_003.wav"), (bed * g).astype(np.float32), SR, subtype="PCM_16")
print("ok", mix.shape, END)

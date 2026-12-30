"""Procedural score + SFX + voice mix for 'sin dormir'. Output: public/audio/mix.wav"""
import json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

import sys
import pathlib
ROOT = str(pathlib.Path(__file__).resolve().parent.parent)  # project root
OUT = sys.argv[1] if len(sys.argv) > 1 else ROOT + "/public/audio/mix.wav"
SR = 48000
tl = json.load(open(ROOT + "/src/timeline.json"))
END = tl["end"]
SC = tl["scenes"]
N = int(END * SR)
rng = np.random.default_rng(404)
T = np.arange(N) / SR

def cut(i, k): return SC[i]["cuts"][k]

# old->new time map (identity if the project was never re-timed)
try:
    _tm = json.load(open(ROOT + "/src/timemap.json")); M = lambda t: float(np.interp(t, _tm["old"], _tm["new"]))
except FileNotFoundError:
    M = lambda t: t
VOICE = sys.argv[2] if len(sys.argv) > 2 else ROOT + "/public/audio/elevenlabs/narracion_elevenlabs.mp3"
RAW_VOICE = "elevenlabs" in VOICE  # external voice: gain only, no EQ/compression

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

# ---------------- MUSIC ----------------
BPM = 120; beat = 60 / BPM
# intensity curve per time
def intensity(t):
    pts = [(0, .55), (M(3.09), .45), (M(12.66), .65), (M(22.03), .9), (M(31.77), .75), (M(37.72), .15), (M(40.11), .5), (M(44.6), .35), (M(48.3), .6), (END, .2)]
    xs, ys = zip(*pts); return np.interp(t, xs, ys)

chords = [[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]]  # Dm Bb Gm A
bar = 4 * beat
# pad: detuned saw stack, lowpassed
pad = np.zeros(N)
for ci in range(int(END / bar) + 1):
    ch = chords[ci % 4]; t0 = ci * bar
    n = int(bar * SR * 1.15); t = np.arange(n) / SR
    s = np.zeros(n)
    for m in ch + [ch[0] - 12]:
        for det in (-0.12, 0.0, 0.11):
            f = mtof(m + det)
            s += 2 * ((t * f) % 1) - 1
    e = np.minimum(1, t / 0.6) * np.minimum(1, (bar * 1.15 - t) / 0.5)
    seg = lp(s * e, 900) * 0.035
    i = int(t0 * SR); pad[i:i + n] += seg[: max(0, min(n, N - i))]
music += np.stack([pad, np.roll(pad, 300)], 1)

# drone
drone = (np.sin(2 * np.pi * mtof(26) * T) + 0.5 * np.sin(2 * np.pi * mtof(38) * T + np.sin(T * 0.7))) * 0.09
music += drone[:, None]

# arpeggio 16ths from S2 onward
step = beat / 4
for k in range(int(END / step)):
    t0 = k * step
    if t0 < M(3.09) or (M(37.72) < t0 < M(40.11)) or t0 > M(48.3): continue
    if M(40.11) <= t0 < M(48.3) and k % 2: continue  # half speed in finale
    ch = chords[int(t0 / bar) % 4]
    pattern = [0, 1, 2, 1, 2, 3, 2, 1]
    idx = pattern[k % 8]
    m = (ch + [ch[0] + 12])[idx] + 12
    n = int(0.22 * SR); t = np.arange(n) / SR
    f = mtof(m)
    tone = (np.sin(2 * np.pi * f * t) + 0.3 * np.sign(np.sin(2 * np.pi * f * t))) * env(n, 0.003, 0.07)
    if M(22.03) <= t0 < M(31.77):  # detuned / unstable in hallucinations
        tone = np.sin(2 * np.pi * f * (1 + 0.02 * np.sin(t * 30)) * t) * env(n, 0.003, 0.09)
    add(music, t0, lp(tone, 4000), 0.07 * intensity(t0) / 0.6, pan=0.5 * np.sin(k * 0.7))

# pulse kick on beats (S2..S5)
for k in range(int(END / beat)):
    t0 = k * beat
    if not (M(3.09) <= t0 < M(37.72)): continue
    n = int(0.35 * SR); t = np.arange(n) / SR
    f = 110 * np.exp(-t * 18) + 42
    kick = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.13)
    g = 0.35 if t0 >= M(12.66) else (0.22 if k % 2 == 0 else 0)
    add(music, t0, kick, g * intensity(t0))
    if t0 >= M(22.03) and k % 2 == 1:  # hats
        h = hp(rng.standard_normal(int(0.05 * SR)), 7000) * env(int(0.05 * SR), 0.001, 0.015)
        add(music, t0, h, 0.12, pan=0.3)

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
riser(cut(4, 3) + 0.2, SC[4]["to"] - cut(4, 3) - 0.2, 0.3)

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

# transitions
for i, s in enumerate(SC):
    for k, c in enumerate(s["cuts"]):
        if c <= 0: continue
        whoosh(c, 0.45 if k == 0 else 0.25)
        if k == 0: boom(c, 0.55)
boom(0.02, 0.6)

# S1: frantic clock + heartbeat
t = 0.05
while t < SC[0]["to"]:
    tick(t, 0.3, pan=-0.2); t += max(0.07, 0.22 - t * 0.05)
for hb in (0.3, 1.0, 1.65, 2.3): heartbeat(M(hb), 0.5)
# S2 shot A: clock speeding hours + typing
t = cut(1, 0)
while t < cut(1, 1):
    tick(t, 0.16, f=2500, pan=0.3); t += 0.09
for k in range(int((cut(1, 1) - cut(1, 0)) / 0.07)):
    tick(cut(1, 0) + k * 0.07 + rng.uniform(0, .03), 0.08, f=1400, pan=-0.2)
# S2 shot B: neurons + misfires
for k in range(40):
    tt = rng.uniform(cut(1, 1) + 0.1, cut(1, 2))
    zap(tt, 0.16, pan=rng.uniform(-.7, .7), bad=(tt > cut(1, 1) + 0.9 and k % 3 == 0))
# S2 shot C: bonk + dizzy
bonk(cut(1, 2) + 0.85, 0.7)
for k in range(6): zap(cut(1, 2) + 1.1 + k * 0.12, 0.1, f0=5000 - k * 300, pan=np.sin(k))
# S2 shot D: tinnitus tone
n = int((SC[1]["to"] - cut(1, 3)) * SR); tt = np.arange(n) / SR
add(sfx, cut(1, 3), np.sin(2 * np.pi * 6200 * tt) * np.minimum(1, tt / 1.0) * 0.06)

# S3: pouring, microsleeps, startle
n = int((cut(2, 2) - cut(2, 0)) * SR)
add(sfx, cut(2, 0), lp(rng.standard_normal(n), 1800) * 0.1, 1.0, pan=0.2)
ms = [[cut(2, 1) + 0.25, cut(2, 1) + 0.75], [cut(2, 1) + 1.35, cut(2, 1) + 1.7], [cut(2, 3) + 1.0, cut(2, 3) + 1.6]]
for a, b in ms:
    powerdown(a - 0.15, 0.35, 0.45)
    powerdown(b, 0.2, 0.3, up=True)
for k in range(8): zap(cut(2, 2) + 0.2 + k * 0.25, 0.12, f0=2600 - k * 250)
sting(ms[2][1], 0.5)
# S4: creepy whispers (formant-filtered noise), glitches, stingers
n = int((SC[3]["to"] - SC[3]["from"]) * SR); tt = np.arange(n) / SR
w = rng.standard_normal(n)
wh = (bp(w, 900, 1300) + bp(w, 2300, 2700)) * (0.5 + 0.5 * np.sin(tt * 7.3) * np.sin(tt * 2.1)) ** 2
add(sfx, SC[3]["from"], wh * 0.25, 1.0, pan=-0.6)
add(sfx, SC[3]["from"], np.roll(wh, 9000) * 0.2, 1.0, pan=0.6)
for c in SC[3]["cuts"]: glitch(c)
glitch(cut(3, 1) + 0.65, 0.2)
sting(cut(3, 1) + 0.7, 0.6)
for k in range(4): zap(cut(3, 2) + 0.5 + k * 0.35, 0.25, bad=True, pan=(k - 1.5) * 0.4)  # memories cracking
# S5: body ambience + heartbeats + ECG beeps
n = int((SC[4]["to"] - SC[4]["from"]) * SR); tt = np.arange(n) / SR
amb = lp(rng.standard_normal(n), 300) * 0.25 * (0.6 + 0.4 * np.sin(tt * 1.3))
add(sfx, SC[4]["from"], amb, 1.0)
t = SC[4]["from"]
while t < cut(4, 3):
    heartbeat(t, 0.75 if cut(4, 1) <= t < cut(4, 2) else 0.45)
    t += 60 / (118 if cut(4, 1) <= t < cut(4, 2) else 100) * (1 + 0.15 * np.sin(t * 2.3))
t = cut(4, 1) + 0.3
while t < cut(4, 2):
    n2 = int(0.08 * SR); add(sfx, t, np.sin(2 * np.pi * 1000 * np.arange(n2) / SR) * env(n2, 0.002, 0.05), 0.12); t += 0.53
for k in range(30): zap(rng.uniform(cut(4, 0), cut(4, 1)), 0.1, pan=rng.uniform(-.5, .5))
# S6: heavy heartbeat slowing, then calm
for k, hb in enumerate(np.arange(cut(5, 0), cut(5, 2), 0.9 + 0.0)):
    heartbeat(hb + k * k * 0.02, 0.45)
powerdown(cut(5, 1) + 1.6, 0.6, 0.35)
boom(M(48.35), 0.7)
chime(M(48.45), 0.35)

# ---------------- VOICE + MIX ----------------
import subprocess, tempfile, os
if VOICE.endswith(".wav"):
    v, vsr = sf.read(VOICE)
else:  # decode mp3 losslessly to PCM (no processing)
    tmp = tempfile.mktemp(suffix=".wav")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", VOICE, tmp], check=True)
    v, vsr = sf.read(tmp); os.remove(tmp)
if v.ndim > 1: v = v.mean(1)
if vsr != SR: v = resample_poly(v, SR, vsr)  # sample-rate conversion only (pitch/speed untouched)
voice = np.zeros(N); voice[: min(N, len(v))] = v[:N]
if not RAW_VOICE:
    # legacy TTS voice: light EQ + gentle compression
    voice = hp(voice, 90) + 0.25 * bp(voice, 2500, 5000)
    venv = lp(np.abs(voice), 6)
    voice = voice / (1 + 1.5 * venv)
    voice = voice / np.max(np.abs(voice)) * 0.9

# duck music & sfx under voice, and mute music in microsleeps
vd = lp((np.abs(voice) > 0.02).astype(float), 3)
duck = 1 - 0.8 * np.clip(vd * 1.4, 0, 1)
for a, b in ms:
    mm = (T > a) & (T < b)
    duck[mm] *= 0.15
music *= duck[:, None]
sfx *= (1 - 0.6 * np.clip(vd * 1.4, 0, 1))[:, None]

fade = np.clip((END - T) / 1.2, 0, 1)
bed = (music * 0.85 + sfx * 0.9) * fade[:, None]
bed = np.tanh(bed * 1.1) / np.tanh(1.1)  # soft-limit only the music/SFX bed, never the voice
sp = vd > 0.5
r = lambda x: 20 * np.log10(np.sqrt((x[sp] ** 2).mean()))
# bed level: 10 dB under the narration while it speaks
bed *= 10 ** ((r(voice) - 10 - r(bed.mean(1))) / 20)
mix = bed + voice[:, None]
mix *= 0.89 / np.max(np.abs(mix))  # single linear gain for the whole mix
print("voz %.1f dB / fondo %.1f dB" % (r(voice), r(bed.mean(1))))
sf.write(OUT, mix.astype(np.float32), SR, subtype="PCM_16")
# stem with only music + sound effects (no voice), same gain as in the mix
sf.write(os.path.join(os.path.dirname(OUT), "musica_y_efectos.wav"), (bed * 0.89 / np.max(np.abs(bed + voice[:, None]))).astype(np.float32), SR, subtype="PCM_16")
print("ok", mix.shape, END)

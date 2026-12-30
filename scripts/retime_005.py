"""Video 005: line bounds measured on the ElevenLabs narration (silencedetect -35 dB + Whisper check),
word timings syllable-weighted inside each line, skipping real pauses. The voice is never modified."""
import json, re, subprocess, pathlib
ROOT = str(pathlib.Path(__file__).resolve().parent.parent)
AUDIO = ROOT + "/public/audio/ep005/narracion_005.mp3"
LINES = json.load(open(ROOT + "/scripts/lines_005.json"))
NEW = [(0.04, 4.897), (5.088, 7.441), (7.771, 8.396), (8.671, 13.283), (13.585, 14.322), (14.593, 18.270), (18.481, 23.021),
       (23.314, 24.111), (24.328, 30.223), (30.456, 34.213), (34.457, 36.606), (36.905, 37.887), (38.107, 40.453), (40.624, 44.974),
       (45.154, 46.481), (46.650, 47.743), (47.902, 50.080), (50.243, 51.729), (51.900, 53.984), (54.283, 55.315), (55.715, 59.547),
       (59.821, 62.349)]
END = 63.5
out = subprocess.run(["ffmpeg", "-hide_banner", "-i", AUDIO, "-af", "silencedetect=noise=-35dB:d=0.07", "-f", "null", "-"],
                     capture_output=True, text=True).stderr
pauses = list(zip([float(x) for x in re.findall(r"silence_start: ([\d.]+)", out)],
                  [float(x) for x in re.findall(r"silence_end: ([\d.]+)", out)]))

def tokens(line):
    toks = re.findall(r"[*!]?\{[^}]*\}\S*|\S+", line)
    res = []
    for tk in toks:
        color = "white"
        if tk.startswith("*"): color, tk = "yellow", tk.strip("*")
        elif tk.startswith("!"): color, tk = "red", tk[1:]
        tk = tk.replace("*", "")
        spoken = tk
        m = re.match(r"\{([^|]*)\|([^}]*)\}(.*)", tk)
        if m: tk, spoken = m.group(1) + m.group(3), m.group(2) + m.group(3)
        res.append((tk, spoken, color))
    return res

def syl(w):
    s = re.sub(r"[¿?,.:!…]", "", w)
    return len(re.findall(r"[aeiouáéíóúü]+", s.lower())) + 0.3 + (0.6 if re.search(r"[,.:?…]$", w) else 0)

lines = []
for i, (L, (a, b)) in enumerate(zip(LINES, NEW)):
    segs = [[a, b]]
    for ps, pe in pauses:
        if ps > a + 0.05 and pe < b - 0.05:
            last = segs[-1]; segs[-1] = [last[0], ps]; segs.append([pe, last[1]])
    speech = sum(e - s for s, e in segs)
    def at(k):
        for s, e in segs:
            if k <= e - s: return s + k
            k -= e - s
        return segs[-1][1]
    tk = tokens(L); ws = [syl(sp) for _, sp, _ in tk]; tot = sum(ws); acc = 0; words = []
    for (txt, sp, col), wt in zip(tk, ws):
        st = at(speech * acc / tot); acc += wt; en = at(speech * acc / tot)
        words.append({"text": txt, "start": round(st, 3), "end": round(en, 3), "color": col})
    lines.append({"i": i, "start": a, "end": b, "words": words})
json.dump({"duration": END, "voiceEnd": NEW[-1][1], "lines": lines}, open(ROOT + "/src/ep005/voice-timings.json", "w"), ensure_ascii=False, indent=1)
for l in lines: print(l["start"], " ".join(f"{w['text']}@{w['start']:.2f}" for w in l["words"]))

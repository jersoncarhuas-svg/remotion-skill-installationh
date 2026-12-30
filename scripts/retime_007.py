"""Video 007: line bounds measured on the ElevenLabs narration (silencedetect -35 dB + Whisper check),
word timings syllable-weighted inside each line, skipping real pauses. The voice is never modified."""
import json, re, subprocess, pathlib
ROOT = str(pathlib.Path(__file__).resolve().parent.parent)
AUDIO = ROOT + "/public/audio/ep007/narracion_007.mp3"
LINES = json.load(open(ROOT + "/scripts/lines_007.json"))
NEW = [(0.03, 5.735), (5.972, 9.179), (9.372, 13.01), (13.233, 17.328), (17.557, 20.079), (20.203, 23.261), (23.46, 25.182),
       (25.414, 26.934), (27.071, 32.074), (32.405, 34.777), (35.071, 38.614), (38.78, 41.363), (41.558, 43.723), (43.888, 47.054),
       (47.251, 48.173), (48.306, 50.044), (50.263, 53.99), (54.27, 56.539), (56.717, 61.618)]
END = 62.4
out = subprocess.run(["ffmpeg", "-hide_banner", "-i", AUDIO, "-af", "silencedetect=noise=-35dB:d=0.07", "-f", "null", "-"],
                     capture_output=True, text=True).stderr
pauses = list(zip([float(x) for x in re.findall(r"silence_start: ([\d.]+)", out)],
                  [float(x) for x in re.findall(r"silence_end: ([\d.]+)", out)]))

def tokens(line):
    toks = re.findall(r"[*!~]?\{[^}]*\}\S*|\S+", line)
    res = []
    for tk in toks:
        color = "white"
        if tk.startswith("*"): color, tk = "yellow", tk.strip("*")
        elif tk.startswith("!"): color, tk = "red", tk[1:]
        elif tk.startswith("~"): color, tk = "cyan", tk[1:]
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
json.dump({"duration": END, "voiceEnd": NEW[-1][1], "lines": lines}, open(ROOT + "/src/ep007/voice-timings.json", "w"), ensure_ascii=False, indent=1)
for l in lines: print(l["start"], " ".join(f"{w['text']}@{w['start']:.2f}" for w in l["words"]))

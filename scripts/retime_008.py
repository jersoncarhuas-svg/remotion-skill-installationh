"""Video 008: line bounds measured on the ElevenLabs narration (silencedetect -35 dB + Whisper check),
word timings syllable-weighted inside each line, skipping real pauses. The voice is never modified."""
import json, re, subprocess, pathlib
ROOT = str(pathlib.Path(__file__).resolve().parent.parent)
AUDIO = ROOT + "/public/audio/ep008/narracion_008.mp3"
LINES = json.load(open(ROOT + "/scripts/lines_008.json"))
NEW = [(0.03, 5.508), (5.729, 10.426), (10.687, 15.498), (15.724, 22.502), (22.753, 25.637), (25.835, 27.302), (27.532, 29.19),
       (29.372, 31.085), (31.296, 34.305), (34.581, 38.538), (38.765, 43.581), (43.771, 48.371), (48.595, 52.706), (52.85, 54.331),
       (54.588, 56.858), (57.101, 59.713), (59.919, 64.862)]
END = 65.6
out = subprocess.run(["ffmpeg", "-hide_banner", "-i", AUDIO, "-af", "silencedetect=noise=-35dB:d=0.07", "-f", "null", "-"],
                     capture_output=True, text=True).stderr
pauses = list(zip([float(x) for x in re.findall(r"silence_start: ([\d.]+)", out)],
                  [float(x) for x in re.findall(r"silence_end: ([\d.]+)", out)]))

def tokens(line):
    toks = re.findall(r"[*!~^]?\{[^}]*\}\S*|\S+", line)
    res = []
    for tk in toks:
        color = "white"
        if tk.startswith("*"): color, tk = "yellow", tk.strip("*")
        elif tk.startswith("!"): color, tk = "red", tk[1:]
        elif tk.startswith("~"): color, tk = "cyan", tk[1:]
        elif tk.startswith("^"): color, tk = "green", tk[1:]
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
json.dump({"duration": END, "voiceEnd": NEW[-1][1], "lines": lines}, open(ROOT + "/src/ep008/voice-timings.json", "w"), ensure_ascii=False, indent=1)
for l in lines: print(l["start"], " ".join(f"{w['text']}@{w['start']:.2f}" for w in l["words"]))

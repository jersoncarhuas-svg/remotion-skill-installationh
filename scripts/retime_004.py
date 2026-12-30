"""Episode 004: line bounds measured on the ElevenLabs narration (silencedetect -35 dB + Whisper check),
word timings syllable-weighted inside each line, skipping real pauses. The voice is never modified."""
import json, re, subprocess, pathlib
ROOT = str(pathlib.Path(__file__).resolve().parent.parent)
AUDIO = ROOT + "/public/audio/elevenlabs004/narracion_004_elevenlabs.mp3"
LINES = json.load(open(ROOT + "/scripts/lines_004.json"))
NEW = [(0.03, 4.48), (4.754, 9.574), (9.945, 15.086), (15.331, 18.38), (18.617, 21.58), (21.853, 29.621), (29.894, 33.29),
       (33.593, 39.19), (39.488, 41.049), (41.377, 44.273), (44.584, 51.443)]
END = 52.5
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
json.dump({"duration": END, "voiceEnd": NEW[-1][1], "lines": lines}, open(ROOT + "/src/ep004/voice-timings.json", "w"), ensure_ascii=False, indent=1)
for l in lines: print(l["start"], " ".join(f"{w['text']}@{w['start']:.2f}" for w in l["words"]))

"""Re-time the project to the ElevenLabs narration.
- Line boundaries were measured from the audio (silence detection + local Whisper check).
- Scene/shot cuts are mapped old→new with a piecewise-linear time map anchored on each line,
  so every scene keeps its content and just follows the new voice.
- Word timings: syllable-weighted inside each line, skipping the real pauses in the audio."""
import json, re, subprocess
import numpy as np
import pathlib
ROOT = str(pathlib.Path(__file__).resolve().parent.parent)  # project root

AUDIO = ROOT + "/public/audio/elevenlabs/narracion_elevenlabs.mp3"
OLD_V = json.load(open(ROOT + "/src/legacy/voice-timings_piper.json"))
OLD_T = json.load(open(ROOT + "/src/legacy/timeline_piper.json"))

# measured [start, end] of each of the 12 script lines in the ElevenLabs file
NEW = [(0.096, 2.632), (3.076, 7.357), (7.529, 12.793), (13.252, 17.334), (17.746, 22.194),
       (22.706, 27.485), (27.968, 32.875), (33.423, 38.731), (39.238, 41.020), (41.535, 45.973),
       (46.503, 48.095), (48.268, 50.502)]
TAIL = OLD_T["end"] - OLD_V["lines"][-1]["end"]  # silence/end-card after the voice (kept identical)

# pauses inside the file (silencedetect -35 dB, >=70 ms)
out = subprocess.run(["ffmpeg", "-hide_banner", "-i", AUDIO, "-af", "silencedetect=noise=-35dB:d=0.07", "-f", "null", "-"],
                     capture_output=True, text=True).stderr
starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", out)]
ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", out)]
pauses = list(zip(starts, ends))

# time map old -> new
ox, nx = [0.0], [0.0]
for L, (a, b) in zip(OLD_V["lines"], NEW):
    ox += [L["start"], L["end"]]; nx += [a, b]
ox.append(OLD_T["end"]); nx.append(NEW[-1][1] + TAIL)
M = lambda t: float(np.interp(t, ox, nx))
json.dump({"old": ox, "new": nx}, open(ROOT + "/src/timemap.json", "w"), indent=1)

NUM = {"24": "veinticuatro", "48": "cuarenta y ocho", "72": "setenta y dos"}
def syl(w):
    s = re.sub(r"[¿?,.:!]", "", w)
    s = NUM.get(s, s)
    return len(re.findall(r"[aeiouáéíóúü]+", s.lower())) + 0.3 + (0.5 if re.search(r"[,.:?]$", w) else 0)

lines = []
for L, (a, b) in zip(OLD_V["lines"], NEW):
    # speech-only intervals of this line
    segs = [[a, b]]
    for ps, pe in pauses:
        if ps > a + 0.05 and pe < b - 0.05:
            last = segs[-1]; segs[-1] = [last[0], ps]; segs.append([pe, last[1]])
    speech = sum(e - s for s, e in segs)
    def at(k):  # k in [0, speech] -> absolute time
        for s, e in segs:
            if k <= e - s: return s + k
            k -= e - s
        return segs[-1][1]
    ws = [syl(w["text"]) for w in L["words"]]; tot = sum(ws); acc = 0; words = []
    for w, wt in zip(L["words"], ws):
        st = at(speech * acc / tot); acc += wt; en = at(speech * acc / tot)
        words.append({**w, "start": round(st, 3), "end": round(en, 3)})
    lines.append({"i": L["i"], "start": a, "end": b, "words": words})

end = round(NEW[-1][1] + TAIL, 2)
json.dump({"duration": end, "voiceEnd": NEW[-1][1], "lines": lines}, open(ROOT + "/src/voice-timings.json", "w"), ensure_ascii=False, indent=1)
scenes = []
for s in OLD_T["scenes"]:
    scenes.append({"id": s["id"], "from": round(M(s["from"]), 3), "to": round(M(s["to"]), 3),
                   "cuts": [round(M(c), 3) for c in s["cuts"]]})
json.dump({"end": end, "voiceEnd": NEW[-1][1], "scenes": scenes}, open(ROOT + "/src/timeline.json", "w"), indent=1)
for s0, s1 in zip(OLD_T["scenes"], scenes):
    print(f"Escena {s1['id']}: {s0['from']:.2f}-{s0['to']:.2f}s  ->  {s1['from']:.2f}-{s1['to']:.2f}s   cortes {s1['cuts']}")
print("fin del video:", end)

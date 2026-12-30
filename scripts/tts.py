import numpy as np, soundfile as sf, json, sys, re
from piper import PiperVoice
from piper.config import SynthesisConfig
import pathlib
ROOT = str(pathlib.Path(__file__).resolve().parent.parent)  # project root
voice=PiperVoice.load(ROOT + "/.tts/vits-piper-es_MX-claude-high/es_MX-claude-high.onnx")
NUM={"24":"veinticuatro","48":"cuarenta y ocho","72":"setenta y dos"}
# (display text with *yellow* !red! markers, pause after in s)
LINES=json.load(open(ROOT + "/scripts/lines.json"))
SPEED=float(sys.argv[1]) if len(sys.argv)>1 else 1.08
sr=None; out=[]; meta=[]; t=0.15
out.append(np.zeros(int(0.15*voice.config.sample_rate),dtype=np.float32))
for i,(disp,pause) in enumerate(LINES):
    plain=re.sub(r"[*!]","",disp)
    spoken=" ".join(NUM.get(w.strip(",.:?¿"),w) for w in plain.split())
    ch=list(voice.synthesize(spoken,SynthesisConfig(length_scale=1/SPEED,noise_scale=0.6,noise_w_scale=0.7))); sr=ch[0].sample_rate; x=np.concatenate([c.audio_float_array for c in ch]).astype(np.float32)
    env=np.abs(x)>0.01; idx=np.where(env)[0]; x=x[max(0,idx[0]-200):idx[-1]+800]
    dur=len(x)/sr
    words=disp.split(); 
    def weight(w):
        s=NUM.get(re.sub(r"[*!,.:?¿]","",w),re.sub(r"[*!,.:?¿]","",w))
        return len(re.findall(r"[aeiouáéíóú]+",s.lower()))+0.3+(0.6 if re.search(r"[,.:?]",w) else 0)
    ws=[weight(w) for w in words]; tot=sum(ws); c=t; wl=[]
    for w,wt in zip(words,ws):
        d=dur*wt/tot
        color="yellow" if "*" in w else ("red" if "!" in w else "white")
        wl.append({"text":re.sub(r"[*!]","",w),"start":round(c,3),"end":round(c+d,3),"color":color}); c+=d
    meta.append({"i":i,"start":round(t,3),"end":round(t+dur,3),"words":wl})
    out.append(x); out.append(np.zeros(int(pause*sr),dtype=np.float32)); t+=dur+pause
y=np.concatenate(out); y=y/np.max(np.abs(y))*0.89
sf.write(ROOT + "/public/audio/piper/voice_piper.wav",y,sr)
json.dump({"duration":round(len(y)/sr,3),"lines":meta},open(ROOT + "/src/voice-timings.json","w"),ensure_ascii=False,indent=1)
print(len(y)/sr); [print(m["i"],m["start"],m["end"]) for m in meta]

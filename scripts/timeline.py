import json
import pathlib
ROOT = str(pathlib.Path(__file__).resolve().parent.parent)  # project root
v=json.load(open(ROOT + "/src/voice-timings.json")); L=v["lines"]
END=round(L[-1]["end"]+2.2,2)
def mid(a,b): return round((L[a]["end"]+L[b]["start"])/2,2)
s1=mid(0,1); s2=mid(2,3); s3=mid(4,5); s4=mid(6,7); s5=mid(8,9)
scenes=[
 {"id":1,"from":0,"to":s1,"cuts":[0,1.45]},
 {"id":2,"from":s1,"to":s2,"cuts":[s1,5.45,7.9,10.25]},
 {"id":3,"from":s2,"to":s3,"cuts":[s2,15.0,17.1,19.55]},
 {"id":4,"from":s3,"to":s4,"cuts":[s3,24.35,26.7,29.15]},
 {"id":5,"from":s4,"to":s5,"cuts":[s4,34.0,35.85,mid(7,8)]},
 {"id":6,"from":s5,"to":END,"cuts":[s5,42.35,mid(9,10),mid(10,11)]},
]
json.dump({"end":END,"scenes":scenes},open(ROOT + "/src/timeline.json","w"),indent=1)
print(json.dumps(scenes))

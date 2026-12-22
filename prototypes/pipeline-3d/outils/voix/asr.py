import sys, subprocess, numpy as np
from faster_whisper import WhisperModel
m=WhisperModel("small",device="cpu",compute_type="int8")
def load(p):
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(raw,np.float32)
for p in sys.argv[1:]:
    segs,_=m.transcribe(load(p),language="fr",beam_size=3)
    print(p.split('/')[-1],"|"," ".join(s.text.strip() for s in segs),flush=True)

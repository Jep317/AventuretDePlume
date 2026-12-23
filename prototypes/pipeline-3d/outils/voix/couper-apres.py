# couper-apres.py <dossier> <clé…> : coupe au premier silence de 0,15 s après le dernier mot entendu (bruit de fin que
# Whisper n'écrit pas et que couper-bouts.py laisse). Corrige « duree ».
import sys,json,subprocess,os,numpy as np
from faster_whisper import WhisperModel
d=sys.argv[1]; I=json.load(open(d+'/index.json')); W=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=4)
def lire(p,r): return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-f','f32le','-ar',str(r),'-ac','1','-'],capture_output=True).stdout,np.float32)
for k in sys.argv[2:]:
    p=f'{d}/{k}.mp3'; a=lire(p,16000); m=[w for s in W.transcribe(a,language='fr',beam_size=5,temperature=0,word_timestamps=True)[0] for w in s.words]
    t=m[-1].end; e=[20*np.log10(np.sqrt((a[i:i+320]**2).mean())+1e-9)>-38 for i in range(0,len(a),320)]
    i=next((i for i in range(max(0,int((t-.1)*50)),len(e)) if not any(e[i:i+8])),None)
    if i is None or len(a)/16000-(i/50+.12)<.15: print(k,'laissé',round(len(a)/16000-t,2),I[k]['texte']); continue
    f=i/50+.12
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',p,'-af',f'atrim=0:{f:.3f},afade=t=out:st={f-.05:.3f}:d=0.05','-ar','24000','-ac','1','-b:a','40k',d+'/_x.mp3'],check=True); os.replace(d+'/_x.mp3',p)
    print(k,f'{len(a)/16000:.2f} -> {f:.2f}',I[k]['texte']); I[k]['duree']=round(f,2)
json.dump(I,open(d+'/index.json','w'),ensure_ascii=False,indent=1)

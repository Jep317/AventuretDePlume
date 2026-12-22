# Référence en DEUX TEMPS (22/12, Roussette B et Boulon B, choisies par Jérémie) : quand une référence passée par WORLD
# sonne « robotique ». Piper simplement joué plus vite (hauteur), puis Chatterbox dit trois phrases très expressives avec :
# c'est ce second son, naturel et vivant, qui devient la référence (<version>_ref2.wav → outils/voix/references/<qui>.flac).
# Écrit aussi deux phrases d'essai par version dans /tmp/v2. Usage : python references-deux-temps.py rB bB   (r : Roussette, b : Boulon)
import sys,subprocess,os,torch,json,numpy as np,torchaudio as ta,difflib,re,unicodedata,time
import pyworld as pw
torch.set_num_threads(2)
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
from faster_whisper import WhisperModel
PR=['Hé hé ! J’ai une idée, et elle est très, très maligne !','Tu m’as vue ? Non ? Ha ! C’est normal, je suis trop rapide !','Oh là là, viens voir ! J’ai trouvé une piste !']
PB=['Ouais ! Mission réussie ! On est les meilleurs !','Oh ! Un bouton rouge ! Je peux appuyer ? Dis, je peux ?','Tous mes moteurs sont prêts ! C’est parti !']
SR=['Psst ! Me voilà ! Je m’appelle Roussette.','Cinq lettres remises ! Ma queue fait des tourbillons ! Allons le dire à Barnabé, à la poste.']
SB=['Bip bip ! Boulon est arrivé !','Cinq lettres remises ! Bip ! Mission réussie ! Allons le dire à Barnabé, à la poste.']
V={ # modele, loc, debit, hauteur, exag2, cfg2
'rA':('siwis',0,.85,1.13,.85,.35,PR,SR),'rB':('upmc',0,.85,1.1,.9,.3,PR,SR),'rC':('mls',72,.85,1.22,.85,.35,PR,SR),
'bA':('tom',0,.88,1.38,.9,.35,PB,SB),'bB':('upmc',1,.85,1.42,.95,.3,PB,SB)}
tts=ChatterboxMultilingualTTS.from_pretrained(device='cpu'); asr=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=2)
def norm(t):
    t=unicodedata.normalize('NFD',t.lower()); return re.sub('[^a-z0-9 ]',' ',''.join(c for c in t if unicodedata.category(c)!='Mn')).split()
def dire(texte,ex,cfg,n,seuil=.85):
    best=None
    for s in range(n):
        torch.manual_seed(77+s*13+len(texte))
        w=tts.generate(texte.replace('’',"'").replace('…','...'),language_id='fr',exaggeration=ex,cfg_weight=cfg)
        a=ta.functional.resample(w,tts.sr,16000).squeeze().numpy()
        sim=difflib.SequenceMatcher(None,norm(texte),norm(' '.join(x.text for x in asr.transcribe(a.astype(np.float32),language='fr')[0]))).ratio()
        f,_=pw.harvest(a.astype(float),16000,f0_floor=80,f0_ceil=600); f=f[f>0]; m=np.median(f); mel=np.std(12*np.log2(f/m))
        note=min(sim,seuil)*10+min(mel,6)/3
        if not best or note>best[0]: best=(note,w,sim,mel,m)
    return best
for v in sys.argv[1:]:
    t=time.time(); mo,loc,deb,h,ex,cfg,P,S=V[v]; parts=[]
    for i,p in enumerate(P):
        f=f'/tmp/v2/{v}_p{i}.wav'; subprocess.run(['/tmp/vpiper/bin/piper','-m',f'/tmp/voices/fr_FR-{mo}-medium.onnx','-s',str(loc),'--length-scale',str(deb),'-f',f],input=p.encode(),check=True,capture_output=True)
        x,sr=ta.load(f); parts.append(ta.functional.resample(x,round(sr*h/300)*300,24000))
    ref=f'/tmp/v2/{v}_ref1.wav'; ta.save(ref,torch.cat(parts,1),24000)
    tts.prepare_conditionals(ref,exaggeration=.95)
    out=[dire(p,.95,.3,1) for p in P]; ref2=f'/tmp/v2/{v}_ref2.wav'
    ta.save(ref2,torch.cat([o[1] for o in out],1)/1.05,tts.sr); print(v,'ref2',[(round(o[2],2),round(o[3],1),round(o[4])) for o in out],round(time.time()-t),flush=True)
    tts.prepare_conditionals(ref2,exaggeration=ex)
    for i,s in enumerate(S):
        o=dire(s,ex,cfg,2); ta.save(f'/tmp/v2/{v}_{i}.wav',o[1],tts.sr); print(v,i,'sim %.2f mel %.1f f0 %.0f'%(o[2],o[3],o[4]),round(time.time()-t),flush=True)

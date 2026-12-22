import subprocess, wave, os, sys
V='/tmp/voices'; P='/tmp/vpiper/bin/piper'; O=sys.argv[1] if len(sys.argv)>1 else 'references'
PH=["Bonjour, je suis contente de te voir.","Ici, sur l'île, il se passe toujours quelque chose.","Viens avec moi, je vais te montrer le chemin."]
M={'siwis':'fr_FR-siwis-medium','upmc':'fr_FR-upmc-medium','mls':'fr_FR-mls-medium','gilles':'fr_FR-gilles-low','tom':'fr_FR-tom-medium'}
C={ # nom: modele, speaker, length, pitch
'plume':('siwis',0,1.0,1.28),'ondine':('upmc',0,1.05,0.95),'margot':('upmc',0,0.8,1.2),'barnabe':('upmc',1,1.1,0.88),
'capitaine':('gilles',0,1.25,0.85),'augustin':('tom',0,1.0,1.08),'firmin':('mls',0,0.9,1.1),'brindille':('mls',24,1.0,1.05),
'lola':('upmc',0,0.95,1.4),'lino':('mls',33,0.95,1.6),'noisette':('mls',24,0.9,1.3),'moka':('mls',10,0.9,1.45),
'rosalie':('upmc',0,1.05,0.8),'mamie-berenice':('siwis',0,1.15,0.78),'perle':('mls',23,1.0,1.0),'mila':('mls',24,0.95,1.45),
'milo':('mls',33,0.95,1.45),'lucie':('siwis',0,1.1,0.95),'lucien':('mls',10,1.15,1.0),'hector':('upmc',1,1.0,1.1),
'anatole':('tom',0,1.25,0.85),'gisele':('siwis',0,0.9,0.88),'lili':('siwis',0,1.1,1.5),'chevrette':('upmc',0,0.9,1.3),'copeau':('mls',0,0.85,1.3)}
only=sys.argv[2:]
for n,(m,s,l,p) in C.items():
    if only and n not in only: continue
    parts=[]
    for i,t in enumerate(PH):
        f=f'{O}/_{n}{i}.wav'
        subprocess.run([P,'-m',f'{V}/{M[m]}.onnx','-s',str(s),'--length-scale',str(l),'-f',f],input=t.encode(),capture_output=True)
        parts.append(f)
    sr=wave.open(parts[0]).getframerate()
    lst=f'{O}/_{n}.txt'; open(lst,'w').write(''.join(f"file '{x}'\n" for x in parts))
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','concat','-safe','0','-i',lst,'-af',f"silenceremove=start_periods=1:start_threshold=-40dB:stop_periods=-1:stop_duration=0.3:stop_threshold=-40dB,asetrate={int(sr*p)},aresample=24000,atempo={round(1/p,3) if 1/p>=0.5 else 0.5}",f'{O}/{n}.wav'])
    for x in parts+[lst]: os.remove(x)

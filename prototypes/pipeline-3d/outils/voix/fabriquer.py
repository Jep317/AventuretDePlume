# Voix enregistrées des personnages (21/12). Usage, depuis prototypes/pipeline-3d :
#   python3 outils/voix/extraire.py /tmp/lignes.json   (répliques des histoires ; puis compléter, voir README « Les voix »)
#   HF_HUB_DISABLE_XET=1 python outils/voix/fabriquer.py lignes.json outils/voix/references apercus/prologue/voix outils/voix/reglages.json
# Fabrique une réplique par fichier (Chatterbox), contrôlée par transcription (Whisper small) ; reprend où il s'est arrêté.
import sys, json, os, re, time, subprocess, unicodedata, difflib, random
import numpy as np, torch, torchaudio as ta
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
from faster_whisper import WhisperModel
torch.set_num_threads(4)
LIGNES, REF, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(OUT, exist_ok=True)
VOIX = json.load(open(sys.argv[4]))   # qui -> {exag, cfg}
def cle(qui, texte):
    h = 0x811c9dc5
    for ch in (qui + '|' + texte).encode('utf-16-le').hex() and [ord(c) for c in qui + '|' + texte]:
        h ^= ch; h = (h * 0x01000193) & 0xffffffff
    return format(h, '08x')
def norm(t):
    t = unicodedata.normalize('NFD', t.lower()); t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    return re.sub(r"[^a-z0-9 ]", ' ', t.replace('’', ' ').replace("'", ' ')).split()
def pourtts(t): return t.replace('’', "'").replace('…', '...').replace('«', '').replace('»', '').strip()
man_p = os.path.join(OUT, 'index.json')
man = json.load(open(man_p)) if os.path.exists(man_p) else {}
tts = ChatterboxMultilingualTTS.from_pretrained(device='cpu')
asr = WhisperModel('small', device='cpu', compute_type='int8')
lignes = json.load(open(LIGNES))
for i, l in enumerate(lignes):
    qui, texte = l['qui'], l['texte']; k = cle(qui, texte)
    # Réglage de la réplique (reglageVoix : caractère + émotion, src/adventure/noyau/emotions.ts), sinon celui du personnage.
    ex = l.get('exag') or VOIX[qui]['exag']; cfg = l.get('cfg') or VOIX[qui]['cfg']
    deja = man.get(k)
    refaire = float(os.environ.get('REFAIRE_SOUS', '0'))  # 2e passe : refait les répliques douteuses, garde la meilleure
    if deja and deja.get('texte') == texte and deja.get('exag') == round(ex, 2) and deja.get('cfg') == cfg and deja.get('sim', 1) >= refaire: continue
    passe = 1 if deja and refaire else 0
    best = None; t0 = time.time()
    for essai in range(int(os.environ.get('ESSAIS', '3'))):
        torch.manual_seed(1000 + essai * 7 + i + passe * 5000)
        try:
            wav = tts.generate(pourtts(texte), language_id='fr', audio_prompt_path=next(p for p in (f'{REF}/{qui}.wav', f'{REF}/{qui}.flac') if os.path.exists(p)), exaggeration=ex, cfg_weight=cfg)
        except (IndexError, RuntimeError) as err:  # rare : la génération déborde ; on tente un autre tirage
            print(f'  essai {essai} raté : {err}', flush=True); continue
        a = ta.functional.resample(wav, tts.sr, 16000).squeeze().numpy().astype(np.float32)
        segs, _ = asr.transcribe(a, language='fr', beam_size=3)
        lu = ' '.join(s.text for s in segs)
        sim = difflib.SequenceMatcher(None, norm(texte), norm(lu)).ratio()
        dur = wav.shape[-1] / tts.sr
        if not best or sim > best[0]: best = (sim, wav, lu, dur)
        if sim >= 0.85: break
    if not best:
        print(f'{i+1}/{len(lignes)} {qui} ÉCHEC | {texte}', flush=True); continue
    sim, wav, lu, dur = best
    if passe and sim <= deja.get('sim', 0):
        print(f'{i+1}/{len(lignes)} {qui} garde l’ancienne ({deja["sim"]} >= {sim:.2f}) | {texte}', flush=True); continue
    tmp = os.path.join(OUT, f'_{k}.wav'); ta.save(tmp, wav, tts.sr)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', tmp, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-18:TP=-2', '-ar', '24000', '-ac', '1', '-b:a', '40k', os.path.join(OUT, f'{k}.mp3')])
    os.remove(tmp)
    man[k] = {'qui': qui, 'texte': texte, 'fichier': f'{k}.mp3', 'sim': round(sim, 2), 'entendu': lu.strip(), 'duree': round(dur, 2), 'exag': round(ex, 2), 'cfg': cfg, 'emotion': l.get('emotion')}
    json.dump(man, open(man_p, 'w'), ensure_ascii=False, indent=1)
    print(f'{i+1}/{len(lignes)} {qui} sim={sim:.2f} {time.time()-t0:.0f}s | {texte} || {lu.strip()}', flush=True)
print('FINI', flush=True)

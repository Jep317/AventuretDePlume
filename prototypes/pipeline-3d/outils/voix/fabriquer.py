# Voix enregistrées des personnages (21/12). Usage, depuis prototypes/pipeline-3d :
#   python3 outils/voix/extraire.py /tmp/lignes.json   (répliques des histoires ; puis compléter, voir README « Les voix »)
#   HF_HUB_DISABLE_XET=1 python outils/voix/fabriquer.py lignes.json outils/voix/references apercus/prologue/voix outils/voix/reglages.json
# Fabrique une réplique par fichier (Chatterbox), contrôlée par transcription (Whisper small) ; reprend où il s'est arrêté.
import sys, json, os, re, time, subprocess, unicodedata, difflib, random, gc, ctypes, glob, shutil
import numpy as np, torch, torchaudio as ta
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
from faster_whisper import WhisperModel
torch.set_num_threads(int(os.environ.get('FILS', '4')))
sys.path.insert(0, 'outils/voix')
from bouts import bout_en_trop
LIGNES, REF, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(OUT, exist_ok=True)
VOIX = json.load(open(sys.argv[4]))   # qui -> {exag, cfg, plus vif : exag_plus, exag_mini, exag_maxi, cfg_fixe, timbre, effet (filtre ffmpeg : Boulon)}
def reglage(qui, l):
    # Réglage de la réplique (reglageVoix : caractère + émotion, src/adventure/noyau/emotions.ts), sinon celui du personnage.
    # Un personnage qui sonne plat peut le pousser (exag_plus, bornes) et imposer son rythme (cfg_fixe).
    v = VOIX[qui]
    ex = (l.get('exag') or v['exag']) + v.get('exag_plus', 0)
    return round(min(v.get('exag_maxi', 1), max(v.get('exag_mini', 0), ex)), 2), v.get('cfg_fixe') or l.get('cfg') or v['cfg']
def reference(nom): return next(p for p in (f'{REF}/{nom}.wav', f'{REF}/{nom}.flac') if os.path.exists(p))
PRETS = {}   # (qui, exagération) -> référence déjà analysée : elle ne se recalcule pas à chaque réplique
def preparer(qui, ex):
    # L'intonation vient de la référence du personnage ; le timbre, d'une autre référence si le réglage en nomme une.
    if (qui, ex) in PRETS: tts.conds = PRETS[qui, ex]; return
    tts.prepare_conditionals(reference(VOIX[qui].get('voix', qui)), exaggeration=ex)   # `voix` : la voix d'un autre (l'écho a celle de Mamie)
    nom = VOIX[qui].get('timbre')
    if nom:
        son, sr = ta.load(reference(nom)); son = ta.functional.resample(son, sr, tts.sr)[0, :10 * tts.sr].numpy()
        tts.conds.gen = tts.s3gen.embed_ref(son, tts.sr, device='cpu')
    PRETS[qui, ex] = tts.conds
def couper_queue(wav):
    # Chatterbox ajoute parfois un petit bruit après la phrase : un éclat de 0,2 s au plus, après 0,35 s de silence.
    n = tts.sr // 20; x = wav.squeeze(0)
    son = [float(x[i:i + n].pow(2).mean().sqrt()) > 0.0126 for i in range(0, len(x), n)]  # -38 dB
    fin = len(son)
    while fin and not son[fin - 1]: fin -= 1
    debut = fin
    while debut and son[debut - 1]: debut -= 1
    avant = debut
    while avant and not son[avant - 1]: avant -= 1
    return wav[:, :(avant + 2) * n] if avant and fin - debut <= 4 and debut - avant >= 7 else wav
def cle(qui, texte):
    h = 0x811c9dc5
    for ch in (qui + '|' + texte).encode('utf-16-le').hex() and [ord(c) for c in qui + '|' + texte]:
        h ^= ch; h = (h * 0x01000193) & 0xffffffff
    return format(h, '08x')
def norm(t):
    t = unicodedata.normalize('NFD', t.lower()); t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    return re.sub(r"[^a-z0-9 ]", ' ', t.replace('’', ' ').replace("'", ' ')).split()
def pourtts(t): return t.replace('’', "'").replace('…', '...').replace('«', '').replace('»', '').strip()
# OUVRIERS=4 : quatre répliques à la fois, un cœur chacune. La machine à parler n'est chargée qu'une fois (les ouvriers la
# partagent : fork) ; chacun écrit dans <dossier>-0, <dossier>-1…, à réunir ensuite. Ils se servent dans la même liste.
# Un ouvrier grossit peu à peu : il s'arrête après 12 répliques et un neuf prend sa place, comme s'il est tué faute de mémoire.
N = int(os.environ.get('OUVRIERS', '1')); moi = 0; PRISES = f'{OUT}-prises'; RELAIS = 12
if N > 1: torch.set_num_threads(1)   # avant tout calcul : un fork après un calcul à plusieurs fils se bloque
tts = ChatterboxMultilingualTTS.from_pretrained(device='cpu')
def prendre(k):
    # Une réplique va à un seul ouvrier : le premier qui crée son jeton.
    try: os.close(os.open(os.path.join(PRISES, k), os.O_CREAT | os.O_EXCL)); return True
    except FileExistsError: return False
if N > 1:
    shutil.rmtree(PRISES, ignore_errors=True); os.makedirs(PRISES)
    for f in glob.glob(f'{OUT}-[0-9]/index.json'):   # reprise : ce qui est déjà fait, par n'importe quel ouvrier
        for k in json.load(open(f)): prendre(k)
    enfants, tues = {}, 0; a_lancer = list(range(N))
    while a_lancer or enfants:
        while a_lancer:
            moi = a_lancer.pop(); pid = os.fork()
            if not pid: break
            enfants[pid] = moi
        else:
            pid, etat = os.wait(); qui = enfants.pop(pid)
            if etat: tues += os.waitstatus_to_exitcode(etat) != 3
            if etat and tues < 20: a_lancer.append(qui)
            continue
        break
    else:
        print(f'TOUS FINIS, {tues} ouvrier(s) remplacé(s) après un arrêt', flush=True); sys.exit(bool(tues))   # tués : relancer refait leur dernière réplique
    OUT = f'{OUT}-{moi}'; os.makedirs(OUT, exist_ok=True)
man_p = os.path.join(OUT, 'index.json')
man = json.load(open(man_p)) if os.path.exists(man_p) else {}
asr = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=1 if N > 1 else 0)
lignes = json.load(open(LIGNES))   # `dit` : écriture que la machine prononce mieux (« Grrr », « Bzzt ») ; la clé reste celle de `texte`
libc = ctypes.CDLL('libc.so.6')
for i, l in enumerate(lignes):
    qui, texte = l['qui'], l['texte']; k = cle(qui, texte)
    if N > 1:
        if RELAIS == 0: sys.stdout.flush(); os._exit(3)   # sys.exit se bloque dans un ouvrier (fils de calcul hérités du fork)
        if not prendre(k): continue
        RELAIS -= 1
    gc.collect(); libc.malloc_trim(0)   # rend la mémoire de la réplique d'avant : sinon un ouvrier grossit jusqu'à être arrêté
    ex, cfg = reglage(qui, l)
    deja = man.get(k)
    refaire = float(os.environ.get('REFAIRE_SOUS', '0'))  # 2e passe : refait les répliques douteuses, garde la meilleure
    if deja and deja.get('texte') == texte and deja.get('exag') == round(ex, 2) and deja.get('cfg') == cfg and deja.get('sim', 1) >= refaire: continue
    passe = 1 if deja and refaire else 0
    best = None; t0 = time.time()
    preparer(qui, ex)
    for essai in range(int(os.environ.get('ESSAIS', '3'))):
        torch.manual_seed(int(os.environ.get('GRAINE', '1000')) + essai * 7 + i + passe * 5000)
        for c in tts.t3.tfmr.layers: c.self_attn._forward_hooks.clear()   # Chatterbox en laisse trois par phrase : tout ralentit et la mémoire monte
        try:
            wav = tts.generate(pourtts(l.get('dit') or texte), language_id='fr', exaggeration=ex, cfg_weight=cfg)
        except (IndexError, RuntimeError) as err:  # rare : la génération déborde ; on tente un autre tirage
            print(f'  essai {essai} raté : {err}', flush=True); continue
        wav = couper_queue(wav)
        a = ta.functional.resample(wav, tts.sr, 16000).squeeze().numpy().astype(np.float32)
        segs = list(asr.transcribe(a, language='fr', beam_size=3, word_timestamps=True)[0])
        # Le bout en trop (une répétition, un marmonnement après un blanc) est coupé, et ce qui reste est réécouté.
        fin = bout_en_trop(a, 16000, texte, [(w.word, w.start, w.end) for s in segs for w in s.words])
        if fin:
            wav = wav[:, :int(fin * tts.sr)]
            segs = list(asr.transcribe(a[:int(fin * 16000)], language='fr', beam_size=3)[0])
        lu = ' '.join(s.text for s in segs)
        sim = difflib.SequenceMatcher(None, norm(texte), norm(lu)).ratio()
        # Une fin inventée (« Je suis tout mouillé ! Mofa ! ») passe sinon : le dernier mot entendu doit ressembler au dernier écrit.
        if norm(lu) and difflib.SequenceMatcher(None, norm(texte)[-1], norm(lu)[-1]).ratio() < 0.5: sim = min(sim, 0.7)
        dur = wav.shape[-1] / tts.sr
        if not best or sim > best[0]: best = (sim, wav, lu, dur)
        if sim >= 0.85: break
    if not best:
        print(f'{i+1}/{len(lignes)} {qui} ÉCHEC | {texte}', flush=True); continue
    sim, wav, lu, dur = best
    if passe and sim <= deja.get('sim', 0):
        print(f'{i+1}/{len(lignes)} {qui} garde l’ancienne ({deja["sim"]} >= {sim:.2f}) | {texte}', flush=True); continue
    tmp = os.path.join(OUT, f'_{k}.wav'); ta.save(tmp, wav, tts.sr)
    effet = VOIX[qui].get('effet')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', tmp, '-af', (effet + ',' if effet else '') + 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-18:TP=-2', '-ar', '24000', '-ac', '1', '-b:a', '40k', os.path.join(OUT, f'{k}.mp3')])
    os.remove(tmp)
    man[k] = {'qui': qui, 'texte': texte, 'fichier': f'{k}.mp3', 'sim': round(sim, 2), 'entendu': lu.strip(), 'duree': round(dur, 2), 'exag': round(ex, 2), 'cfg': cfg, 'emotion': l.get('emotion')}
    json.dump(man, open(man_p, 'w'), ensure_ascii=False, indent=1)
    print(f'{i+1}/{len(lignes)} {qui} sim={sim:.2f} {time.time()-t0:.0f}s | {texte} || {lu.strip()}', flush=True)
print('FINI', flush=True)
if N > 1: os._exit(0)

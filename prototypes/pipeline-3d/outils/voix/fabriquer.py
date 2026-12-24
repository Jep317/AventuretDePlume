# Voix enregistrées des personnages. Usage, depuis prototypes/pipeline-3d (réglages et pièges : README, « Les voix ») :
#   HF_HUB_DISABLE_XET=1 /tmp/vcb/bin/python outils/voix/fabriquer.py liste.json outils/voix/references <dossier> outils/voix/reglages.json
# UN SEUL processus par machine, il prend les quatre cœurs (24/12, moteur_rapide.py) : LOT=8 phrases avancent ensemble.
# Chaque prise est finie (bout en trop, silence, volume), puis réécoutée : Whisper small, et le grand modèle seulement si le
# petit doute. On compare les SONS du texte et de l'entendu (oreille.py), pas les lettres. Ce qui n'est pas juste repart au
# tour suivant avec un autre tirage (ESSAIS=3 tours, GRAINE=1000). Interrompu, il reprend. Il reste à l'écoute humaine le ton.
# Liste : [{qui, texte, exag?, cfg?, emotion?, dit?, dits?, mel?}] ; `dit` : écriture mieux prononcée, `dits` : une par tour.
import sys, json, os, ctypes, gc, subprocess, threading, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np, torch, torchaudio as ta
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
from faster_whisper import WhisperModel
sys.path.insert(0, 'outils/voix')
from bouts import bout_en_trop
from moteur_rapide import MoteurRapide
from oreille import ressemblance, melodie, finition
rendre = ctypes.CDLL('libc.so.6').malloc_trim   # rend à la machine la mémoire libérée : sinon 13 Go sur 15
COEURS = int(os.environ.get('FILS', '4')); torch.set_num_threads(COEURS)
LIGNES, REF, OUT, REGLAGES = sys.argv[1:5]
LOT, ESSAIS, GRAINE = (int(os.environ.get(n, d)) for n, d in (('LOT', 8), ('ESSAIS', 3), ('GRAINE', 1000)))
JUSTE = 0.985   # ressemblance des sons à partir de laquelle la phrase est bien dite
os.makedirs(OUT, exist_ok=True)
VOIX = json.load(open(REGLAGES))   # qui -> {exag, cfg, plus vif : exag_plus, exag_mini, exag_maxi, cfg_fixe, timbre, effet (filtre ffmpeg : Boulon)}
ici = os.path.dirname(os.path.abspath(__file__))
for qui, r in json.load(open(f'{ici}/recettes.json')).items(): VOIX.setdefault(qui, {}).update(r)   # modèle d'intonation et finition (Caramel)
MELODIE = json.load(open(f'{ici}/melodie-mini.json'))   # demi-tons : sous ce que le personnage fait d'habitude, la prise est plate
def reglage(qui, l):
    # Réglage de la réplique (reglageVoix : caractère + émotion, src/adventure/noyau/emotions.ts), sinon celui du personnage.
    # Un personnage qui sonne plat peut le pousser (exag_plus, bornes) et imposer son rythme (cfg_fixe).
    v = VOIX[qui]
    ex = (l.get('exag') or v['exag']) + v.get('exag_plus', 0)
    return round(min(v.get('exag_maxi', 1), max(v.get('exag_mini', 0), ex)), 2), v.get('cfg_fixe') or l.get('cfg') or v['cfg']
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
    for ch in [ord(c) for c in qui + '|' + texte]:
        h ^= ch; h = (h * 0x01000193) & 0xffffffff
    return format(h, '08x')
def pourtts(t): return t.replace('’', "'").replace('…', '...').replace('«', '').replace('»', '').strip()

def reference(nom): return next(p for p in (f'{REF}/{nom}.wav', f'{REF}/{nom}.flac', f'{ici}/references/{nom}.flac') if os.path.exists(p))
PRETS = {}   # (qui, exagération) -> référence déjà analysée
def preparer(qui, ex):
    # L'intonation vient de la référence du personnage (ou de `intonation`) ; le timbre, d'une autre si le réglage en nomme une.
    if (qui, ex) not in PRETS:
        tts.prepare_conditionals(reference(VOIX[qui].get('intonation', qui)), exaggeration=ex)
        if nom := VOIX[qui].get('timbre'):
            son, sr = ta.load(reference(nom)); son = ta.functional.resample(son, sr, tts.sr)[0, :10 * tts.sr].numpy()
            tts.conds.gen = tts.s3gen.embed_ref(son, tts.sr, device='cpu')
        PRETS[qui, ex] = tts.conds
    return PRETS[qui, ex]

def entendre(a, modele, **k):
    segs = list(modele.transcribe(a, language='fr', beam_size=3, **k)[0])
    return ' '.join(s.text for s in segs).strip(), segs
def a16(w): return ta.functional.resample(torch.as_tensor(w).reshape(1, -1), tts.sr, 16000).squeeze(0).numpy().astype(np.float32)
GRAND, VERROU = None, threading.Lock()
def grand():
    global GRAND
    with VERROU:
        if GRAND is None: GRAND = WhisperModel('large-v3-turbo', device='cpu', compute_type='int8', cpu_threads=1, num_workers=COEURS)
    return GRAND

def finir(wav, qui, texte):
    """La prise brute devient le son du jeu : (son fini, ce qu'on y entend, ressemblance, mélodie)."""
    wav = couper_queue(wav); a = a16(wav)
    lu, segs = entendre(a, petit, word_timestamps=True)
    coupe = bout_en_trop(a, 16000, texte, [(w.word, w.start, w.end) for s in segs for w in s.words])
    if coupe: wav = wav[:, :int(coupe * tts.sr)]
    x = wav.squeeze(0).numpy()
    if r := VOIX[qui].get('finition'): x = finition(x, tts.sr, *r)
    effet = VOIX[qui].get('effet')
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(tts.sr), '-ac', '1', '-i', '-', '-af', (effet + ',' if effet else '') + 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-18:TP=-2', '-ar', '24000', '-f', 'f32le', '-'], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout, np.float32).copy()
    # Le souffle après le dernier son fort retarderait la réplique suivante.
    n = 1200; fort = [i for i in range(0, len(x), n) if np.sqrt((x[i:i + n] ** 2).mean()) > 0.0126]
    if not fort: return x, '', 0.0, 0.0
    x = x[:fort[-1] + n + 2880]; x[-1200:] *= np.linspace(1, 0, len(x[-1200:]))
    z = ta.functional.resample(torch.from_numpy(x)[None], 24000, 16000)[0].numpy()
    if coupe or r: lu, _ = entendre(z, petit)
    sim = ressemblance(texte, lu)
    if sim < JUSTE:   # le petit modèle se trompe souvent sur une prise juste : le grand tranche avant de refaire
        mieux, _ = entendre(z, grand(), without_timestamps=True); s2 = ressemblance(texte, mieux)
        if s2 >= sim: lu, sim = mieux, s2
    return x, lu, sim, melodie(z)

def ecrire(k, l, x, lu, sim, mel, ex, cfg):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '24000', '-ac', '1', '-i', '-', '-b:a', '40k', f'{OUT}/{k}.mp3'], input=x.astype(np.float32).tobytes(), check=True)
    man[k] = {'qui': l['qui'], 'texte': l['texte'], 'fichier': f'{k}.mp3', 'sim': round(sim, 2), 'entendu': lu, 'duree': round(len(x) / 24000, 2), 'exag': ex, 'cfg': cfg, 'emotion': l.get('emotion')}
def sauver():
    for f, d in (('index.json', man), ('suivi.json', suivi)):
        json.dump(d, open(f'{OUT}/{f}.tmp', 'w'), ensure_ascii=False, indent=1); os.replace(f'{OUT}/{f}.tmp', f'{OUT}/{f}')

def lire(f): return json.load(open(f'{OUT}/{f}')) if os.path.exists(f'{OUT}/{f}') else {}
man, suivi = lire('index.json'), lire('suivi.json')   # suivi : où en est chaque phrase (tours faits, note de la prise gardée), pour reprendre
if os.environ.get('OUVRIERS', '1') != '1': print(f'OUVRIERS ne sert plus : un seul processus, tout sort dans {OUT}', flush=True)
lignes, afaire = json.load(open(LIGNES)), []
for l in lignes:
    k = cle(l['qui'], l['texte']); ex, cfg = reglage(l['qui'], l); d = man.get(k); s = suivi.get(k)
    if d and (d.get('exag'), d.get('cfg')) != (ex, cfg): d = s = None                      # réglage changé : tout refaire
    if d and (not s or s['bon'] or s['tours'] >= ESSAIS): continue
    if not d: suivi.pop(k, None)
    if not any(a[0] == k for a in afaire): afaire.append((k, l, ex, cfg))
print(f'{len(afaire)} à faire sur {len(lignes)}', flush=True)
if not afaire: print('FINI'); sys.exit()
t00 = time.time(); tts = ChatterboxMultilingualTTS.from_pretrained(device='cpu'); moteur = MoteurRapide(tts)
petit = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=1, num_workers=COEURS)
ouvriers = ThreadPoolExecutor(COEURS, initializer=lambda: torch.set_num_threads(1))   # un son par cœur
def prise(l, d, j):
    try:
        w = moteur.son(j, d['conds'], d['graine']); rendre(0); return finir(w, l['qui'], l['texte'])
    except Exception as e: return e
for tour in range(ESSAIS):
    # Des phrases de même longueur ensemble : elles finissent en même temps.
    reste = sorted((a for a in afaire if suivi.get(a[0], {}).get('tours', 0) == tour and not suivi.get(a[0], {}).get('bon')), key=lambda a: len(a[1]['texte']))
    for i in range(0, len(reste), LOT):
        lot, D = reste[i:i + LOT], []; t0 = time.time()
        for k, l, ex, cfg in lot:
            dits = l.get('dits') or [l.get('dit') or l['texte']]
            D.append(dict(dit=pourtts(dits[tour % len(dits)]), conds=preparer(l['qui'], ex), cfg=cfg, graine=GRAINE + tour * 7919 + int(k, 16) % 1000003))
        torch.set_num_threads(COEURS); J = moteur.jetons(D); gc.collect(); rendre(0); t1 = time.time()
        for (k, l, ex, cfg), r in zip(lot, ouvriers.map(prise, [a[1] for a in lot], D, J)):
            s = suivi.setdefault(k, {'tours': 0, 'note': -1, 'bon': False}); s['tours'] = tour + 1
            if isinstance(r, Exception): print(f'  {k} {l["qui"]} prise perdue : {r!r} | {l["texte"]}', flush=True); continue   # elle repart au tour suivant
            x, lu, sim, mel = r
            mini = l.get('mel', VOIX[l['qui']].get('mel', MELODIE.get(l['qui'], 0)))
            if len(l['texte']) < 25 and 'mel' not in l: mini = 0   # trop court pour juger une mélodie
            note = (100 if sim >= JUSTE else sim * 50) + min(mel, max(mini, 2.6))   # d'abord juste, ensuite chantante
            s['bon'] = bool(sim >= JUSTE and mel >= mini)
            if note > s['note']: s['note'] = round(note, 2); ecrire(k, l, x, lu, sim, mel, ex, cfg)
            print(f'{"ok" if s["bon"] else "à refaire"} {k} {l["qui"]} tour {tour + 1} sim={sim:.2f} mél={mel:.1f}/{mini} | {l["texte"]} || {lu}', flush=True)
        sauver(); print(f'  -- {len(lot)} prises en {time.time() - t0:.0f} s (parole {t1 - t0:.0f}, sons et écoute {time.time() - t1:.0f})', flush=True)
rate = [k for k, *_ in afaire if man.get(k, {}).get('sim', 0) < JUSTE]
print(f'{len(afaire)} phrases en {(time.time() - t00) / 60:.1f} min ; {len(rate)} à écouter ou à refaire avec un `dit` :', flush=True)
for k in rate: print('  !!', k, man[k]['qui'] + ' | ' + man[k]['texte'] + ' || ' + man[k]['entendu'] if k in man else 'aucun son')
print('FINI', flush=True)

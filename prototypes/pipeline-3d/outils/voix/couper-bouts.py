# Les sons déjà fabriqués : trouve et coupe les bouts en trop (bouts.py). Depuis prototypes/pipeline-3d :
#   python outils/voix/couper-bouts.py apercus/prologue/voix [--garder dossier] [--part 1/4] [--essai | --forcer] [clé…]
# Sans clé : tout le dossier (3 s par son et par cœur : lancer quatre parts ensemble, puis --unir pour l'index).
# Chaque son coupé est réécouté ; s'il ressemble nettement moins au texte qu'avant, il est laissé tel quel et signalé
# (LAISSÉ) : lire les deux transcriptions, puis --forcer avec sa clé si la phrase est bien entière.
# --garder : copie les sons d'origine. Chaque part écrit ses durées dans _bouts-N.json ; --unir les met dans index.json.
import sys, os, json, glob, shutil, subprocess, difflib
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bouts import bout_en_trop, norm
A = sys.argv[1:]
def val(n, d=None):
    if n not in A: return d
    i = A.index(n); v = A[i + 1]; del A[i:i + 2]; return v
garder, part, essai, unir = val('--garder'), val('--part', '1/1'), '--essai' in A, '--unir' in A
forcer = '--forcer' in A
A = [a for a in A if not a.startswith('--')]
D, cles = A[0], set(A[1:])
index = os.path.join(D, 'index.json'); I = json.load(open(index))
if unir:
    for f in sorted(glob.glob(os.path.join(D, '_bouts-*.json'))):
        for k, v in json.load(open(f)).items(): I[k].update(v)
        os.remove(f)
    json.dump(I, open(index, 'w'), ensure_ascii=False, indent=1); sys.exit()
from faster_whisper import WhisperModel
asr = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=1 if part != '1/1' else 4)
def ecouter(f, silence=False):  # silence : autour du son ; sans lui, un son très court est mal transcrit
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ar', '16000', '-ac', '1', '-'], capture_output=True, check=True).stdout, np.float32)
    y = np.concatenate([np.zeros(8000, np.float32), x, np.zeros(12000, np.float32)]) if silence else x
    S = list(asr.transcribe(y, language='fr', beam_size=3, word_timestamps=True, condition_on_previous_text=False)[0])
    return x, [(w.word, w.start, w.end) for s in S for w in s.words], ' '.join(s.text for s in S).strip()
sim = lambda t, lu: difflib.SequenceMatcher(None, norm(t), norm(lu)).ratio()
n, N = map(int, part.split('/')); faits = {}
for k in sorted(cles or I)[n - 1::N]:
    e = I[k]; f = os.path.join(D, e['fichier'])
    x, mots, lu = ecouter(f); t = bout_en_trop(x, 16000, e['texte'], mots)
    if not t: continue
    neuf = f'/tmp/_bout-{k}.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-af', f'atrim=0:{t},afade=t=out:st={t - 0.06}:d=0.06', '-ar', '24000', '-ac', '1', '-b:a', '40k', neuf], check=True)
    lu2 = ecouter(neuf, True)[2]; a, b = sim(e['texte'], lu), sim(e['texte'], lu2)
    ok = forcer or b >= a - 0.1
    print('COUPÉ' if ok else 'LAISSÉ', k, e['qui'], f'{len(x) / 16000:.2f} -> {t}', f'{a:.2f} -> {b:.2f}', '|', e['texte'], '|', lu, '|', lu2, flush=True)
    if ok and not essai:
        if garder:
            os.makedirs(garder, exist_ok=True); g = os.path.join(garder, e['fichier'])
            if not os.path.exists(g): shutil.copyfile(f, g)
        shutil.copyfile(neuf, f); faits[k] = {'duree': t, 'entendu': lu2, 'sim': round(b, 2)}
if faits: json.dump(faits, open(os.path.join(D, f'_bouts-{n}.json'), 'w'), ensure_ascii=False)

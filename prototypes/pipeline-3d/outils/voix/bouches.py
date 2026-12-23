# La bouche de chaque réplique enregistrée, mesurée sur le son (23/12) : combien elle est ouverte, 30 fois par seconde.
# Lu par src/bouche.ts pendant que le son se joue. Depuis prototypes/pipeline-3d (numpy et ffmpeg suffisent) :
#   python3 outils/voix/bouches.py [apercus/prologue/voix] [--verifier]
# À relancer après TOUT son ajouté, refait ou coupé : seuls ceux qui ont changé (la taille du fichier) sont remesurés, ceux
# qui n'existent plus s'en vont. Un conflit de fusion sur bouches.json : garder un des deux côtés et relancer.
# --verifier : n'écrit rien, sort en erreur si un son n'est pas mesuré.
# Un fichier bouches.json par dossier : { clé: "taille:ouvertures" }, une ouverture par caractère (0-9a-z, 0 fermée, z grande).
#
# Ce qui ouvre une bouche n'est pas le volume seul : un « a » l'ouvre plus qu'un « i » ou un « ou » aussi forts, un « s »
# ou un « m » la ferme. D'où trois mesures : la force de la voix, sa part entre 500 et 1500 Hz (voyelles ouvertes), et le
# souffle au-dessus de 4000 Hz (consonnes sifflées). Puis le creux entre deux syllabes est accentué.
import sys, os, json, glob, subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np

F, PAS, FEN = 16000, 160, 512                 # 100 mesures par seconde
IMAGES = 30
SIGNES = '0123456789abcdefghijklmnopqrstuvwxyz'
hz = np.fft.rfftfreq(FEN, 1 / F)
bande = lambda a, b: (hz >= a) & (hz < b)
VOIX, OUVERTE, SOUFFLE = bande(150, 4000), bande(500, 1500), bande(4000, 8000)

def glisse(x, n, f):
    """f (min ou max) sur une fenêtre de 2n+1 mesures."""
    y = np.pad(x, n, mode='edge')
    return f(np.lib.stride_tricks.sliding_window_view(y, 2 * n + 1), axis=1)

def lire(f):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-threads', '1', '-i', f, '-f', 'f32le', '-ar', str(F), '-ac', '1', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32)

def ouvertures(x):
    """L'ouverture (0 à 1), 100 fois par seconde."""
    x = np.pad(x, (FEN // 2, FEN))
    S = np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(x, FEN)[::PAS] * np.hanning(FEN), axis=1)) ** 2
    v, o, s = (S[:, b].sum(1) for b in (VOIX, OUVERTE, SOUFFLE))
    force = np.sqrt(v)
    fort = np.percentile(force, 95) + 1e-9
    force = np.clip(force / fort, 0, 1)
    vivant = np.clip((force - 0.05) / 0.10, 0, 1)                    # en dessous : le silence, la bouche est fermée
    voyelle = 0.4 + 0.6 * np.clip(o / (v + 1e-12) / 0.55, 0, 1)
    siffle = 1 - 0.8 * np.clip(s / (v + s + 1e-12) / 0.5 - 0.3, 0, 1)
    k = vivant * force ** 0.6 * voyelle * siffle
    # Entre deux syllabes la bouche se referme nettement, même si la voix ne s'arrête pas.
    bas, haut = glisse(k, 11, np.min), glisse(k, 11, np.max)
    k = np.where(haut > 1e-6, haut * np.clip((k - 0.75 * bas) / (haut - 0.75 * bas + 1e-6), 0, 1), 0)
    g = np.exp(-0.5 * (np.arange(-6, 7) / 1.8) ** 2)
    k = np.convolve(k, g / g.sum(), 'same')                          # une mâchoire a du poids
    return np.clip(k / max(np.percentile(k, 97), 1e-6), 0, 1)

def coder(k):
    t = np.arange(0, len(k) / 100, 1 / IMAGES)
    return ''.join(SIGNES[int(round(v * 35))] for v in np.interp(t, np.arange(len(k)) / 100, k)).rstrip('0') + '0'

def mesurer(f):
    return f'{os.path.getsize(f)}:{coder(ouvertures(lire(f)))}'

def main():
    A = [a for a in sys.argv[1:] if not a.startswith('--')]
    verifier, manque = '--verifier' in sys.argv, 0
    racine = A[0] if A else 'apercus/prologue/voix'
    for index in sorted(glob.glob(os.path.join(racine, '**', 'index.json'), recursive=True)):
        d = os.path.dirname(index); sortie = os.path.join(d, 'bouches.json')
        I = json.load(open(index))
        try: avant = json.load(open(sortie))
        except (OSError, ValueError): avant = {}
        sons = {k: os.path.join(d, e['fichier']) for k, e in I.items()}
        sons = {k: f for k, f in sons.items() if os.path.exists(f)}
        faire = [k for k, f in sons.items() if avant.get(k, '').split(':')[0] != str(os.path.getsize(f))]
        manque += len(faire)
        print(f'{d} : {len(sons)} sons, {len(faire)} à mesurer', flush=True)
        if verifier: continue
        with ThreadPoolExecutor(os.cpu_count()) as p: neuf = dict(zip(faire, p.map(lambda k: mesurer(sons[k]), faire)))
        tout = {k: neuf.get(k) or avant[k] for k in sorted(sons)}
        if tout != avant: json.dump(tout, open(sortie, 'w'), indent=0)
    if verifier and manque: sys.exit(1)

if __name__ == '__main__': main()

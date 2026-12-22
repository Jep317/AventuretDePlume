# Le bout en trop : Chatterbox ajoute souvent, après la phrase et un blanc, une répétition ou un marmonnement (plus d'un
# son sur dix, écoute des 757 sons du 22/12). On le trouve en comparant les mots entendus (Whisper, avec leurs instants)
# au texte écrit. Commun à fabriquer.py (à la source) et à couper-bouts.py (les sons déjà faits).
import re, difflib, unicodedata
import numpy as np
PAS = 0.05

def norm(t):
    t = unicodedata.normalize('NFD', t.lower()); t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    return re.sub(r"[^a-z0-9 ]", ' ', t.replace('’', ' ').replace("'", ' ')).split()

def paquets(x, sr, blanc=0.25):
    """Les morceaux de son séparés par au moins `blanc` secondes : [(début, fin)] en secondes."""
    n = int(sr * PAS); r = np.array([np.sqrt((x[k:k + n] ** 2).mean()) for k in range(0, len(x) - n + 1, n)])
    P = []
    for k in np.flatnonzero(r > 0.05 * r.max()) if len(r) else []:
        if P and (k - P[-1][1]) * PAS < blanc - 1e-6: P[-1][1] = k + 1
        else: P.append([k, k + 1])
    return [(float(a * PAS), float(b * PAS)) for a, b in P]

def bout_en_trop(x, sr, texte, mots):
    """`mots` : [(mot, début, fin)] entendus. Rend l'instant où couper, ou None (rien en trop, ou pas sûr)."""
    T = norm(texte); H = [(w, b) for m, _, b in mots for w in norm(m)]
    if not T or not H: return None
    h = [w for w, _ in H]
    # Le dernier mot du texte : là où ce qui est entendu ressemble le plus à la phrase entière.
    k = max(range(len(h)), key=lambda i: (difflib.SequenceMatcher(None, ' '.join(T), ' '.join(h[:i + 1])).ratio(), -i))
    # Un « Hmpf » final ne s'entend pas comme un mot : ce serait lui, le bout.
    if T[-1].startswith(('hm', 'pf', 'gr', 'br', 'bz')) and difflib.SequenceMatcher(None, T[-1], h[k]).ratio() < 0.5: return None
    P = paquets(x, sr); avant = [p for p in P if p[0] < H[k][1] - 0.12]
    if not avant or len(avant) == len(P): return None
    return round(min(avant[-1][1] + 0.15, P[len(avant)][0]), 2)

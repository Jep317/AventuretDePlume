# La cape de nuit : la cape du jeu (cape.py), semée d'étoiles et d'une lune, fermée par un croissant doré.
import numpy as np

from fabrique.base import V
from pieces.vestiaire import cape
from pieces.vestiaire._jeu import BLANC, OR, etoile, lune, lune_relief, nuance, vers

COULEURS = ['marine', 'violet', 'noir', 'bleu']


def decrire(p, c):
    a = cape.decrire(p, c)
    a.id, a.nom = 'owlnightcape', 'Cape de nuit'
    parts = next(iter(a.morceaux.values()))['parts']
    lignes = {}
    for q in parts:
        if q.nom.startswith('drap'):
            i, j = map(int, q.nom[4:].split('_'))
            lignes[i, j] = q
    # Le semis, posé sur les lés de la cape (ligne, colonne, taille, teinte, lune ?).
    semis = []
    for i, j, t, teinte, est_lune in ((1, 9, 0.022, BLANC, 0), (1, 20, 0.028, OR, 0), (2, 15, 0.02, BLANC, 0), (2, 5, 0.026, OR, 0), (2, 26, 0.022, BLANC, 0), (3, 11, 0.036, OR, 1), (3, 21, 0.022, BLANC, 0),
                                     (4, 7, 0.022, BLANC, 0), (4, 16, 0.032, OR, 0), (4, 25, 0.03, BLANC, 1), (5, 3, 0.028, OR, 0), (5, 12, 0.022, BLANC, 0), (5, 21, 0.03, OR, 0), (6, 8, 0.028, OR, 0), (6, 17, 0.022, BLANC, 0), (6, 27, 0.026, OR, 0)):
        q = lignes[i, j]
        m = (q.a + q.b) / 2
        d = q.F[:, 2] * (1 if q.F[:, 2] @ V(m[0], 0, m[2]) > 0 else -1)
        semis.append((m, vers(d), t, teinte, est_lune))
    doublure = nuance(c, -0.22)
    for q in lignes.values():
        def nuit(P, tissu=q.paint):
            col = tissu(P)
            dehors = np.abs(col.mean(1) / max(doublure.mean(), 1e-6) - 1) > 0.12      # rien sur la doublure
            for m, F, t, teinte, est_lune in semis:
                col[(lune(P, m, F, t, 0.03) if est_lune else etoile(P, m, F, t, fond=0.03)) & dehors] = teinte
            return col
        q.paint = nuit
    m = a.part('agrafe').c
    parts.remove(a.part('agrafe'))
    lune_relief(a, 'agrafe', 'chest', m + V(0.006, 0, 0), vers(V(0, 0, 1)), 0.036, couleur=OR)
    return a

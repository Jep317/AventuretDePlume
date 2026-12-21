# Une des cinq planches du pont (lot PC) : toutes identiques, bois neuf et clair, scié à la longueur du
# tablier. Le numéro n'est pas peint : une étiquette vierge, au bout côté aval, où le jeu écrit à la craie
# (écriture attachée, texte des fiches). Origine au milieu du dessous ; la planche va le long de z.
# Posée sur le pont : repère du pont, emplacements de pont.py (fiche « emplacements »).
import numpy as np

from fabrique.base import Bo, E, V
from fabrique.ouvrage import Objet
from objets.pont import EP, LARGE, SLOT


def decrire():
    o = Objet('pont_planche', 'Une planche du pont', image=512, mode='assemble', lisse=False)
    K = o.couleurs(bois='#D9B27C', veine='#C39760', bout='#B88A55', clou='#55504A')
    lx, lz = SLOT / 2 - 0.025, LARGE

    def bois(P):
        col = np.tile(K['bois'], (len(P), 1))
        v = np.sin(P[:, 0] * 60 + np.sin(P[:, 2] * 3.0) * 2.0)
        col[v > 0.82] = K['veine']
        col[np.abs(P[:, 2]) > lz - 0.004] = K['bout']
        # les clous, quatre de chaque côté, sur les longerons (z = ±0,62)
        clou = (np.abs(np.abs(P[:, 2]) - 0.62) < 0.012) & (np.abs(np.abs(P[:, 0]) - lx * 0.55) < 0.012) & (P[:, 1] > EP - 0.003)
        col[clou] = K['clou']
        return col
    o.forme(Bo('planche', None, V(0, EP / 2, 0), V(lx, EP / 2, lz), paint=bois))
    o.etiquette('numero', (0, EP + 0.001, lz - 0.22), 0.42, 0.2, normale=(0, 1, 0), haut=(0, 0, -1))
    o.info['pose'] = dict(hauteur=0.0)
    return o

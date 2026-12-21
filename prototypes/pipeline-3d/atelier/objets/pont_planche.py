# Une des cinq planches du passage des piétons (lot PC) : toutes identiques, bois neuf et clair, sciées à la
# largeur du passage. Le numéro n'est pas peint : une étiquette vierge où le jeu écrit à la craie (écriture
# attachée, texte des fiches). Origine au milieu du dessous ; la planche va le long de z (en travers du pont).
# Posée sur le pont : repère du pont, emplacements de pont.py (fiche « emplacements »). Assez petite pour Plume.
import numpy as np

from fabrique.base import Bo, V
from fabrique.ouvrage import Objet
from objets.pont import EP, PASSE0, PASSE1, SLOT


def decrire():
    o = Objet('pont_planche', 'Une planche du passage', image=256, mode='assemble', lisse=False)
    K = o.couleurs(bois='#DDB882', veine='#C39760', bout='#B88A55', clou='#55504A')
    lx, lz = SLOT / 2 - 0.02, (PASSE1 - PASSE0) / 2 - 0.01

    def bois(P):
        col = np.tile(K['bois'], (len(P), 1))
        v = np.sin(P[:, 0] * 60 + np.sin(P[:, 2] * 3.0) * 2.0)
        col[v > 0.82] = K['veine']
        col[np.abs(P[:, 2]) > lz - 0.004] = K['bout']
        clou = (np.abs(np.abs(P[:, 2]) - lz + 0.08) < 0.012) & (np.abs(np.abs(P[:, 0]) - lx * 0.55) < 0.012) & (P[:, 1] > EP - 0.003)
        col[clou] = K['clou']
        return col
    o.forme(Bo('planche', None, V(0, EP / 2, 0), V(lx, EP / 2, lz), paint=bois))
    o.etiquette('numero', (0, EP + 0.001, 0.12), 0.4, 0.22, normale=(0, 1, 0), haut=(0, 0, -1))
    return o

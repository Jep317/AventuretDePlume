# Une planche : l'objet encombrant qu'on porte à deux mains (deux ailes) et qu'on pose sur un emplacement
# (lot PE du pont, gestes communs). Les cinq planches du pont sont CETTE planche, identiques : seul le nom
# écrit à la craie change, et il n'est pas peint ici (étiquette vierge « nom » sur le dessus, le jeu y écrit
# le prénom que donnent les fiches, en lettres attachées).
# Repère : x la longueur, z la largeur, y l'épaisseur ; origine au milieu, en bas.
# Les prises « porter.* » : les deux mains passent SOUS la planche, près du bord avant (+z), à 17 cm du
# milieu ; c'est là qu'une main entre dans une pile (râtelier) ou sous la planche posée sur deux appuis.
import numpy as np

from fabrique.base import Bo, V
from fabrique.ouvrage import Objet

LONG, LARGE, EP = 0.55, 0.12, 0.025
MAINS = 0.15                 # écart d'une main au milieu (x) : à 9 cm des bouts, où une pile ou un pont portent la planche
BORD = 0.02                  # de combien la main entre sous la planche depuis le bord avant (z) : le poignet reste dehors


def decrire():
    o = Objet('planche', 'Planche', image=256, mode='assemble', lisse=False)
    K = o.couleurs(bois='#B98552', veine='#9C6B3E', tranche='#D2A26C', noeud='#7A4E2A')
    lx, lz, e = LONG / 2, LARGE / 2, EP / 2

    def bois(P):
        col = np.tile(K['bois'], (len(P), 1))
        col[np.sin(P[:, 2] * 260 + np.sin(P[:, 0] * 9) * 2.2) > 0.72] = K['veine']
        col[(np.abs(P[:, 0]) > lx - 0.002)] = K['tranche']
        n = (P[:, 0] - 0.16) ** 2 + (P[:, 2] + 0.02) ** 2 < 0.008 ** 2
        col[n] = K['noeud']
        return col
    o.forme(Bo('planche', None, V(0, e, 0), V(lx, e, lz), paint=bois, proxy='objet', partie='objet'))
    for nom, s in (('porter.L', 1), ('porter.R', -1)):
        o.prise(nom, 'porter', centre=[s * MAINS, 0.0, lz - BORD], normale=[0, 1, 0], largeur=LARGE)
    # Le nom à la craie, sur le dessus, lisible depuis le bord avant.
    o.etiquette('nom', [0, EP + 0.0004, 0], 0.26, 0.08, normale=(0, 1, 0), haut=(0, 0, -1))
    o.info['pose'] = dict(hauteur=0.0)
    return o

# Le toit de la vieille remise (lot TQ) : deux pans de tôle ondulée rouillée sur des chevrons, qui dépassent un peu.
# À part de la remise : dans la tempête, si la remise n'est pas fermée, il s'envole (la page l'emporte) et, au matin,
# on le retrouve couché sur l'estran. Origine au milieu du bas du toit (le haut des murs) ; le faîtage le long de x.
import numpy as np

from fabrique.base import Bo, Cy, V, Rx
from fabrique.ouvrage import Objet
from objets._port import FAITE, LX, LZ


def decrire():
    o = Objet('port_remise_toit', 'Le toit de la remise', image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(tole='#8E6A52', creux='#6B4A3A', rouille='#A8603A', clair='#B09078', chevron='#5E4A36')
    d = LZ + 0.08                                # jusqu'où va le pan (en z), avec le débord
    a = np.arctan2(FAITE, LZ)
    long = np.hypot(d, FAITE * d / LZ)

    def tole(P):
        col = np.tile(K['tole'], (len(P), 1))
        col[(P[:, 0] / 0.045) % 1 < 0.35] = K['creux']             # les ondes, le long de la pente
        r = (np.sin(P[:, 0] * 13 + P[:, 2] * 7) * np.sin(P[:, 2] * 19 - P[:, 0] * 5)) > 0.55
        col[r] = K['rouille']
        col[np.abs(P[:, 2]) < 0.02] = K['clair']
        return col
    for s in (-1, 1):
        # un pan : une plaque inclinée qui part du faîtage et descend vers ±z
        c = V(0, FAITE - FAITE * (d / LZ) / 2, s * d / 2)
        o.forme(Bo(f'pan{s}', None, c, V(LX + 0.07, 0.012, long / 2), R=Rx(s * a), paint=tole))
    o.forme(Cy('faitage', None, V(-LX - 0.07, FAITE + 0.012, 0), V(LX + 0.07, FAITE + 0.012, 0), 0.02, couleur=K['clair'], cotes=6))
    for i, x in enumerate((-LX + 0.03, 0, LX - 0.03)):
        for s in (-1, 1):
            o.forme(Bo(f'chevron{i}_{s}', None, V(x, FAITE / 2 - 0.02, s * LZ / 2), V(0.02, 0.018, np.hypot(LZ, FAITE) / 2), R=Rx(s * a), couleur=K['chevron']))
    return o

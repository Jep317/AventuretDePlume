# Une pomme : un objet que l'on prend à pleine main.
import numpy as np

from fabrique.base import C, E, Rz, V, hexa
from fabrique.ouvrage import Objet

RAYON = 0.04


def decrire():
    o = Objet('pomme', 'Pomme', image=256, tris=900)
    K = o.couleurs(rouge='#D9483B', jaune='#E9B94A', bois='#5B3A1E', feuille='#5E9C4B')

    def chair(P):
        k = np.clip((P[:, 1] / RAYON - 0.55) / 0.45, 0, 1) ** 2 * 0.8      # plus jaune autour de la queue
        return K['rouge'] + (K['jaune'] - K['rouge']) * k[:, None]
    o.forme(E('chair', None, V(0, 0, 0), V(RAYON, RAYON, RAYON), paint=chair, proxy='objet', partie='objet'))
    o.forme(C('queue', None, V(0, RAYON * 0.8, 0), V(0.006, RAYON * 1.25, 0), 0.004, 0.003, couleur=K['bois']))
    o.forme(E('feuille', None, V(0.014, RAYON * 1.08, 0), V(0.014, 0.004, 0.008), R=Rz(0.4), couleur=K['feuille']))
    o.prise('paume', 'paume', rayon=RAYON, centre=[0, 0, 0])
    o.info['pose'] = dict(hauteur=RAYON)           # hauteur de son origine quand il est posé
    return o

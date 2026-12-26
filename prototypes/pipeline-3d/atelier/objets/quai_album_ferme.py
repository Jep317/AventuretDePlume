# L'album du Capitaine, fermé, posé à la même place sur le même lutrin : cuir usé, coins dorés, un médaillon (une lanterne),
# un ruban qui dépasse. Zone « album » : on le touche pour l'ouvrir (le jeu échange avec `quai_album`).
import numpy as np

from fabrique.base import Bo, V
from objets._album import BASE, LX, LZ, R, livre, lutrin, page


def decrire():
    o, K = livre('quai_album_ferme', "L'album du Capitaine, fermé")
    lutrin(o, K)
    lx = LX / 2

    def cuir(P):
        q = (P - BASE) @ R
        col = np.tile(K['cuir'], (len(P), 1))
        dessus = q[:, 1] > 0.0255
        x, z = q[:, 0], q[:, 2]
        cadre = np.minimum(lx + 0.004 - np.abs(x), LZ + 0.004 - np.abs(z))
        col[dessus & (np.abs(cadre - 0.017) < 0.0018)] = K['or_']
        col[dessus & (np.abs(x) > lx - 0.028) & (np.abs(z) > LZ - 0.028) & (np.abs(x) + np.abs(z) > lx + LZ - 0.034)] = K['or_']
        # le médaillon : une petite lanterne dorée dans un rond
        r = np.hypot(x, z + 0.02)
        col[dessus & (np.abs(r - 0.05) < 0.0025)] = K['or_']
        v = -(z + 0.02)
        col[dessus & (np.abs(x) < 0.017) & (np.abs(v) < 0.02)] = K['or_']
        col[dessus & (np.abs(x) < 0.011) & (np.abs(v) < 0.014)] = K['cuir2']
        col[dessus & (v > 0.02) & (v < 0.036) & (np.abs(x) < 0.023 * (0.036 - v) / 0.016)] = K['or_']
        return col
    o.forme(Bo('dos', None, page(-lx - 0.004, 0.0075, 0), V(0.004, 0.0215, LZ + 0.005), R=R, couleur=K['cuir2']))
    o.forme(Bo('dessous', None, page(0, -0.010, 0), V(lx + 0.006, 0.004, LZ + 0.005), R=R, couleur=K['cuir']))
    o.forme(Bo('pages', None, page(0, 0.0075, 0), V(lx - 0.001, 0.0135, LZ - 0.002), R=R, couleur=K['tranche'], proxy='objet', partie='objet'))
    o.forme(Bo('dessus', None, page(0, 0.025, 0), V(lx + 0.006, 0.004, LZ + 0.005), R=R, paint=cuir))
    o.forme(Bo('ruban', None, page(0.03, 0.006, LZ + 0.008), V(0.004, 0.0008, 0.018), R=R, couleur=K['ruban']))
    o.zone('album', page(0, 0.01, 0), (lx + 0.02, 0.12, 0.15))
    return o

# La tarte aux mûres de Rosalie, au glaçage violet (tableau 4 du mystère, puis la fête) : une grande tarte sur un plat,
# le bord pincé, le glaçage qui luit et coule un peu, des mûres en couronne. Origine au milieu du dessous.
import numpy as np

from fabrique.base import Cy, E, T, V
from fabrique.ouvrage import Objet
from objets._gouter import COUL


def decrire():
    o = Objet('boulangerie_tarte_mures', 'La tarte aux mûres de Rosalie', image=512, mode='assemble', lisse=True)
    K = o.couleurs(**COUL, glace='#8E4BA6', glace2='#B07CC4', mure='#4A2360', mure2='#6E3A88')
    o.forme(Cy('plat', None, V(0, 0, 0), V(0, 0.014, 0), 0.11, 0.165, couleur=K['assiette'], cotes=28, proxy='objet', partie='objet'))
    o.forme(T('filet', None, V(0, 0.014, 0), 0.16, 0.005, couleur=K['filet'], maille=0.6))
    o.forme(Cy('pate', None, V(0, 0.014, 0), V(0, 0.058, 0), 0.108, 0.132, couleur=K['dore'], cotes=28, proxy='objet', partie='objet'))
    for k in range(18):
        a = k * 2 * np.pi / 18
        o.forme(E(f'pli{k}', None, V(0.127 * np.cos(a), 0.058, 0.127 * np.sin(a)), V(0.017, 0.012, 0.017), couleur=K['cuit'], maille=0.35))

    def glace(P):
        """Le glaçage : des volutes plus claires, comme à la cuillère."""
        a, r = np.arctan2(P[:, 2], P[:, 0]), np.hypot(P[:, 0], P[:, 2])
        col = np.tile(K['glace'], (len(P), 1))
        col[np.sin(a * 2 + r * 130) > 0.72] = K['glace2']
        return col
    o.forme(Cy('glace', None, V(0, 0.05, 0), V(0, 0.064, 0), 0.117, 0.113, paint=glace, cotes=28))
    for k, a in enumerate((0.5, 1.25, 2.1, 3.7, 5.2)):          # quelques coulures sur le bord, devant surtout
        o.forme(E(f'coulure{k}', None, V(0.136 * np.cos(a), 0.052, 0.136 * np.sin(a)), V(0.011, 0.018 + 0.004 * (k % 2), 0.011), couleur=K['glace'], maille=0.4))

    def mure(P):
        col = np.tile(K['mure'], (len(P), 1))
        col[np.sin(P[:, 0] * 700) * np.sin(P[:, 1] * 700) * np.sin(P[:, 2] * 700) > 0.25] = K['mure2']
        return col
    pts = [(0, 0)] + [(0.028 * np.cos(k * 2 * np.pi / 5), 0.028 * np.sin(k * 2 * np.pi / 5)) for k in range(5)] + [(0.087 * np.cos(k * np.pi / 6), 0.087 * np.sin(k * np.pi / 6)) for k in range(12)]
    for i, (x, z) in enumerate(pts):
        # une mûre : un cœur et sa couronne de grains
        o.forme(E(f'mure{i}', None, V(x, 0.073, z), V(0.0115, 0.0135, 0.0115), paint=mure, maille=0.35))
        for j in range(3):
            b = j * 2 * np.pi / 3 + i
            o.forme(E(f'grain{i}{j}', None, V(x + 0.0085 * np.cos(b), 0.075, z + 0.0085 * np.sin(b)), V(0.0055, 0.0055, 0.0055), couleur=K['mure'] if j % 2 else K['mure2'], maille=0.25))
    o.info['luisant'] = 0.45
    o.zone('tarte', (0, 0.05, 0), (0.17, 0.07, 0.17))
    return o

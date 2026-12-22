# L'armure : une cuirasse de métal, un plastron bombé à croix rouge, des lames qui se chevauchent en bas, des rivets, un gorgerin.
import numpy as np

from fabrique.base import C, E, T, V, hexa, unit
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import coque, les, ligne, nuance, tombe, vers

COULEURS = ['argent', 'dore', 'bleu']


def decrire(p, c):
    a = Piece('armor', p, 'corps', 'Armure de chevalier', image=512, tris=7000, voxel=0.0038)
    cou, bas = p.info['ancres']['cou'], p.info['ancres']['tronc']['bas']
    o, r, ep = cou['centre'], cou['rayon'], cou['epais']
    e = 0.009
    fond, sombre, clair = nuance(c, 0), nuance(c, -0.25), nuance(c, 0.3)

    haut, fin = o[1] - 0.35 * ep, 0.362                              # le plastron : de haut en bas
    lames = [bas + 0.012 + 0.038 * i for i in range(3)]
    bord = lambda y: 0.62 - 0.12 * (haut - y) / (haut - fin)         # son demi-angle

    def metal(P):
        """Un métal poli : des bandes claires et sombres qui tournent autour du corps, comme des reflets. Le plastron
        (plus clair), sa croix et le creux entre les lames se peignent selon la place, pas selon la forme touchée."""
        t = np.arctan2(P[:, 0], P[:, 2])
        k = np.clip(0.5 + 0.3 * np.cos(t * 5 + 0.9) + 0.2 * np.cos(t * 11 + 2.1 + P[:, 1] * 6), 0, 1)[:, None] ** 2
        plaque = (np.abs(t) < bord(P[:, 1])) & (P[:, 1] > fin - 0.03 * (1 - np.clip(np.abs(t) / 0.5, 0, 1) ** 2))
        teinte = np.where(plaque[:, None], clair, fond)
        col = teinte * 0.88 + (teinte + (1 - teinte) * 0.5 - teinte * 0.88) * k
        for y in lames:
            col[~plaque & (np.abs(P[:, 1] - y - 0.019) < 0.0028)] = sombre
        x, y = P[:, 0], P[:, 1]
        croix = ((np.abs(x) < 0.0125) & (y > 0.372) & (y < 0.492)) | ((np.abs(x) < 0.043) & (np.abs(y - 0.447) < 0.0125))
        col[croix & (P[:, 2] > 0)] = hexa('#E8505B')
        return np.clip(col, 0, 1)
    coque(a, p, e, bas, metal, c)
    S = tombe(p, e, bas - 0.002, o[1])
    # Les lames du bas : trois cerclages, chacun un peu sous l'autre.
    for i, y in enumerate(lames):
        q = p.part(p.info['ancres']['tronc']['formes'][0])
        h = (1 - ((y - q.c[1]) / q.r[1]) ** 2) ** 0.5
        for k in range(40):
            t0, t1 = 2 * np.pi * k / 40, 2 * np.pi * (k + 1) / 40
            A, B = (V((q.r[0] * h + e) * np.sin(t), y, (q.r[2] * h + e) * np.cos(t)) for t in (t0, t1))
            n = unit((A + B) * V(1, 0, 1))
            a.forme(C(f'lame{i}_{k}', 'hips', A, B, 0.018, plat=0.42, face=n, paint=metal, couleur=c, epouse=True))
    # Le plastron : une plaque plus claire, bordée.
    # Elle est pleine jusqu'à la cuirasse : un vide caché derrière elle embrouille le dépliage de l'image (des taches).
    P_ = tombe(p, e + 0.008, bas, o[1])
    G = les(a, 'plastron', tombe(p, e - 0.009, bas, o[1]), lambda y: (-bord(y), bord(y)), lambda t: haut, lambda t: fin - 0.03 * (1 - min(abs(t) / 0.5, 1) ** 2), c, metal, lignes=5, colonnes=14, epais=0.017)
    tour = lambda pts: [P_(np.arctan2(q[0], q[2]), q[1]) for q in pts]
    for nom, pts in (('g', tour(G[:, 0])), ('d', tour(G[:, -1])), ('b', tour(G[-1]))):
        ligne(a, 'bord' + nom, pts, 0.0065, os_='chest', couleur=sombre, epouse=True)
    ligne(a, 'croixV', [P_(0, y) for y in np.linspace(0.485, 0.375, 5)], 0.0125, os_='chest', plat=0.45, paint=metal, couleur='#E8505B', epouse=True)
    ligne(a, 'croixH', [P_(t, 0.447) for t in np.linspace(-0.17, 0.17, 5)], 0.0125, os_='chest', plat=0.45, paint=metal, couleur='#E8505B', epouse=True)
    for s in (1, -1):
        for y in (0.49, 0.4):
            Q = S(s * 0.82, y)
            n = unit(Q * V(1, 0, 1))
            a.forme(E(f'rivet{s}{y}', 'chest', Q + 0.002 * n, V(0.01, 0.01, 0.007), R=vers(n), couleur=nuance(c, -0.35), epouse=True))
    a.forme(T('gorgerin', 'chest', o + V(0, 0.05 * ep, 0), r, 0.6 * ep, paint=metal, couleur=c))
    a.forme(T('filetCou', 'chest', o - V(0, 0.6 * ep, 0), r + 0.12 * ep, 0.16 * ep, couleur=sombre))
    return a

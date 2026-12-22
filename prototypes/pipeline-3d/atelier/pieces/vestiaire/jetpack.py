# Le sac fusée : deux réservoirs à nez rouge, une bague, une tuyère et sa flamme, réunis par une plaque ; un harnais.
# Les flammes sont chacune sur leur os (flammeL, flammeR) : le vol peut les allonger ou les rentrer.
import numpy as np

from fabrique.base import SIDES, C, Cy, E, T, V
from fabrique.ouvrage import Piece
from pieces._outils import peau, poser
from pieces.vestiaire._jeu import OR, dossier, harnais, nuance

COULEURS = ['argent', 'rouge', 'bleu', 'vert']


def decrire(p, c):
    a = Piece('jetpack', p, 'dos', 'Sac fusée', image=512, tris=5600)
    dos, tete = p.info['ancres']['dos'], p.info['ancres']['tete']
    corps = peau(p, os_=('chest', 'hips'), genres=('corps',))
    r = 0.05
    o = poser(corps, dos['centre'] + V(0, -0.06, 0), dos['normale'], r + 0.012)
    o[2] = min(o[2], tete['centre'][2] - tete['rayons'][2] - r - 0.004)
    acier, sombre, feu = nuance('#5A5D72', 0), nuance('#3A3D52', 0), nuance('#F39C4A', 0)
    nez = nuance('#E8505B', 0) if c != '#E8505B' else nuance('#FFFFFF', 0)      # sur les réservoirs rouges, un nez blanc
    y0, y1 = o[1] - 0.085, o[1] + 0.085
    for nom, s in SIDES:
        x = s * 0.066
        q = lambda y, x=x: V(x, y, o[2])

        def metal(P, x=x):
            col = np.tile(nuance(c, 0), (len(P), 1))
            t = np.arctan2(P[:, 0] - x, -(P[:, 2] - o[2]))
            col[(np.abs(t - 0.55) < 0.13) & (P[:, 1] > y0 + 0.012) & (P[:, 1] < y1 - 0.012)] = nuance(c, 0.6)      # un reflet
            col[P[:, 1] > y1] = nez
            return col
        a.forme(C('reservoir' + nom, 'chest', q(y0), q(y1), r, paint=metal, couleur=c, proxy='corps', partie='chest'))
        a.forme(C('nez' + nom, 'chest', q(y1 + 0.012), q(y1 + 0.072), 0.041, 0.009, couleur=nez))
        a.forme(T('joint' + nom, 'chest', q(y1), r, 0.0055, couleur=acier))
        a.forme(T('bague' + nom, 'chest', q(o[1] - 0.02), r, 0.0075, couleur=nuance(c, -0.3)))
        a.forme(Cy('tuyere' + nom, 'chest', q(y0 - 0.072), q(y0 - 0.035), 0.04, 0.026, couleur=acier))
        a.os('flamme' + nom, q(y0 - 0.068), q(y0 - 0.17), 'chest')

        def flamme(P, x=x):
            k = np.hypot(P[:, 0] - x, P[:, 2] - o[2]) / 0.028 + (y0 - 0.068 - P[:, 1]) / 0.13
            return np.where((k < 0.98)[:, None], OR, feu)
        a.forme(C('flamme' + nom, 'flamme' + nom, q(y0 - 0.072), q(y0 - 0.16), 0.033, 0.006, paint=flamme, couleur=feu))
        for i in range(3):                                         # trois langues autour
            t = i * 2 * np.pi / 3 + 0.5
            d = V(np.cos(t), 0, np.sin(t))
            a.forme(C(f'langue{i}' + nom, 'flamme' + nom, q(y0 - 0.075) + 0.014 * d, q(y0 - 0.125) + 0.024 * d, 0.014, 0.005, paint=flamme, couleur=feu))
    dossier(a, p, o, 0.075, 0.08, sombre)
    a.forme(E('bouton', 'chest', V(0, o[1] + 0.03, o[2] - 0.02), V(0.014, 0.014, 0.012), couleur=OR))
    dev = harnais(a, p, lambda s: V(s * 0.05, o[1] + 0.05, o[2] + 0.02), 0.0125, sombre)
    for nom, s in SIDES:
        a.forme(E('boucle' + nom, 'chest', dev[nom] + V(0, 0, 0.003), V(0.017, 0.014, 0.009), couleur=nuance('#C9CBD2', 0)))
    return a

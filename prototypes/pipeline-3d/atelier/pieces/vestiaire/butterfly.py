# Les ailes de papillon : deux grandes ailes et deux petites, bordées, à taches claires, tenues par deux fines bretelles.
# Chaque côté est sur son os (aileL, aileR, accrochés au buste) : le vol peut les faire battre, autour de la verticale.
import numpy as np

from fabrique.base import SIDES, C, E, V, Yu, unit
from fabrique.ouvrage import Piece
from pieces._outils import peau, poser
from pieces.vestiaire._jeu import harnais, nuance

COULEURS = ['rose', 'ciel', 'jaune', 'violet', 'orange']
# Les lobes d'une aile dans son plan (x vers le dehors, y vers le haut) : départ, bout, rayons.
HAUT = [((0.02, 0.02), (0.285, 0.19), 0.03, 0.14), ((0.15, 0.13), (0.385, 0.315), 0.08, 0.07)]
BAS = [((0.02, -0.02), (0.225, -0.13), 0.028, 0.1), ((0.1, -0.08), (0.2, -0.2), 0.05, 0.055)]
EPAIS = 0.0068                                                     # la demi-épaisseur : plus fine, la fabrique la troue


def bord(q, lobes):
    """La distance (négative dedans) au bord de l'aile, dans son plan."""
    d = []
    for A, B, ra, rb in lobes:
        A, B = np.array(A), np.array(B)
        t = np.clip((q[:, :2] - A) @ (B - A) / ((B - A) @ (B - A)), 0, 1)
        d.append(np.linalg.norm(q[:, :2] - A - t[:, None] * (B - A), axis=1) - (ra + (rb - ra) * t))
    return np.min(d, axis=0)


def decrire(p, c):
    a = Piece('butterfly', p, 'dos', 'Ailes de papillon', image=512, tris=6000, voxel=0.0034)
    dos, tete = p.info['ancres']['dos'], p.info['ancres']['tete']
    corps = peau(p, os_=('chest', 'hips'), genres=('corps',))
    o = poser(corps, dos['centre'] + V(0, -0.02, 0), dos['normale'], 0.018)
    o[2] = min(o[2], tete['centre'][2] - tete['rayons'][2] - 0.012)    # les ailes passent derrière la tête
    trait = nuance(c, -0.35)
    a.forme(E('coeur', 'chest', o + V(0, -0.005, 0.004), V(0.03, 0.062, 0.022), couleur=trait, proxy='corps', partie='chest'))
    for nom, s in SIDES:
        u = unit(V(s, 0, -0.42))                                   # les ailes s'ouvrent vers l'arrière, loin des bras
        F = np.stack([u, Yu, np.cross(u, Yu)], axis=1)
        en = lambda x, y, z=0.0, F=F: o + F @ V(x, y, z)
        a.os('aile' + nom, o, en(0.3, 0.0), 'chest')

        def peinture(lobes, fond, taches, F=F):
            def f(P):
                q = (P - o) @ F
                d = bord(q, lobes)
                k = np.clip(-d / 0.09, 0, 1)[:, None]
                col = fond + (nuance(c, 0.55) - fond) * (0.55 * k)      # plus clair au cœur de l'aile
                for x, y, r in taches:
                    col[np.hypot(q[:, 0] - x, q[:, 1] - y) < r] = nuance('#FFFFFF', 0)
                col[d > -0.0125] = trait
                return col
            return f
        for quoi, lobes, fond, taches in (('haut', HAUT, nuance(c, 0), ((0.325, 0.215, 0.038), (0.4, 0.325, 0.02), (0.335, 0.125, 0.015))),
                                          ('bas', BAS, nuance(c, 0.25), ((0.24, -0.135, 0.027), (0.205, -0.212, 0.013)))):
            pt = peinture(lobes, fond, taches)
            for j, (A, B, ra, rb) in enumerate(lobes):             # des tronçons, pour la même épaisseur partout
                A, B = np.array(A), np.array(B)
                for i in range(6):
                    t0, t1 = i / 6, (i + 1) / 6
                    r0, r1 = ra + (rb - ra) * t0, ra + (rb - ra) * t1
                    a.forme(C(f'{quoi}{j}_{i}' + nom, 'aile' + nom, en(*(A + (B - A) * t0)), en(*(A + (B - A) * t1)), r0, r1, plat=2 * EPAIS / (r0 + r1),
                              face=F[:, 2], paint=pt, couleur=c))
        for k, (x, y) in enumerate(((0.25, 0.26), (0.27, 0.125), (0.18, -0.085))):      # les nervures, en léger relief
            a.forme(C(f'nervure{k}' + nom, 'aile' + nom, en(0.0, 0.01 if y > 0 else -0.01), en(x, y), 0.0105, 0.0072, couleur=trait))
    harnais(a, p, lambda s: o + V(s * 0.016, 0.02, 0.004), 0.0085, trait)
    return a

# La hotte de cadeaux : un panier tressé ventru, un bord et un cordon dorés, des paquets à rubans qui dépassent ; deux bretelles.
import numpy as np

from fabrique.base import Bo, C, E, Rz, Ry, V, Zf
from fabrique.ouvrage import Piece
from pieces._outils import peau, poser
from pieces.vestiaire._jeu import OR, cercle, dossier, harnais, nuance

COULEURS = ['rouge', 'marron', 'vert', 'dore']


def decrire(p, c):
    a = Piece('hotte', p, 'dos', 'Hotte de cadeaux', image=512, tris=6000)
    dos, tete = p.info['ancres']['dos'], p.info['ancres']['tete']
    corps = peau(p, os_=('chest', 'hips'), genres=('corps',))
    r = 0.112
    o = poser(corps, dos['centre'] + V(0, -0.05, 0), dos['normale'], 0.75 * r + 0.01)
    o[2] = min(o[2], tete['centre'][2] - tete['rayons'][2] - 0.75 * r - 0.012)
    y0, y1 = o[1] - 0.045, o[1] + 0.09

    def osier(P):
        """Un tressage : des brins qui passent dessus, dessous, un rang sur deux."""
        t = np.arctan2(P[:, 0], -(P[:, 2] - o[2])) / (2 * np.pi) * 30
        rang = np.floor((P[:, 1] - y0) / 0.013)
        v = ((P[:, 1] - y0) / 0.013) % 1.0
        k = 0.5 + 0.5 * np.cos((t + rang % 2) * np.pi)
        col = nuance(c, -0.24) + (nuance(c, 0.1) - nuance(c, -0.24)) * k[:, None]
        col[(v < 0.14)] = nuance(c, -0.34)
        return col
    a.forme(C('panier', 'chest', V(0, y0, o[2] + 0.012), V(0, y1, o[2]), 0.088, r, plat=0.76, face=Zf, paint=osier, couleur=c, proxy='corps', partie='chest'))
    haut = V(0, y1 + 0.03, o[2])
    a.forme(E('dedans', 'chest', haut + V(0, 0.022, 0), V(0.1, 0.03, 0.074), couleur=nuance(c, -0.5)))
    cercle(a, 'bord', 'chest', haut + V(0, 0.02, 0), 0.106, 0.08, 0.0125, n=24, couleur=nuance(c, -0.15))
    cercle(a, 'cordon', 'chest', haut - V(0, 0.012, 0), 0.113, 0.087, 0.0065, n=24, couleur=OR)

    def paquet(nom, x, z, y, demi, R, papier, ruban):
        o_ = haut + V(x, y, z)
        demi = V(*demi)

        def f(P):
            q = (P - o_) @ R
            col = np.tile(nuance(papier, 0), (len(P), 1))
            large = 0.0075
            col[(np.abs(q[:, 0]) < large) | (np.abs(q[:, 2]) < large)] = nuance(ruban, 0)
            return col
        a.forme(Bo(nom, 'chest', o_, demi, R=R, paint=f, couleur=papier))
        t = o_ + R @ V(0, demi[1] + 0.006, 0)
        for s in (1, -1):                                          # le nœud
            a.forme(E(f'{nom}_coque{s}', 'chest', t + R @ V(s * 0.015, 0.005, 0), V(0.0155, 0.0085, 0.0085), R=R @ Rz(s * 0.45), couleur=ruban))
        a.forme(E(f'{nom}_noeud', 'chest', t, V(0.0075, 0.0075, 0.0085), couleur=ruban))
    paquet('vert' if c != '#2FA36B' else 'rouge', 0.047, -0.008, 0.062, (0.038, 0.042, 0.036), Rz(-0.16) @ Ry(0.3), '#2FA36B' if c != '#2FA36B' else '#E8505B', '#F7C948')
    paquet('bleu', -0.045, 0.004, 0.082, (0.031, 0.062, 0.031), Rz(0.14) @ Ry(-0.25), '#2E86DE', '#F28AB2')
    paquet('jaune', 0.0, -0.047, 0.045, (0.026, 0.028, 0.02), Ry(0.1), '#F7D038', '#7B5CC4')
    dossier(a, p, o, 0.08, 0.08, nuance(c, -0.3))
    harnais(a, p, lambda s: V(s * 0.06, o[1] + 0.06, o[2] + 0.06), 0.0135, nuance(c, -0.3))
    return a

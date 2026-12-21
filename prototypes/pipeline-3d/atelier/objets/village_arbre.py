# Décor du village : un arbre rond (place, rue, chemins), tronc et houppier en grosses touffes.
# `faire` sert aussi au grand tilleul de la rue (rue_tilleul.py). Origine au pied du tronc.
import numpy as np

from fabrique.base import C, E, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet


def faire(o, h=2.6, r=0.9, tronc=hexton('bois', 1.5), feuilles=(hexton('feuillage', 1.3), hexton('feuillage', 2), hexton('feuillage', 0.8)), graine=3, branches=()):
    """Un tronc de hauteur `h` jusqu'au houppier, un houppier de rayon `r` fait de touffes (graine : leur
    tirage). `branches` : des bouts (x, y, z) où partent des branches visibles depuis le haut du tronc."""
    K = o.couleurs(tronc=tronc, ecorce=hexton('bois', 0.8))
    feuilles = [o.couleurs(**{f'f{i}': c})[f'f{i}'] for i, c in enumerate(feuilles)]

    def ecorce(P):
        col = np.tile(K['tronc'], (len(P), 1))
        col[(np.sin(np.arctan2(P[:, 2], P[:, 0]) * 9 + P[:, 1] * 3) > 0.6)] = K['ecorce']
        return col
    o.forme(C('tronc', None, V(0, 0, 0), V(0.03, h, -0.02), r * 0.16, r * 0.09, paint=ecorce))
    for i, b in enumerate(branches):
        o.forme(C(f'branche{i}', None, V(0.02, h * 0.82, -0.01), V(*b), r * 0.07, r * 0.04, paint=ecorce))
    g = np.random.default_rng(graine)
    centre = V(0, h + r * 0.55, 0)
    o.forme(E('coeur', None, centre, V(r * 0.85, r * 0.7, r * 0.85), couleur=feuilles[0], maille=0.5))
    for i in range(11):
        th, ph = g.uniform(0, 2 * np.pi), g.uniform(-0.4, 1.1)
        d = V(np.cos(th) * np.cos(ph), np.sin(ph) * 0.8, np.sin(th) * np.cos(ph))
        rr = r * g.uniform(0.38, 0.55)
        o.forme(E(f'touffe{i}', None, centre + d * r * 0.62, V(rr, rr * 0.85, rr), couleur=feuilles[i % len(feuilles)], maille=0.45))
    return centre


def decrire():
    o = Objet('village_arbre', 'Arbre du village', image=256, mode='assemble', lisse=False)
    faire(o)
    return o

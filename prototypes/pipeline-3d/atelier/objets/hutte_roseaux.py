# Une touffe de roseaux et de joncs au bord de l'eau, avec deux massettes brunes et une feuille de nénuphar
# fleurie à côté. Petit objet de décor à semer le long des berges (lieu de la hutte ; servira à toute la
# rivière). Origine au pied de la touffe, au niveau de l'eau qui l'entoure.
import numpy as np

from fabrique.base import C, Cy, E, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('hutte_roseaux', 'Une touffe de roseaux', image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(tige=hexton('herbe', 1.3), tige2=hexton('herbe', 2), sec=hexton('sable', 0.5), massette=hexton('bois', 1), feuille=hexton('feuillage', 1.5), fleur='#F6E8F0', coeur='#F2D24A')
    g = np.random.default_rng(6)
    for i in range(14):
        a, d = g.uniform(0, 2 * np.pi), g.uniform(0, 0.18)
        p = V(np.cos(a) * d, -0.15, np.sin(a) * d)
        h = g.uniform(0.55, 1.05)
        q = p + V(np.cos(a) * h * 0.18 + g.uniform(-0.05, 0.05), h, np.sin(a) * h * 0.18)
        o.forme(C(f'tige{i}', None, p, q, 0.012, 0.004, couleur=K['tige'] if i % 3 else (K['sec'] if i % 2 else K['tige2']), maille=0.25))
        if i in (2, 7):
            o.forme(Cy(f'massette{i}', None, q - V(0, 0.16, 0), q - V(0, 0.02, 0), 0.022, couleur=K['massette'], cotes=7))
    # Une feuille de nénuphar et sa fleur, posées sur l'eau à côté.
    o.forme(Cy('nenuphar', None, V(0.42, 0.0, 0.18), V(0.42, 0.012, 0.18), 0.17, couleur=K['feuille'], cotes=12))
    for k in range(6):
        a = k / 6 * 2 * np.pi
        o.forme(E(f'petale{k}', None, V(0.42 + np.cos(a) * 0.04, 0.04, 0.18 + np.sin(a) * 0.04), V(0.04, 0.02, 0.02), couleur=K['fleur'], maille=0.25))
    o.forme(E('coeur', None, V(0.42, 0.05, 0.18), V(0.02, 0.015, 0.02), couleur=K['coeur'], maille=0.25))
    return o

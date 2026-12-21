# La lisière de la forêt (lot RE, lieu foret.lisiere) : la sortie du haut des grottes (solution D, la galerie :
# on en sort en suivant la corde-guide). Un amas de gros rochers moussus au pied de la pente, une bouche basse
# et noire (1,1 m : Plume et Mamie Bérénice y passent), des racines qui pendent au-dessus ; à droite, un crochet
# de fer scellé dans la roche (accroche « corde » : la corde-guide y est nouée, lot RG). Zones : « sortie »
# (la bouche), « crochet ». Origine : le seuil de la bouche, au sol ; la bouche regarde +z.
import numpy as np

from fabrique.base import C, Cy, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('lisiere_sortie', 'La sortie du haut des grottes', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(roche='#8E8A84', roche2='#7A766F', roche3='#A39E96', mousse='#5E8F45', noir='#0E0F12', fer='#3A3E44', racine='#5E4430', terre='#6E5A42')
    # la bouche : un creux noir, enfoncé dans la roche
    o.forme(E('noir', None, V(0, 0.48, -0.35), V(0.5, 0.58, 0.45), couleur=K['noir'], maille=0.4))
    o.forme(E('seuil', None, V(0, -0.06, 0.1), V(0.7, 0.1, 0.45), couleur=K['terre'], maille=0.3))
    # les rochers qui la bordent (linteau, montants) et l'amas autour
    for i, (x, y, z, rx, ry, rz) in enumerate(((-0.85, 0.45, -0.2, 0.55, 0.65, 0.6), (0.85, 0.5, -0.25, 0.6, 0.7, 0.6), (0.0, 1.25, -0.3, 1.1, 0.42, 0.65),
                                               (-1.9, 0.6, -0.8, 1.1, 1.0, 1.0), (1.9, 0.7, -0.9, 1.2, 1.1, 1.1), (0.2, 2.0, -1.1, 1.8, 0.9, 1.1),
                                               (-1.3, 1.6, -1.6, 1.2, 0.9, 1.0), (1.4, 1.7, -1.7, 1.3, 0.9, 1.0))):
        o.forme(E(f'roc{i}', None, V(x, y, z), V(rx, ry, rz), couleur=K[('roche', 'roche2', 'roche3')[i % 3]], maille=0.38))
    for i, (x, y, z, r) in enumerate(((0.1, 1.62, -0.05, 0.55), (-1.8, 1.45, -0.5, 0.6), (1.9, 1.6, -0.6, 0.5), (0.3, 2.75, -1.0, 0.9))):
        o.forme(E(f'mousse{i}', None, V(x, y, z), V(r, 0.12, r * 0.7), couleur=K['mousse'], maille=0.3))
    for i, x in enumerate((-0.35, -0.05, 0.3)):
        o.forme(C(f'racine{i}', None, V(x, 1.45, 0.05), V(x + 0.05 * (i - 1), 0.95 - 0.12 * i, 0.12), 0.025, 0.012, couleur=K['racine']))
    # le crochet de fer, scellé à droite de la bouche, à 0,7 m
    cx, cy, cz = 0.62, 0.72, 0.28
    o.forme(Cy('scellement', None, V(cx, cy, cz - 0.08), V(cx, cy, cz), 0.03, couleur=K['fer'], cotes=8))
    for k in range(8):
        a0, a1 = k * np.pi / 4, (k + 1) * np.pi / 4
        o.forme(Cy(f'anneau{k}', None, V(cx, cy - 0.06 + 0.06 * np.cos(a0), cz + 0.06 * np.sin(a0) * 0.2 + 0.02), V(cx, cy - 0.06 + 0.06 * np.cos(a1), cz + 0.06 * np.sin(a1) * 0.2 + 0.02), 0.012, couleur=K['fer'], cotes=6))
    o.accroche('corde', [cx, cy - 0.12, cz + 0.02], normale=[0, 0, 1], haut=[0, 1, 0])
    o.zone('sortie', [0, 0.5, 0.0], [0.55, 0.55, 0.3])
    o.zone('crochet', [cx, cy - 0.06, cz], [0.1, 0.1, 0.08])
    return o

# La lisière de la forêt (lot RE, lieu foret.lisiere) : la sortie du haut des grottes (solution D, la galerie :
# on en sort en suivant la corde-guide). Un affleurement de roche au flanc d'une butte, une bouche basse
# et noire (1,1 m : Plume et Mamie Bérénice y passent), des racines qui pendent au-dessus ; à droite, un crochet
# de fer scellé dans la roche (accroche « corde » : la corde-guide y est nouée, lot RG). Zones : « sortie »
# (la bouche), « crochet ». Origine : le seuil de la bouche, au sol ; la bouche regarde +z.
import numpy as np

from fabrique import roche
from fabrique.base import Bo, C, Cy, E, V
from fabrique.matieres import hexton as ton
from fabrique.ouvrage import Objet

L, H = 2.7, 2.2             # la demi-largeur et la hauteur de l'affleurement


def decrire():
    o = Objet('lisiere_sortie', 'La sortie du haut des grottes', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(noir='#07060A', fer='#3A3E44', racine=ton('bois', 0.6), terre=ton('terre', 1.0))
    # la bouche : un creux noir, enfoncé dans la roche
    o.forme(E('noir', None, V(0, 0.5, -0.85), V(0.8, 0.85, 0.42), couleur=K['noir'], maille=0.3))
    o.forme(Bo('sol_noir', None, V(0, 0.02, -0.7), V(0.62, 0.03, 0.5), couleur=K['noir']))
    o.forme(E('seuil', None, V(0, -0.06, 0.1), V(0.7, 0.1, 0.45), couleur=K['terre'], maille=0.3))
    # la roche (27/12, « tu as retravaillé les autres grottes ? ») : le même affleurement qu'à l'entrée, plus bas, dans la butte
    # que le terrain de la halte fait monter derrière lui (src/halte-relief.ts) ; quelques blocs tombés au pied
    P, F = roche.affleurement(0.5, 1.08, L, H, fond=2.4, retombe=0.5, creux=0.6, graine=2.0, taille=1.0, marche=0.4, na=120, nt=40)
    R = roche.peinture(graine=2.0, taille=1.0)

    def paroi(Q):
        m, vert = roche.chapeau(Q, L, H, z=-0.4)
        col = R(Q) * (1 - m[:, None]) + vert * m[:, None]
        dans = (np.abs(Q[:, 0]) < 0.62) & (Q[:, 1] < 1.2) & (Q[:, 2] < 0)
        return np.where(dans[:, None], col * np.clip(1 + Q[:, 2:3] / 0.6, 0.12, 1), col)          # le bord s'enfonce dans le noir
    o.coque('roche', None, P, F, paroi)
    for k, (x, z, rx, ry, rz) in enumerate(((-1.35, 0.35, 0.36, 0.28, 0.32), (-2.2, 0.15, 0.5, 0.42, 0.45), (1.55, 0.35, 0.4, 0.32, 0.34),
                                            (2.5, 0.0, 0.48, 0.4, 0.42), (1.05, 0.6, 0.15, 0.11, 0.14), (-0.95, 0.65, 0.13, 0.1, 0.12))):
        v, f = roche.rocher(V(x, ry * 0.55, z), V(rx, ry, rz), graine=5.0 + k, tours=18, rangs=10)
        o.coque(f'bloc{k}', None, v, f, roche.peinture(graine=5.0 + k, taille=0.6))
    for i, x in enumerate((-0.35, -0.05, 0.3)):
        o.forme(C(f'racine{i}', None, V(x, 1.16, 0.08), V(x + 0.05 * (i - 1), 0.86 - 0.1 * i, 0.14), 0.025, 0.012, couleur=K['racine']))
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

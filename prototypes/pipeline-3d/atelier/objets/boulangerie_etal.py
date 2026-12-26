# Décor de la boulangerie : l'étal devant la vitrine, une table à nappe à carreaux avec des paniers de
# pains et de brioches, une ardoise à pictogrammes (une baguette, un croissant, dessinés à la craie,
# aucun mot), deux sacs de farine et un bidon de lait. Origine au sol, au milieu de la table ; face à +z.
import numpy as np

from fabrique.base import Bo, C, Cy, E, T, V, Rx, Ry
from fabrique.ouvrage import Objet
from objets._quai import lattes

H = 0.62


def decrire():
    o = Objet('boulangerie_etal', 'L\'étal de la boulangerie', image=512, mode='assemble', lisse=False)
    K = o.couleurs(bois='#9A6B40', joint='#6E4B2F', nappe='#F7EFE0', carreau='#D8343C', osier='#C99466', osier2='#9A6B40',
                   pain='#D9964A', croute='#B8702F', brioche='#E8B04E', ardoise='#2E3A38', craie='#F4F0E6', sac='#E8DCC0',
                   couture='#B9A887', farine='#FFFFFF', bidon='#B8BEC6', bleu='#3E7DB8')

    def nappe(P):
        col = np.tile(K['nappe'], (len(P), 1))
        a = ((P[:, 0] / 0.06) % 2 < 1) ^ ((np.where(P[:, 1] > H - 0.01, P[:, 2], P[:, 1]) / 0.06) % 2 < 1)
        col[a] = K['carreau']
        return col
    o.forme(Bo('table', None, V(0, H - 0.12, 0), V(0.5, 0.12, 0.25), paint=nappe))
    for i, (x, z) in enumerate(((-0.45, -0.2), (0.45, -0.2), (-0.45, 0.2), (0.45, 0.2))):
        o.forme(Bo(f'pied{i}', None, V(x, (H - 0.24) / 2, z), V(0.02, (H - 0.24) / 2, 0.02), couleur=K['bois']))
    # Trois paniers : boules, brioches, petits pains.
    for i, x in enumerate((-0.3, 0.0, 0.3)):
        o.forme(Cy(f'panier{i}', None, V(x, H, 0), V(x, H + 0.07, 0), 0.12, 0.14, paint=lattes(K['osier'], K['osier2'], 1, 0.025, part=0.25), cotes=12))
        for k in range(4 if i != 1 else 3):
            a = k / 4 * 2 * np.pi + i
            p = V(x + 0.055 * np.cos(a), H + 0.09, 0.055 * np.sin(a))
            if i == 1:
                o.forme(E(f'brioche{k}', None, p, V(0.05, 0.045, 0.05), couleur=K['brioche'], maille=0.35))
                o.forme(E(f'tete{k}', None, p + V(0, 0.045, 0), V(0.025, 0.022, 0.025), couleur=K['brioche'], maille=0.3))
            else:
                o.forme(E(f'pain{i}{k}', None, p, V(0.055, 0.04, 0.045), couleur=K['pain'] if (k + i) % 2 else K['croute'], maille=0.35))
    # Des baguettes couchées en travers, au bord.
    for k in range(3):
        o.forme(C(f'baguette{k}', None, V(-0.42, H + 0.02 + k * 0.03, 0.17 - k * 0.02), V(0.42, H + 0.02 + k * 0.03, 0.2), 0.022, couleur=K['pain'], maille=0.3))

    # L'ardoise sur chevalet, à droite de la table.
    ax = 0.85

    def ardoise(P):
        col = np.tile(K['ardoise'], (len(P), 1))
        u, v = P[:, 0] - ax, P[:, 1] - 0.62
        bag = (np.abs(v - 0.12) < 0.025) & (np.abs(u) < 0.14)
        col[bag & ((np.abs(v - 0.12) > 0.017) | ((((u + 0.14) / 0.06) % 1) < 0.18))] = K['craie']
        cr = np.hypot(u, v + 0.08)
        col[(np.abs(cr - 0.07) < 0.008) & (v + 0.08 > -0.02)] = K['craie']
        col[(np.abs(cr - 0.04) < 0.008) & (v + 0.08 > 0.0)] = K['craie']
        col[(np.abs(np.abs(u) - 0.2) < 0.012) | (np.abs(np.abs(v) - 0.3) < 0.012)] = K['osier']
        return col
    o.forme(Bo('ardoise', None, V(ax, 0.62, 0.05), V(0.21, 0.31, 0.012), R=Rx(-0.15), paint=ardoise))
    for i, (dx, dz) in enumerate(((-0.17, 0.12), (0.17, 0.12), (-0.17, -0.12), (0.17, -0.12))):
        o.forme(Cy(f'jambe{i}', None, V(ax + dx, 0, dz), V(ax + dx, 0.95, 0.0), 0.014, couleur=K['bois'], cotes=6))

    # Deux sacs de farine et un bidon de lait, à gauche.
    for i, (x, z, h) in enumerate(((-0.78, -0.05, 0.22), (-0.95, 0.14, 0.18))):
        def sac(P, x=x, h=h):
            col = np.tile(K['sac'], (len(P), 1))
            col[np.abs(P[:, 1] - h * 0.9) < 0.012] = K['couture']
            col[(np.abs(P[:, 1] - h * 0.55) < 0.03) & (np.abs(P[:, 0] - x) < 0.06)] = K['bleu']
            return col
        o.forme(E(f'sac{i}', None, V(x, h * 0.5, z), V(0.14, h * 0.55, 0.11), paint=sac, maille=0.35))
        o.forme(E(f'sac_haut{i}', None, V(x, h * 1.05, z), V(0.06, 0.04, 0.05), couleur=K['sac'], maille=0.3))
    o.forme(E('farine', None, V(-0.7, 0.002, 0.2), V(0.1, 0.004, 0.07), couleur=K['farine'], maille=0.3))
    o.forme(Cy('bidon', None, V(-0.62, 0, -0.22), V(-0.62, 0.26, -0.22), 0.08, couleur=K['bidon'], cotes=12))
    o.forme(Cy('bidon_col', None, V(-0.62, 0.26, -0.22), V(-0.62, 0.33, -0.22), 0.08, 0.04, couleur=K['bidon'], cotes=12))
    o.forme(T('bidon_anse', None, V(-0.62, 0.36, -0.22), 0.04, 0.006, R=Rx(np.pi / 2), couleur=K['bidon'], maille=0.4))
    return o

# La bouche des grottes (lot RG) : une façade de grosses roches au flanc de la colline, autour d'une ouverture en
# arc ; derrière l'ouverture, une gorge noire (on ne voit pas le fond : « une bouche noire »). Des racines pendent du
# haut, de la mousse sur le dessus des roches, un vieux linteau de bois calé par les anciens. Le crochet de la corde-guide
# et la cloche sont des objets à part (grottes_crochet, grottes_cloche).
# Origine : au milieu du seuil de l'ouverture (y = 0, le sol de la terrasse) ; on regarde la bouche depuis +z.
# Zone « entree » : l'ouverture, pour entrer (navigation). Place « plume » : devant, là où elle hésite.
import numpy as np

from fabrique.base import Bo, C, Cy, E, V, Rx, Rz
from fabrique.ouvrage import Objet
from objets._grottes import BOUCHE_H, BOUCHE_L, roche, roche_douce


def decrire(doux=False):
    o = Objet('grottes_bouche' + ('_doux' if doux else ''), 'La bouche des grottes', image=1024, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(roche='#8E877B', clair='#A59E90', sombre='#6B655B', mousse='#5E7F3E', noir='#07060A', gorge='#16131A',
                   racine='#5A4430', bois='#6B5236', bois2='#4E3B27', terre='#6E5A42')
    R = roche_douce(0.0, 3.2, haut_mousse=lambda x, z: 2.3 + 0.5 * np.cos(x * 0.6)) if doux else roche(K['roche'], K['clair'], K['sombre'], K['mousse'], lambda x, z: 2.2 + 0.6 * np.cos(x * 0.6))
    l, h = BOUCHE_L / 2, BOUCHE_H
    g = np.random.default_rng(7)
    # La gorge : un creux noir derrière l'ouverture (deux œufs sombres en enfilade : la galerie qui s'enfonce).
    o.forme(E('gorge', None, V(0, h * 0.5, -0.75), V(l * 1.15, h * 0.62, 0.7), couleur=K['gorge'], maille=0.4))
    o.forme(E('fond', None, V(0.1, h * 0.45, -1.4), V(l * 0.9, h * 0.5, 0.5), couleur=K['noir'], maille=0.4))
    o.forme(Bo('sol_gorge', None, V(0, -0.02, -0.6), V(l * 0.95, 0.03, 0.75), couleur=K['noir']))
    # Les montants : des blocs empilés de part et d'autre, puis l'arc de roches au-dessus.
    n = 0
    for s in (-1, 1):
        y = 0.0
        while y < h * 0.8:
            r = g.uniform(0.32, 0.45)
            o.forme(E(f'montant{n}', None, V(s * (l + r * 0.72 + g.uniform(-0.04, 0.06)), y + r * 0.55, g.uniform(-0.15, 0.1)),
                      V(r * g.uniform(0.95, 1.25), r * 0.62, r * g.uniform(0.8, 1.05)), paint=R, maille=0.35))
            y += r * 0.95
            n += 1
    for k in range(9):
        a = np.pi * (0.06 + 0.88 * k / 8)
        r = g.uniform(0.34, 0.46)
        x, y = -np.cos(a) * (l + 0.22), h * 0.72 + np.sin(a) * (h * 0.38 + 0.2)
        o.forme(E(f'arc{k}', None, V(x, y + r * 0.25, g.uniform(-0.2, 0.05)), V(r * 1.15, r * 0.75, r), R=Rz(a - np.pi / 2), paint=R, maille=0.35))
    # La masse de la colline autour : de grands rochers qui se fondent dans la pente (le terrain de la page est derrière).
    for k, (x, y, rx, ry) in enumerate(((-2.3, 0.6, 1.0, 0.8), (2.35, 0.5, 1.1, 0.7), (-1.9, 1.8, 1.2, 0.9), (2.0, 1.7, 1.1, 0.9),
                                         (0.0, 2.75, 1.7, 0.7), (-3.2, 1.4, 0.9, 1.0), (3.2, 1.2, 0.9, 0.9))):
        o.forme(E(f'masse{k}', None, V(x, y, -0.55), V(rx, ry, 0.75), paint=R, maille=0.4))
    # Le vieux linteau de bois, calé par les anciens, et deux étais.
    o.forme(Bo('linteau', None, V(0, h - 0.02, 0.12), V(l + 0.18, 0.07, 0.08), R=Rz(0.03), couleur=K['bois']))
    for s in (-1, 1):
        o.forme(Bo(f'etai{s}', None, V(s * (l - 0.05), (h - 0.08) / 2, 0.16), V(0.055, (h - 0.08) / 2, 0.055), R=Rz(s * 0.04), couleur=K['bois2']))
    # Des racines qui pendent du haut, devant l'ouverture (fines, elles ne bouchent pas le passage).
    for k in range(7):
        x = g.uniform(-l * 0.9, l * 0.9)
        lg = g.uniform(0.25, 0.55)
        o.forme(C(f'racine{k}', None, V(x, h + 0.08, 0.2), V(x + g.uniform(-0.08, 0.08), h + 0.08 - lg, 0.22), 0.012, 0.006, couleur=K['racine']))
    # Le seuil : des pierres plates à demi enterrées, un peu de terre.
    for k in range(6):
        x = -l + 0.15 + k * (2 * l - 0.3) / 5
        o.forme(E(f'seuil{k}', None, V(x, 0.0, 0.25 + g.uniform(-0.06, 0.06)), V(0.18, 0.035, 0.14), paint=R, maille=0.3))
    o.forme(E('terre', None, V(0, -0.02, 0.6), V(l + 0.6, 0.04, 0.5), couleur=K['terre'], maille=0.4))
    # Le lierre : des feuilles sombres qui tombent du haut de l'arc et s'accrochent aux montants.
    feuille, feuille2 = ('#5E7F45', '#6C8C4E') if doux else ('#3E6B34', '#4F7E3C')
    for k in range(70):
        s = -1 if k % 2 else 1
        u = g.uniform(0, 1)
        x = s * (l * 0.55 + u * 1.2) + g.uniform(-0.1, 0.1)
        y = h + 0.75 - u * (h + 0.55) * g.uniform(0.6, 1.0)
        z = 0.25 - 0.15 * u + g.uniform(-0.05, 0.05)
        if abs(x) < l + 0.05 and y < h + 0.05:
            continue
        o.forme(E(f'lierre{k}', None, V(x, max(0.1, y), z), V(0.07, 0.05, 0.02), R=Rz(g.uniform(-0.8, 0.8)), couleur=feuille if k % 3 else feuille2, maille=0.25))
    for k in range(8):
        x = g.uniform(-l - 0.6, l + 0.6)
        o.forme(C(f'liane{k}', None, V(x, h + 0.55, 0.22), V(x + g.uniform(-0.1, 0.1), h + 0.05 - g.uniform(0, 0.4), 0.3), 0.008, couleur='#4A5E2C'))
    o.zone('entree', (0, h * 0.45, -0.1), (l * 0.85, h * 0.45, 0.2))
    o.place('plume', (0.15, 1.15), np.pi)
    o.place('mamie', (-0.25, -0.2), 0.0)
    o.info['bouche'] = dict(largeur=BOUCHE_L, hauteur=BOUCHE_H)
    return o

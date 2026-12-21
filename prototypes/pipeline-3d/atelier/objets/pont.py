# Le pont du moulin (lot PC) : ce qui reste quand la crue a emporté le milieu. Deux culées de pierre sur les
# berges, deux piles de pierre dans la rivière (avant-bec vers l'amont, -z), les deux travées de rive avec
# leur plancher, leurs garde-corps et la voie du petit train, et les deux longerons du milieu, restés sur les
# piles. Le milieu (5 planches, la voie, les garde-corps neufs) est fait à part : pont_planche, pont_repare ;
# ce que la crue a laissé pendre : pont_casse. Un seul pont pour le train et les piétons (décidé le 21/12).
# Origine au milieu du pont, au niveau des berges (y = 0) ; le pont va le long de x (ouest -x, est +x).
import numpy as np

from fabrique.base import Bo, Cy, V
from fabrique.ouvrage import Objet
from objets.riviere_berges import BORD, EAU, FOND

DESSUS = 0.10                       # dessus du plancher
EP = 0.06                           # épaisseur des planches
LONGERON = 0.24                     # hauteur des longerons, sous le plancher
PILE_X, PILE_DX = 1.75, 0.35        # axe et demi-épaisseur d'une pile
LARGE = 1.0                         # demi-largeur du tablier
RAIL_Z, RAIL_H = 0.3, 0.06          # demi-écartement des rails (voie de 60 cm), hauteur d'un rail
GARDE_H = 0.72                      # main courante
CULEE_X = BORD + FOND + 0.85        # nu de la culée, côté rivière (au pied de la pente, un peu au-dessus de l'eau)
SLOT = 2 * PILE_X / 5               # un emplacement de planche, au milieu


def pierres(fond, joint, mousse=None, h=0.22, l=0.38):
    def f(P):
        col = np.tile(fond, (len(P), 1))
        grain = (np.sin(P[:, 0] * 31 + P[:, 2] * 17) * np.sin(P[:, 1] * 29)) * 0.05
        col = col * (1 + grain[:, None])
        rang = np.floor(P[:, 1] / h)
        u = (P[:, 0] + P[:, 2]) / l + (rang % 2) * 0.5
        col[((P[:, 1] / h) % 1 < 0.08) | (u % 1 < 0.04)] = joint
        if mousse is not None:
            col[(P[:, 1] < EAU + 0.25 + 0.12 * np.sin(P[:, 0] * 7 + P[:, 2] * 5)) & (((P[:, 0] + P[:, 2]) * 4) % 1 < 0.6)] = mousse
        return col
    return f


def lattes_x(bois, joint, pas=0.2):
    def f(P):
        col = np.tile(bois, (len(P), 1))
        col[((P[:, 0] / pas) % 1) < 0.07] = joint
        col[P[:, 1] < DESSUS - EP + 0.01] = joint
        return col
    return f


def garde_corps(o, n, x0, x1, K, couleur):
    """Poteaux tous les mètres environ, main courante et lisse basse, des deux côtés, de x0 à x1."""
    nb = max(1, int(round(abs(x1 - x0) / 1.0)))
    for s in (-1, 1):
        z = s * (LARGE - 0.05)
        for k in range(nb + 1):
            x = x0 + (x1 - x0) * k / nb
            o.forme(Bo(f'{n}_poteau{s}_{k}', None, V(x, DESSUS + GARDE_H / 2, z), V(0.04, GARDE_H / 2, 0.04), couleur=couleur))
        o.forme(Bo(f'{n}_main{s}', None, V((x0 + x1) / 2, DESSUS + GARDE_H, z), V(abs(x1 - x0) / 2 + 0.05, 0.035, 0.05), couleur=couleur))
        o.forme(Bo(f'{n}_lisse{s}', None, V((x0 + x1) / 2, DESSUS + GARDE_H * 0.45, z), V(abs(x1 - x0) / 2, 0.025, 0.03), couleur=couleur * 0.92))


def decrire():
    o = Objet('pont', 'Le pont du moulin (ce qui reste)', image=2048, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(pierre='#B9AE9A', joint='#857B6C', mousse='#6F8A55', bois='#9C774E', joint_bois='#6B4E33',
                   longeron='#6E4B2F', rail='#5C6066', patin='#3E4146', garde='#8A6844', eclisse='#2F3236')
    pier = pierres(K['pierre'], K['joint'], K['mousse'])
    haut = -LONGERON + DESSUS - EP                        # dessus des piles et des culées : sous les longerons
    for s in (-1, 1):
        # La culée : un massif de pierre dans la berge, sa face côté rivière bien visible.
        cl = (BORD + 0.4 - CULEE_X) / 2
        o.forme(Bo(f'culee{s}', None, V(s * (CULEE_X + cl), (haut + FOND) / 2, 0), V(cl, (haut - FOND) / 2, LARGE + 0.35), paint=pier))
        o.forme(Bo(f'culee_chaperon{s}', None, V(s * (CULEE_X + cl), haut + 0.03, 0), V(cl + 0.06, 0.04, LARGE + 0.4), couleur=K['pierre'] * 1.05))
        # La pile, avec son avant-bec (vers l'amont) et son arrière-bec : des boîtes tournées d'un huitième de tour.
        x = s * PILE_X
        o.forme(Bo(f'pile{s}', None, V(x, (haut + FOND) / 2, 0), V(PILE_DX, (haut - FOND) / 2, LARGE + 0.15), paint=pier))
        q = np.pi / 4
        Ry = np.array([[np.cos(q), 0, np.sin(q)], [0, 1, 0], [-np.sin(q), 0, np.cos(q)]])
        for bz in (-1, 1):
            o.forme(Bo(f'bec{s}{bz}', None, V(x, (haut + FOND) / 2 - 0.02, bz * (LARGE + 0.15)), V(PILE_DX / np.sqrt(2) * 1.4, (haut - FOND) / 2 - 0.02, PILE_DX / np.sqrt(2) * 1.4), R=Ry, paint=pier))
        o.forme(Bo(f'pile_chaperon{s}', None, V(x, haut + 0.03, 0), V(PILE_DX + 0.06, 0.04, LARGE + 0.2), couleur=K['pierre'] * 1.05))
        # La travée de rive : longerons, plancher, rails, garde-corps.
        xa, xb = s * PILE_X, s * (BORD + 0.15)
        cx, dx = (xa + xb) / 2, abs(xb - xa) / 2
        for z in (-0.62, 0.62):
            o.forme(Bo(f'longeron{s}{z}', None, V(cx, DESSUS - EP - LONGERON / 2, z), V(dx, LONGERON / 2, 0.09), couleur=K['longeron']))
        # Les contrefiches : en V sous chaque longeron, de la pile et de la culée vers le milieu de la travée.
        xm = s * (PILE_X + PILE_DX + CULEE_X) / 2
        for z in (-0.62, 0.62):
            for k, x0 in enumerate((s * (PILE_X + PILE_DX), s * CULEE_X)):
                o.forme(Cy(f'contrefiche{s}{z}{k}', None, V(x0, haut - 1.1, z), V(xm, DESSUS - EP - LONGERON + 0.02, z), 0.06, couleur=K['longeron'], cotes=8))
        lx0 = s * (PILE_X + 0.02)
        o.forme(Bo(f'plancher{s}', None, V((lx0 + xb) / 2, DESSUS - EP / 2, 0), V(abs(xb - lx0) / 2, EP / 2, LARGE), paint=lattes_x(K['bois'], K['joint_bois'])))
        for z in (-RAIL_Z, RAIL_Z):
            o.forme(Bo(f'rail{s}{z}', None, V((lx0 + xb) / 2, DESSUS + RAIL_H / 2, z), V(abs(xb - lx0) / 2, RAIL_H / 2, 0.022), couleur=K['rail']))
            o.forme(Bo(f'patin{s}{z}', None, V((lx0 + xb) / 2, DESSUS + 0.008, z), V(abs(xb - lx0) / 2, 0.008, 0.04), couleur=K['patin']))
        garde_corps(o, f'garde{s}', lx0, xb, K, K['garde'])
        # Les longerons du milieu, restés sur les piles (on y posera les cinq planches).
    for z in (-0.62, 0.62):
        o.forme(Bo(f'longeron_milieu{z}', None, V(0, DESSUS - EP - LONGERON / 2, z), V(PILE_X + PILE_DX * 0.7, LONGERON / 2, 0.09), couleur=K['longeron']))
    # Les cinq emplacements, d'ouest en est (repère du pont) : où se pose chaque planche (son milieu, en bas).
    o.info['emplacements'] = [[round(-PILE_X + SLOT * (i + 0.5), 4), DESSUS - EP, 0.0] for i in range(5)]
    for i, (x, y, z) in enumerate(o.info['emplacements']):
        o.zone(f'emplacement{i + 1}', (x, DESSUS + 0.02, 0), (SLOT / 2 - 0.02, 0.05, LARGE - 0.05))
    o.appui('tablier', hauteur=DESSUS, largeur=2 * (CULEE_X + 0.5), profondeur=2 * LARGE)
    return o

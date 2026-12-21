# Le pont du moulin (lot PC) : ce qui reste quand la crue a emporté le milieu. Un seul pont pour le train et les
# piétons (décidé le 21/12) : côté amont (-z), le tablier de la voie du petit train ; côté aval (+z, vers qui
# regarde), le PASSAGE DES PIÉTONS, surélevé de 25 cm, séparé de la voie par une petite barrière (Jérémie,
# 21/12 13 h 21 : « on ne voit pas le passage piéton, surélève-le, petite barrière ; il doit mener à un chemin »).
# Deux culées de pierre dans les berges, deux piles de pierre dans la rivière (avant-bec vers l'amont), les deux
# travées de rive complètes, et sous le milieu les longerons restés sur les piles. Le milieu est fait à part :
# pont_planche (les cinq planches du passage, posées d'ouest en est), pont_repare (la voie remise, son tablier,
# les barrières neuves), pont_casse (ce que la crue a laissé pendre).
# Origine au milieu du pont, au niveau des berges (y = 0) ; le pont va le long de x (ouest -x, est +x).
import numpy as np

from fabrique.base import Bo, Cy, V
from fabrique.ouvrage import Objet
from objets._riviere import BORD, EAU, FOND

DESSUS = 0.10                       # dessus du tablier de la voie
EP = 0.06                           # épaisseur des planches
LONGERON = 0.24                     # hauteur des longerons
PILE_X, PILE_DX = 1.75, 0.35        # axe et demi-épaisseur d'une pile
VOIE_Z = -0.45                      # axe de la voie
RAIL_Z, RAIL_H = 0.3, 0.06          # demi-écartement des rails (voie de 60 cm), hauteur d'un rail
VOIE0, VOIE1 = -1.2, 0.3            # le tablier de la voie, en z
PASSE0, PASSE1 = 0.36, 1.36         # le passage des piétons, en z
PASSE_H = DESSUS + 0.25             # dessus du passage (25 cm au-dessus de la voie)
BARRIERE_H = 0.42                   # la petite barrière entre la voie et le passage
GARDE_H = 0.72                      # les garde-corps extérieurs
LONGERONS = (-1.05, 0.15, 0.55, 1.2)
CULEE_X = BORD + FOND + 0.85        # nu de la culée, côté rivière
SLOT = 0.2                          # un emplacement de planche (21/12, lot PF : des planches que Plume porte seule,
                                    # 0,96 m en travers du passage, 19 cm de large ; d'abord 0,7 m de large)
TROU = 5 * SLOT / 2                 # le trou du passage : les cinq planches emportées, au milieu ; le reste du passage
                                    # du milieu a tenu (Plume y marche pour aller poser)
DEMI_Z = (PASSE1 - VOIE0) / 2 + 0.25
RAMPE, RAMPE_BAS = 0.5, 0.27        # la pente au bout du passage, côté berge (longueur en x, hauteur au pied)
MILIEU_Z = (PASSE1 + VOIE0) / 2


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


def lattes_x(bois, joint, pas=0.2, bas=0.0):
    def f(P):
        col = np.tile(bois, (len(P), 1))
        col[((P[:, 0] / pas) % 1) < 0.07] = joint
        col[P[:, 1] < bas + 0.01] = joint
        return col
    return f


def barriere(o, n, x0, x1, z, y0, h, couleur, pas=1.0, epais=0.04):
    """Poteaux tous les `pas` mètres environ, main courante en haut, lisse au milieu, de x0 à x1 en z."""
    nb = max(1, int(round(abs(x1 - x0) / pas)))
    for k in range(nb + 1):
        x = x0 + (x1 - x0) * k / nb
        o.forme(Bo(f'{n}_poteau{k}', None, V(x, y0 + h / 2, z), V(epais, h / 2, epais), couleur=couleur))
    o.forme(Bo(f'{n}_main', None, V((x0 + x1) / 2, y0 + h, z), V(abs(x1 - x0) / 2 + 0.04, 0.03, epais + 0.01), couleur=couleur))
    o.forme(Bo(f'{n}_lisse', None, V((x0 + x1) / 2, y0 + h * 0.5, z), V(abs(x1 - x0) / 2, 0.022, epais * 0.7), couleur=couleur * 0.92))


def voie(o, n, x0, x1, K):
    """Le tablier de la voie (planches en travers) et ses deux rails, de x0 à x1."""
    cx, dx = (x0 + x1) / 2, abs(x1 - x0) / 2
    o.forme(Bo(f'{n}_tablier', None, V(cx, DESSUS - EP / 2, (VOIE0 + VOIE1) / 2), V(dx, EP / 2, (VOIE1 - VOIE0) / 2), paint=lattes_x(K['bois'], K['joint_bois'], bas=DESSUS - EP)))
    for z in (VOIE_Z - RAIL_Z, VOIE_Z + RAIL_Z):
        o.forme(Bo(f'{n}_rail{z}', None, V(cx, DESSUS + RAIL_H / 2, z), V(dx, RAIL_H / 2, 0.022), couleur=K['rail']))
        o.forme(Bo(f'{n}_patin{z}', None, V(cx, DESSUS + 0.008, z), V(dx, 0.008, 0.04), couleur=K['patin']))


def passage(o, n, x0, x1, K):
    """Le plancher du passage des piétons (planches en travers, plus claires), sur sa bordure surélevée."""
    cx, dx = (x0 + x1) / 2, abs(x1 - x0) / 2
    o.forme(Bo(f'{n}_plancher', None, V(cx, PASSE_H - EP / 2, (PASSE0 + PASSE1) / 2), V(dx, EP / 2, (PASSE1 - PASSE0) / 2), paint=lattes_x(K['passe'], K['joint_bois'], pas=0.16, bas=PASSE_H - EP)))
    o.forme(Bo(f'{n}_bordure', None, V(cx, (PASSE_H - EP + DESSUS - EP) / 2, PASSE0 + 0.04), V(dx, (PASSE_H - DESSUS) / 2, 0.04), couleur=K['longeron']))


def decrire():
    o = Objet('pont', 'Le pont du moulin (ce qui reste)', image=2048, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(pierre='#B9AE9A', joint='#857B6C', mousse='#6F8A55', bois='#9C774E', passe='#B38A5C', joint_bois='#6B4E33',
                   longeron='#6E4B2F', rail='#5C6066', patin='#3E4146', garde='#8A6844')
    pier = pierres(K['pierre'], K['joint'], K['mousse'])
    haut = DESSUS - EP - LONGERON                       # dessus des piles et des culées : sous les longerons
    for s in (-1, 1):
        # La culée : un massif de pierre dans la berge, sa face côté rivière bien visible.
        cl = (BORD + 0.4 - CULEE_X) / 2
        o.forme(Bo(f'culee{s}', None, V(s * (CULEE_X + cl), (haut + FOND) / 2, MILIEU_Z), V(cl, (haut - FOND) / 2, DEMI_Z + 0.1), paint=pier))
        o.forme(Bo(f'culee_chaperon{s}', None, V(s * (CULEE_X + cl), haut + 0.03, MILIEU_Z), V(cl + 0.06, 0.04, DEMI_Z + 0.15), couleur=K['pierre'] * 1.05))
        # La pile, avec son avant-bec (vers l'amont) et son arrière-bec : des boîtes tournées d'un huitième de tour.
        x = s * PILE_X
        o.forme(Bo(f'pile{s}', None, V(x, (haut + FOND) / 2, MILIEU_Z), V(PILE_DX, (haut - FOND) / 2, DEMI_Z), paint=pier))
        q = np.pi / 4
        Ry = np.array([[np.cos(q), 0, np.sin(q)], [0, 1, 0], [-np.sin(q), 0, np.cos(q)]])
        for bz in (-1, 1):
            o.forme(Bo(f'bec{s}{bz}', None, V(x, (haut + FOND) / 2 - 0.02, MILIEU_Z + bz * DEMI_Z), V(PILE_DX * 0.99, (haut - FOND) / 2 - 0.02, PILE_DX * 0.99), R=Ry, paint=pier))
        o.forme(Bo(f'pile_chaperon{s}', None, V(x, haut + 0.03, MILIEU_Z), V(PILE_DX + 0.06, 0.04, DEMI_Z + 0.05), couleur=K['pierre'] * 1.05))
        # La travée de rive : longerons et contrefiches, la voie, le passage, les barrières.
        xa, xb = s * PILE_X, s * (BORD + 0.15)
        cx, dx = (xa + xb) / 2, abs(xb - xa) / 2
        xm = s * (PILE_X + PILE_DX + CULEE_X) / 2
        for z in LONGERONS:
            o.forme(Bo(f'longeron{s}{z}', None, V(cx, DESSUS - EP - LONGERON / 2, z), V(dx, LONGERON / 2, 0.08), couleur=K['longeron']))
            if z in (LONGERONS[0], LONGERONS[-1]):
                for k, x0 in enumerate((s * (PILE_X + PILE_DX), s * CULEE_X)):
                    o.forme(Cy(f'contrefiche{s}{z}{k}', None, V(x0, haut - 1.1, z), V(xm, DESSUS - EP - LONGERON + 0.02, z), 0.06, couleur=K['longeron'], cotes=8))
        lx0 = s * (PILE_X + 0.02)
        voie(o, f'voie{s}', lx0, xb, K)
        passage(o, f'passe{s}', lx0, xb, K)
        barriere(o, f'garde_amont{s}', lx0, xb, VOIE0 + 0.04, DESSUS, GARDE_H, K['garde'])
        barriere(o, f'barriere{s}', lx0, xb, PASSE0 + 0.04, PASSE_H, BARRIERE_H, K['garde'], pas=0.8, epais=0.03)
        barriere(o, f'garde_aval{s}', lx0, xb, PASSE1 - 0.04, PASSE_H, GARDE_H, K['garde'])
        # La pente du passage surélevé, au bout côté berge (Jérémie, 21/12 : « pas de pente pour y monter ou
        # descendre, ou des marches ») : une rampe de planches du passage jusqu'au chemin (le terrain de la page y
        # est à ~0,28 m, avec un creux au pied de la culée qu'elle recouvre), sur un massif de terre et de pierre.
        x0r, x1r = s * (BORD + 0.15), s * (BORD + 0.15 + RAMPE)
        q = -s * np.arctan2(PASSE_H - RAMPE_BAS, RAMPE)
        Rz = np.array([[np.cos(q), -np.sin(q), 0], [np.sin(q), np.cos(q), 0], [0, 0, 1]])
        L = np.hypot(RAMPE, PASSE_H - RAMPE_BAS) / 2
        o.forme(Bo(f'rampe{s}', None, V((x0r + x1r) / 2, (PASSE_H + RAMPE_BAS) / 2 - EP / 2, (PASSE0 + PASSE1) / 2), V(L, EP / 2, (PASSE1 - PASSE0) / 2 - 0.02), R=Rz,
                   paint=lattes_x(K['passe'] * 0.96, K['joint_bois'], pas=0.16, bas=-1)))
        o.forme(Bo(f'rampe_pied{s}', None, V((x0r + x1r) / 2, (RAMPE_BAS - 0.4) / 2, (PASSE0 + PASSE1) / 2), V(RAMPE / 2, (RAMPE_BAS + 0.4) / 2 - EP, (PASSE1 - PASSE0) / 2 - 0.05), paint=pier))
    # Les longerons du milieu, restés sur les piles : on y pose les planches du passage et le tablier de la voie.
    for z in LONGERONS:
        o.forme(Bo(f'longeron_milieu{z}', None, V(0, DESSUS - EP - LONGERON / 2 + (PASSE_H - DESSUS if z > PASSE0 else 0), z), V(PILE_X + PILE_DX * 0.7, LONGERON / 2, 0.08), couleur=K['longeron']))
    # Le passage du milieu a tenu, sauf le trou des cinq planches : planches et bordure de part et d'autre.
    for s in (-1, 1):
        passage(o, f'passe_milieu{s}', s * TROU, s * (PILE_X + 0.02), K)
    # Les cinq emplacements des planches du passage, d'ouest en est (repère du pont : milieu du dessous de la planche).
    # Chacun est une prise « place » (poser.ts, porter.ts) : la planche s'y pose en travers du passage (long = z).
    o.info['emplacements'] = [[round(-TROU + SLOT * (i + 0.5), 4), round(PASSE_H - EP, 4), (PASSE0 + PASSE1) / 2] for i in range(5)]
    for i, (x, y, z) in enumerate(o.info['emplacements']):
        o.zone(f'emplacement{i + 1}', (x, PASSE_H + 0.02, z), (SLOT / 2 - 0.02, 0.05, (PASSE1 - PASSE0) / 2 - 0.03))
        o.prise(f'place.{i}', 'place', centre=[x, y, z], long=[0, 0, 1], largeur=SLOT - 0.012)
    o.appui('passage', hauteur=PASSE_H, largeur=2 * (BORD + 0.15), profondeur=PASSE1 - PASSE0, centre=(0, (PASSE0 + PASSE1) / 2))
    return o

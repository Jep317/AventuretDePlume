# Le petit train : une petite locomotive à vapeur et une voiture ouverte, à l'échelle des habitants (Plume 0,9 m,
# Barnabé 1,3 m), voie de 60 cm. Il va vers +x. Origine au milieu de la loco, au niveau du dessus des rails ; la voiture
# suit derrière (-x). Redessiné le 23/12 (Jérémie : « Tu peux améliorer le design du train ») : la locomotive, les roues, le
# toit bombé et les couleurs d'ici servent aussi à train_loco et train_wagon.
# Accroches : « cheminee » (la fumée), « purge.g/d » (la vapeur des cylindres), « roue.* » (le centre de chaque roue ; sa
# hauteur est son rayon) et « motrice.* » (celles que la bielle relie) : src/train-vif.ts y fait tourner les rayons.
import numpy as np

from fabrique.base import Bo, Cy, E, Prisme, Rx, T, V
from fabrique.ouvrage import Objet
from objets.pont import RAIL_Z

ROUE_Z = RAIL_Z + 0.03
AXE_Z = Rx(np.pi / 2)                  # un anneau debout, face à ±z
AXE_X = np.array([[0.0, 1.0, 0.0], [1.0, 0.0, 0.0], [0.0, 0.0, -1.0]])   # un anneau debout, face à ±x


def couleurs(o):
    return o.couleurs(chaudiere='#2F7A62', chaudiere_f='#235B4A', filet='#E8BC45', cabine='#2F7A62', toit='#B8432F', toit_f='#9C3626',
                      chassis='#2A2C30', acier='#8D949B', roue='#C9402F', roue_f='#8E2C20', laiton='#E8BC45', laiton_f='#C6922B',
                      fenetre='#BFDDEB', reflet='#EAF5FA', bois='#C98F55', banc='#8A5A35', charbon='#26282B', lanterne='#FFE9A6',
                      caisse='#C9503A', caisse_f='#A9402D', creme='#F8ECD2', creme_f='#DFCBA4', rideau='#E9A9A0')


def roue(o, n, x, z, r, K, motrice=False):
    """Une roue pleine : bandage d'acier, voile rouge sombre en creux, moyeu doré. Les rayons, qui tournent, viennent de la page."""
    s = np.sign(z)
    o.forme(Cy(f'roue{n}', None, V(x, r, z - 0.035 * s), V(x, r, z + 0.012 * s), r * 0.93, couleur=K['roue_f'], cotes=22, doux=True))
    o.forme(T(f'jante{n}', None, V(x, r, z), r * 0.9, r * 0.1 + 0.004, R=AXE_Z, couleur=K['roue'], maille=0.62, doux=True))
    o.forme(Cy(f'moyeu{n}', None, V(x, r, z), V(x, r, z + 0.045 * s), r * 0.2, couleur=K['laiton'], cotes=12, doux=True))
    o.accroche(f'{"motrice" if motrice else "roue"}.{n}', (x, r, z + 0.02 * s))


def toit_bombe(o, nom, x, l, z, y, h, clair, fonce, pas=0.0):
    """Un toit bombé, étiré le long de x : bord droit de 3 cm, puis l'arc."""
    a = np.linspace(0, np.pi, 11)
    profil = [(-z, 0.0), (z, 0.0)] + [(z * np.cos(t), 0.03 + h * np.sin(t)) for t in a]

    def peindre(P):
        col = np.tile(clair, (len(P), 1))
        col[P[:, 1] < y + 0.032] = fonce
        if pas:
            col[(((P[:, 0] - x) / pas + 0.5) % 1) < 0.07] = fonce
        return col
    o.forme(Prisme(nom, None, V(x, y, 0), profil, l, paint=peindre))


def lanterne(o, n, c, K, r=0.045):
    """Une petite lanterne de laiton, sa flamme derrière le verre."""
    c = V(*c)
    o.forme(Cy(f'lant_v{n}', None, c - V(0, r, 0), c + V(0, r, 0), r * 0.8, couleur=K['lanterne'], cotes=10, doux=True))
    o.forme(Cy(f'lant_b{n}', None, c - V(0, r * 1.4, 0), c - V(0, r, 0), r, couleur=K['laiton_f'], cotes=10, doux=True))
    o.forme(Cy(f'lant_h{n}', None, c + V(0, r, 0), c + V(0, r * 1.9, 0), r * 1.1, r * 0.3, couleur=K['laiton_f'], cotes=10, doux=True))


def fenetre(P, col, cx, cy, l, h, K, axe=0, rideau=True):
    """Peint une fenêtre au haut arrondi : cadre doré, vitre et son reflet, un rideau de chaque côté."""
    u, v = P[:, axe] - cx, P[:, 1] - cy
    def dedans(l, h):
        w = np.abs(u) / l
        return (w < 1) & (v > -h) & (v < h - l * 0.55 * (1 - np.sqrt(np.clip(1 - w * w, 0, 1))))
    col[dedans(l + 0.022, h + 0.022)] = K['filet']
    d = dedans(l, h)
    col[d] = K['fenetre']
    col[d & (np.abs(((u + v) / (l + h) + 0.1) % 1 - 0.35) < 0.09)] = K['reflet']
    if rideau:
        col[d & (np.abs(u) > l * (0.45 + 0.4 * np.clip((h * 0.5 - v) / h, 0, 1)))] = K['rideau']
    return col


def locomotive(o, K):
    """La locomotive seule (petit_train, et train_loco pour la page du petit train)."""
    zr = ROUE_Z
    Y, R = 0.90, 0.30                                              # l'axe et le rayon de la chaudière
    o.forme(Bo('chassis', None, V(0, 0.33, 0), V(0.93, 0.09, 0.24), couleur=K['chassis']))
    for z in (-zr, zr):
        s = np.sign(z)
        n = 'g' if z < 0 else 'd'
        roue(o, f'1{n}', -0.09, z, 0.25, K, True)
        roue(o, f'2{n}', 0.45, z, 0.25, K, True)
        roue(o, f'0{n}', -0.66, z, 0.17, K)
        # le cylindre et la tige du piston
        o.forme(Cy(f'cyl{n}', None, V(0.735, 0.35, 0.36 * s), V(0.95, 0.35, 0.36 * s), 0.095, couleur=K['chaudiere'], cotes=18, doux=True))
        for k, x in enumerate((0.735, 0.95)):
            o.forme(Cy(f'cylf{n}{k}', None, V(x - 0.013, 0.35, 0.36 * s), V(x + 0.013, 0.35, 0.36 * s), 0.103, couleur=K['laiton'], cotes=18, doux=True))
        o.accroche(f'purge.{n}', (0.9, 0.26, 0.48 * s))
    # le tablier, liseré d'or, et ses marchepieds
    def tablier(P):
        col = np.tile(K['roue'], (len(P), 1))
        col[P[:, 1] > 0.566] = K['chassis']
        col[(np.abs(P[:, 1] - 0.55) < 0.007)] = K['filet']
        return col
    o.forme(Bo('tablier', None, V(0.03, 0.55, 0), V(0.95, 0.022, 0.45), paint=tablier))
    for s in (-1, 1):
        o.forme(Bo(f'marche{s}', None, V(-0.6, 0.36, 0.42 * s), V(0.12, 0.012, 0.05), couleur=K['laiton_f']))
        for x in (-0.7, -0.5):
            o.forme(Bo(f'marche_p{s}{x}', None, V(x, 0.45, 0.44 * s), V(0.012, 0.09, 0.012), couleur=K['chassis']))
    # la traverse avant, ses tampons, le chasse-pierres
    def traverse(P):
        col = np.tile(K['roue'], (len(P), 1))
        col[(np.abs(np.abs(P[:, 1] - 0.42) - 0.075) < 0.008) | (np.abs(np.abs(P[:, 2]) - 0.42) < 0.008)] = K['filet']
        return col
    o.forme(Bo('traverse', None, V(1.0, 0.42, 0), V(0.03, 0.1, 0.45), paint=traverse))
    for z in (-0.29, 0.29):
        o.forme(Cy(f'tampon{z}', None, V(1.02, 0.43, z), V(1.09, 0.43, z), 0.028, couleur=K['acier'], cotes=12, doux=True))
        o.forme(Cy(f'tampon_f{z}', None, V(1.09, 0.43, z), V(1.11, 0.43, z), 0.062, couleur=K['acier'], cotes=16, doux=True))
    for k in range(-4, 5):
        o.forme(Cy(f'chasse{k}', None, V(1.02, 0.31, k * 0.092), V(1.17 - 0.012 * abs(k), 0.07, k * 0.082), 0.014, couleur=K['laiton_f'] if k % 2 else K['roue'], cotes=8, doux=True))
    o.forme(Bo('chasse_bas', None, V(1.14, 0.07, 0), V(0.018, 0.016, 0.36), couleur=K['roue']))
    # la chaudière : le dessous plus sombre, des cerclages dorés
    def tole(P):
        k = np.clip((P[:, 1] - Y + 0.1) / 0.3, 0, 1)[:, None]
        return K['chaudiere_f'] * (1 - k) + K['chaudiere'] * k
    o.forme(Cy('chaudiere', None, V(-0.32, Y, 0), V(0.68, Y, 0), R, paint=tole, cotes=32, doux=True))
    for k, x in enumerate((-0.02, 0.32, 0.67)):
        o.forme(Cy(f'cercle{k}', None, V(x - 0.016, Y, 0), V(x + 0.016, Y, 0), R + 0.008, couleur=K['filet'], cotes=32, doux=True))
    # la boîte à fumée : une rangée de rivets, une porte ronde bombée
    def boite(P):
        a = np.arctan2(P[:, 1] - Y, P[:, 2])
        col = np.tile(K['chassis'], (len(P), 1))
        col[np.hypot((P[:, 0] - 0.95), ((a / (np.pi / 14)) % 1 - 0.5) * (np.pi / 14) * R) < 0.011] = K['acier']
        return col
    o.forme(Cy('boite_fumee', None, V(0.68, Y, 0), V(0.985, Y, 0), R + 0.012, paint=boite, cotes=32, doux=True))
    o.forme(T('boite_bord', None, V(0.985, Y, 0), R - 0.012, 0.022, R=AXE_X, couleur=K['laiton'], maille=0.9, doux=True))
    o.forme(E('porte', None, V(0.985, Y, 0), V(0.05, R - 0.055, R - 0.055), couleur=K['chaudiere_f'], maille=0.8, doux=True))
    for y in (-0.09, 0.09):
        o.forme(Bo(f'penture{y}', None, V(1.022, Y + y, 0.08), V(0.012, 0.012, 0.13), couleur=K['laiton_f']))
    o.forme(Cy('volant', None, V(1.02, Y, 0), V(1.06, Y, 0), 0.035, couleur=K['laiton'], cotes=14, doux=True))
    o.forme(Bo('selle', None, V(0.83, 0.6, 0), V(0.14, 0.06, 0.2), couleur=K['chassis']))
    # le phare, gros et rond, sur la boîte à fumée
    o.forme(Bo('phare_pied', None, V(0.93, Y + R + 0.03, 0), V(0.04, 0.03, 0.05), couleur=K['laiton_f']))
    o.forme(Cy('phare', None, V(0.86, Y + R + 0.13, 0), V(1.0, Y + R + 0.13, 0), 0.075, 0.1, couleur=K['laiton'], cotes=22, doux=True))
    o.forme(E('phare_verre', None, V(1.0, Y + R + 0.13, 0), V(0.028, 0.084, 0.084), couleur=K['lanterne'], maille=0.6, doux=True))
    # la cheminée : elle s'évase, puis se referme sous une couronne de laiton
    o.forme(Cy('chem_pied', None, V(0.7, Y + R - 0.03, 0), V(0.7, Y + R + 0.05, 0), 0.13, 0.085, couleur=K['chassis'], cotes=22, doux=True))
    o.forme(Cy('cheminee', None, V(0.7, Y + R + 0.05, 0), V(0.7, Y + R + 0.26, 0), 0.075, 0.085, couleur=K['chassis'], cotes=22, doux=True))
    o.forme(Cy('chem_anneau', None, V(0.7, Y + R + 0.235, 0), V(0.7, Y + R + 0.265, 0), 0.105, couleur=K['laiton'], cotes=22, doux=True))
    o.forme(Cy('chem_evase', None, V(0.7, Y + R + 0.265, 0), V(0.7, Y + R + 0.40, 0), 0.09, 0.17, couleur=K['roue'], cotes=22, doux=True))
    o.forme(Cy('chem_haut', None, V(0.7, Y + R + 0.40, 0), V(0.7, Y + R + 0.47, 0), 0.17, 0.12, couleur=K['roue'], cotes=22, doux=True))
    o.forme(T('chem_bord', None, V(0.7, Y + R + 0.47, 0), 0.112, 0.018, couleur=K['laiton'], maille=0.7, doux=True))
    o.forme(Cy('chem_noir', None, V(0.7, Y + R + 0.468, 0), V(0.7, Y + R + 0.474, 0), 0.105, couleur=K['charbon'], cotes=18))
    # le dôme, la cloche, le sifflet
    o.forme(Cy('dome_pied', None, V(0.15, Y + R - 0.03, 0), V(0.15, Y + R + 0.03, 0), 0.15, 0.125, couleur=K['laiton_f'], cotes=24, doux=True))
    o.forme(E('dome', None, V(0.15, Y + R + 0.05, 0), V(0.125, 0.15, 0.125), couleur=K['laiton'], maille=0.8, doux=True))
    for z in (-0.075, 0.075):
        o.forme(Cy(f'cloche_p{z}', None, V(0.44, Y + R - 0.04, z), V(0.44, Y + R + 0.17, z), 0.011, couleur=K['chassis'], cotes=8, doux=True))
    o.forme(Cy('cloche_axe', None, V(0.44, Y + R + 0.165, -0.085), V(0.44, Y + R + 0.165, 0.085), 0.011, couleur=K['chassis'], cotes=8, doux=True))
    o.forme(Cy('cloche', None, V(0.44, Y + R + 0.035, 0), V(0.44, Y + R + 0.12, 0), 0.062, 0.036, couleur=K['laiton'], cotes=18, doux=True))
    o.forme(E('cloche_h', None, V(0.44, Y + R + 0.12, 0), V(0.036, 0.034, 0.036), couleur=K['laiton'], maille=0.5, doux=True))
    o.forme(Cy('sifflet', None, V(-0.17, Y + R - 0.03, 0), V(-0.17, Y + R + 0.09, 0), 0.014, couleur=K['laiton_f'], cotes=10, doux=True))
    o.forme(Cy('sifflet_h', None, V(-0.17, Y + R + 0.09, 0), V(-0.17, Y + R + 0.18, 0), 0.03, couleur=K['laiton'], cotes=12, doux=True))
    for s in (-1, 1):                                              # la main courante
        z, y = s * (R + 0.035) * np.cos(0.42), Y + (R + 0.035) * np.sin(0.42)
        o.forme(Cy(f'courante{s}', None, V(-0.3, y, z), V(0.9, y, z), 0.011, couleur=K['laiton'], cotes=8, doux=True))
    # la cabine : panneaux verts bordés d'or, une grande fenêtre arrondie de chaque côté, deux hublots devant, une porte derrière
    x0, dx, bas, haut = -0.63, 0.33, 0.57, 1.55

    def cabine(P):
        col = np.tile(K['cabine'], (len(P), 1))
        cote = np.abs(P[:, 2]) > 0.425
        u, v = np.abs(P[:, 0] - x0), P[:, 1]
        cadre = np.maximum(u - 0.265, np.abs(v - 0.76) - 0.125)
        col[cote & (np.abs(cadre) < 0.009)] = K['filet']
        col[cote & (cadre < -0.009)] = K['chaudiere_f']
        s = col[cote]
        col[cote] = fenetre(P[cote], s, x0, 1.2, 0.2, 0.2, K)
        face = ~cote & (P[:, 0] > x0 + dx - 0.01)
        col[face] = np.where((np.hypot(np.abs(P[face, 2]) - 0.27, v[face] - 1.36) < 0.1)[:, None], K['filet'], col[face])
        col[face] = np.where((np.hypot(np.abs(P[face, 2]) - 0.27, v[face] - 1.36) < 0.08)[:, None], K['fenetre'], col[face])
        dos = ~cote & (P[:, 0] < x0 - dx + 0.01)
        d = np.maximum(np.abs(P[:, 2]) - 0.2, np.abs(v - 0.98) - 0.36)
        col[dos & (np.abs(d) < 0.01)] = K['filet']
        col[dos & (d < -0.01)] = K['chaudiere_f']
        return col
    o.forme(Bo('cabine', None, V(x0, (bas + haut) / 2, 0), V(dx, (haut - bas) / 2, 0.435), paint=cabine))
    for sx in (-1, 1):
        for sz in (-1, 1):
            o.forme(Cy(f'angle{sx}{sz}', None, V(x0 + sx * dx, bas, sz * 0.435), V(x0 + sx * dx, haut, sz * 0.435), 0.018, couleur=K['laiton'], cotes=10, doux=True))
    toit_bombe(o, 'toit', x0 - 0.0, 0.40, 0.53, haut, 0.13, K['toit'], K['toit_f'])
    for s in (-1, 1):
        lanterne(o, f'c{s}', (x0 + dx + 0.06, 1.43, s * 0.42), K, 0.04)
        o.forme(Cy(f'main_c{s}', None, V(x0 - 0.29, 0.66, s * 0.46), V(x0 - 0.29, 1.3, s * 0.46), 0.011, couleur=K['laiton'], cotes=8, doux=True))
    o.accroche('cheminee', (0.7, Y + R + 0.5, 0))


def roulant(o, K, x, l, n=''):
    """Le bas d'une voiture : châssis, deux essieux, ressorts et boîtes d'essieu, attelages à chaîne."""
    o.forme(Bo(f'{n}chassis', None, V(x, 0.3, 0), V(l, 0.045, 0.27), couleur=K['chassis']))
    for s in (-1, 1):
        o.forme(Bo(f'{n}longeron{s}', None, V(x, 0.345, s * 0.41), V(l, 0.025, 0.025), couleur=K['chassis']))
        for k in (-1, 1):
            cx = x + k * (l - 0.35)
            z = s * ROUE_Z
            roue(o, f'{n}{"a" if k > 0 else "b"}{"d" if s > 0 else "g"}', cx, z, 0.17, K)
            for j in range(3):                                      # le ressort à lames, au-dessus de l'essieu
                o.forme(Bo(f'{n}lame{s}{k}{j}', None, V(cx, 0.315 - 0.014 * j, s * 0.425), V(0.15 - 0.04 * j, 0.006, 0.018), couleur=K['acier']))
    for s in (-1, 1):
        o.forme(Bo(f'{n}crochet{s}', None, V(x + s * (l + 0.02), 0.3, 0), V(0.03, 0.035, 0.05), couleur=K['chassis']))
        for j in range(2):
            o.forme(T(f'{n}maillon{s}{j}', None, V(x + s * (l + 0.065 + 0.05 * j), 0.29 - 0.008 * j, 0), 0.028, 0.009, R=AXE_Z if j else np.eye(3), couleur=K['acier'], maille=0.4, doux=True))


def decrire():
    o = Objet('petit_train', 'Le petit train', image=1024, mode='assemble', lisse=False)
    o.decor()
    K = couleurs(o)
    locomotive(o, K)
    # ─ La voiture ouverte, attachée derrière : la caisse rouge et le toit vert des wagons, des bancs ─
    xv, l, z0 = -2.0, 0.78, 0.44
    roulant(o, K, xv, l, 'v')
    o.forme(Bo('v_plancher', None, V(xv, 0.385, 0), V(l, 0.02, z0), couleur=K['bois']))

    def caisse(P):
        col = np.tile(K['caisse'], (len(P), 1))
        for axe, d, c in ((0, l, xv), (2, z0, 0.0)):
            m = np.abs(np.abs(P[:, axe] - c) - d) > 0.03 if axe == 0 else np.zeros(len(P), bool)
            col[m & ((((P[:, axe] - c) / 0.13) % 1) < 0.08)] = K['caisse_f']
        col[np.abs(P[:, 1] - 0.72) < 0.014] = K['filet']
        col[P[:, 1] > 0.734] = K['creme']
        return col
    for s in (-1, 1):
        o.forme(Bo(f'v_flanc{s}', None, V(xv, 0.59, s * (z0 - 0.02)), V(l, 0.19, 0.02), paint=caisse))
        o.forme(Bo(f'v_bout{s}', None, V(xv + s * (l - 0.02), 0.59, 0), V(0.02, 0.19, z0 - 0.03), paint=caisse))
        o.forme(Bo(f'v_appui{s}', None, V(xv, 0.79, s * (z0 - 0.02)), V(l + 0.01, 0.014, 0.032), couleur=K['banc']))
        o.forme(Bo(f'v_banc{s}', None, V(xv + s * 0.38, 0.6, 0), V(0.13, 0.02, 0.38), couleur=K['bois']))
        o.forme(Bo(f'v_dossier{s}', None, V(xv + s * 0.53, 0.76, 0), V(0.015, 0.14, 0.38), couleur=K['bois']))
        for x in (xv - l + 0.04, xv, xv + l - 0.04):
            o.forme(Cy(f'v_montant{s}{x}', None, V(x, 0.8, s * (z0 - 0.02)), V(x, 1.42, s * (z0 - 0.02)), 0.018, couleur=K['laiton'], cotes=10, doux=True))
        o.forme(Bo(f'v_frise{s}', None, V(xv, 1.395, s * (z0 - 0.02)), V(l, 0.03, 0.012), couleur=K['creme']))
        lanterne(o, f'v{s}', (xv + l + 0.05, 1.3, s * (z0 - 0.06)), K, 0.036)
    toit_bombe(o, 'v_toit', xv, l + 0.07, z0 + 0.09, 1.42, 0.13, K['chaudiere'], K['chaudiere_f'], 0.28)
    return o

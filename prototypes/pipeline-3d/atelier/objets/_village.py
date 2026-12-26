# Ce qui est commun aux décors du village (place_*.py, rue_*.py) : une façade de maison vue de près
# (relief : porte, fenêtres, volets, jardinières, toit de tuiles, cheminée, enseigne), et les
# pictogrammes peints (enveloppe, pain, lit, ancre, maison, roue de moulin), jamais de texte.
# Né au lot H (place et rue de Mirabou) : neuf façades le demandent d'un coup, d'où le module.
# Le préfixe « _ » : ce n'est pas un objet, `fabriquer.py tout` le saute.
#
# Une façade regarde +z ; son origine est au sol, au milieu du bas du mur de devant (z = 0 : le nu du
# mur). Échelle des personnages : Plume 0,9 m, Barnabé 1,3 m ; la porte de la poste fait 1,25 m.
import numpy as np

from fabrique.base import Bo, Cy, E, Rx, V, hexa
from objets._toits import toit_deux_pans

PORTE_H, PORTE_L = 1.35, 0.42          # hauteur de la porte, demi-largeur
PORTE_L2 = 0.6                          # demi-largeur d'une double porte (la poste : Plume et Margot y passent de front)
REZ = 1.75                              # hauteur du rez-de-chaussée (le premier étage commence là)
ETAGE = 1.35


def col_(c):
    return hexa(c) if isinstance(c, str) else np.asarray(c, float)


# ─── Pictogrammes : un masque sur un carré (u, v) de -1 à 1 ───────────────────────────────────────
def picto(nom, u, v):
    """Les points (u, v) du carré [-1, 1]² qui sont dans le dessin `nom` (traits épais, lisibles de loin)."""
    a = np.abs
    if nom == 'enveloppe':
        bord = (a(u) < 0.85) & (a(v) < 0.55) & ((a(u) > 0.72) | (a(v) > 0.42))
        rabat = (a(u) < 0.85) & (v < 0.55) & (v > -0.55) & (a(v - (0.55 - 0.62 * a(u) / 0.85) * 1.0) < 0.12) & (v > -0.1)
        return bord | rabat
    if nom == 'pain':
        miche = ((u / 0.9) ** 2 + (v / 0.5) ** 2) < 1
        entailles = (a(((u + v * 0.6) / 0.42) % 1 - 0.5) < 0.09) & (((u / 0.7) ** 2 + (v / 0.3) ** 2) < 1)
        return miche & ~entailles
    if nom == 'lit':
        cadre = ((a(u) < 0.9) & (v > -0.35) & (v < -0.15))
        pieds = (a(a(u) - 0.82) < 0.08) & (v > -0.7) & (v < 0.25)
        tete = (a(u + 0.82) < 0.08) & (v < 0.55) & (v > -0.7)
        oreiller = (((u + 0.5) / 0.25) ** 2 + ((v + 0.02) / 0.15) ** 2) < 1
        drap = (u > -0.2) & (u < 0.75) & (v > -0.18) & (v < 0.08)
        return cadre | pieds | tete | oreiller | drap
    if nom == 'ancre':
        tige = (a(u) < 0.09) & (v > -0.75) & (v < 0.6)
        anneau = a(np.hypot(u, v - 0.72) - 0.17) < 0.07
        barre = (a(u) < 0.45) & (a(v - 0.38) < 0.07)
        r = np.hypot(u, v + 0.1)
        arc = (a(r - 0.72) < 0.09) & (v < -0.2)
        return tige | anneau | barre | arc
    if nom == 'maison':
        murs = (a(u) < 0.6) & (v > -0.8) & (v < 0.15) & ~((a(u) < 0.18) & (v < -0.3))
        toit = (v >= 0.1) & (v < 0.85 - a(u) * 0.95) & (v < 0.85)
        return murs | toit
    if nom == 'roue':
        r = np.hypot(u, v)
        jante = a(r - 0.72) < 0.1
        ang = np.arctan2(v, u)
        rayons = (r < 0.72) & (a(((ang / (np.pi / 4)) % 1) - 0.5) > 0.38)
        palettes = (r > 0.72) & (r < 0.95) & (a(((ang / (np.pi / 4)) % 1) - 0.5) > 0.4)
        return jante | rayons | (r < 0.15) | palettes
    if nom == 'train':
        chaudiere = (u > -0.35) & (u < 0.8) & (v > -0.35) & (v < 0.2)
        cabine = (u > -0.85) & (u < -0.25) & (v > -0.35) & (v < 0.75) & ~((a(u + 0.55) < 0.15) & (v > 0.25) & (v < 0.55))
        cheminee = (a(u - 0.5) < 0.13) & (v > 0.1) & (v < 0.7)
        roues = (np.hypot(u + 0.5, v + 0.6) < 0.26) | (np.hypot(u - 0.1, v + 0.6) < 0.26) | (np.hypot(u - 0.65, v + 0.6) < 0.2)
        return chaudiere | cabine | cheminee | roues
    if nom == 'chope':
        corps = (a(u + 0.15) < 0.45) & (a(v) < 0.6)
        anse = (a(np.hypot(u - 0.35, v) - 0.3) < 0.08) & (u > 0.3)
        mousse = (((u + 0.15) / 0.55) ** 2 + ((v - 0.62) / 0.22) ** 2) < 1
        return corps | anse | mousse
    raise ValueError(nom)


def peint_picto(fond, encre, nom, centre, axes, demi):
    """Une peinture : `nom` dessiné en `encre` sur `fond`, dans un carré de demi-côté `demi` autour de
    `centre`, repéré par deux axes (u, v) du repère de l'objet. Les autres points gardent `fond`."""
    fond, encre, centre = col_(fond), col_(encre), np.asarray(centre, float)
    au, av = np.asarray(axes[0], float), np.asarray(axes[1], float)

    def f(P):
        q = P - centre
        u, v = (q @ au) / demi, (q @ av) / demi
        col = np.tile(fond, (len(P), 1))
        col[(np.abs(u) < 1) & (np.abs(v) < 1) & picto(nom, u, v)] = encre
        return col
    return f


# ─── Les peintures de la façade ──────────────────────────────────────────────────────────────────
def enduit(mur, pierre, joint, lx, socle=0.32, chaine=True):
    """Un mur enduit : un socle de pierres en bas, des pierres d'angle (chaînage) sur les côtés."""
    mur, pierre, joint = col_(mur), col_(pierre), col_(joint)

    def f(P):
        col = np.tile(mur, (len(P), 1))
        grain = (np.sin(P[:, 0] * 37 + P[:, 1] * 23) * np.sin(P[:, 1] * 41 - P[:, 2] * 19)) * 0.025
        col = col * (1 + grain[:, None])
        y = P[:, 1]
        bas = y < socle
        rang = np.floor(y / 0.16)
        u = (P[:, 0] + P[:, 2]) / 0.3 + (rang % 2) * 0.5
        col[bas] = pierre
        col[bas & (((y / 0.16) % 1 < 0.1) | (u % 1 < 0.05))] = joint
        if chaine:
            coin = (np.abs(P[:, 0]) > lx - 0.2 - (rang % 2) * 0.1) & ~bas
            col[coin] = pierre
            col[coin & (((y / 0.16) % 1) < 0.1)] = joint
        return col
    return f


def tuiles(toit, ombre):
    toit, ombre = col_(toit), col_(ombre)

    def f(P):
        r = (P[:, 1] * 1.4 + np.abs(P[:, 2]) * 1.0) / 0.11
        rang = np.floor(r)
        col = np.tile(toit, (len(P), 1))
        col[(r % 1) < 0.18] = ombre
        col[(((P[:, 0] / 0.13) + (rang % 2) * 0.5) % 1) < 0.07] = ombre
        return col
    return f


def clins(dessous, bois, joint, y0, pas=0.115):
    """Des planches couchées qui se recouvrent, comme le bord d'un bateau, au-dessus de `y0` ; plus bas, `dessous`."""
    bois, joint = col_(bois), col_(joint)

    def f(P):
        col = dessous(P)
        haut = P[:, 1] > y0
        r = (P[:, 1] - y0) / pas
        rang = np.floor(r)
        ton_ = 1 + 0.035 * np.sin(rang * 2.4)                                             # chaque planche a pris le soleil à sa façon
        ici = bois * ton_[:, None]
        ici[(r % 1) < 0.16] = joint
        ici[(((P[:, 0] + P[:, 2]) / 1.15 + (rang * 0.37) % 1) % 1) < 0.012] = joint        # les bouts de planche
        col[haut] = ici[haut]
        return np.clip(col, 0, 1)
    return f


def planches(bois, joint, axe=0, pas=0.09, part=0.1):
    bois, joint = col_(bois), col_(joint)

    def f(P):
        col = np.tile(bois, (len(P), 1))
        col[((P[:, axe] / pas) % 1) < part] = joint
        return col
    return f


def facade(o, n, x0, *, lx, lz=0.7, h, mur, toit='#C0533A', toit2='#943C2A', porte='#3E7DB8', cadre='#F4F0E6',
           volet='#5E8F45', vitre='#7FA9C6', pierre='#B5AC9C', joint='#8F887B', porte_x=0.0, fenetres=(),
           vitrine=None, store=None, cheminee=True, fleurs=('#E0414B', '#F4C542'), balcon=False, lucarne=False,
           enseigne=None, z0=0.0, lacet=0.0, socle=0.32, porte_double=False, volet_mobile=None, trou_toit=None, bardage=None):
    """Une façade de maison vue de près, au pied (x0, z0) du milieu du mur de devant, tournée de `lacet`.

    `lx` : demi-largeur ; `lz` : profondeur (le mur part vers -z) ; `h` : hauteur des murs ;
    `porte_x` : où est la porte (None : pas de porte) ; `fenetres` : liste de (x, étage) ; étage 0 au
    rez-de-chaussée, 1 au premier ; `vitrine` : (x, demi-largeur) d'une grande vitrine au rez ;
    `porte_double` : une double porte grande ouverte (ses deux battants rabattus vers la rue, de part et d'autre),
    large de 2 × PORTE_L2 : on voit la pièce sombre derrière ; elle répond à la porte vue de l'intérieur (poste.py) ;
    `store` : couleurs (fond, rayure) d'un store au-dessus de la vitrine ; `enseigne` : (côté ±1,
    pictogramme, couleur du fond, couleur du dessin) d'une enseigne pendue à une potence.
    `volet_mobile` : (k, j) le volet j (0 : gauche, 1 : droite) de la fenêtre k est laissé de côté (un objet à part, que
    le jeu fait bouger : la farce du volet de l'auberge) ; sa charnière est rendue dans info['volet'].
    `trou_toit` : (x0, x1, z0, z1) une ouverture dans le pan de devant (repère de la façade), pour une lucarne creuse.
    `bardage` : (couleur, joint, y0) des planches peintes posées à clins au-dessus de y0, pignons compris (port).
    Rend les points utiles (repère de l'objet) : la porte, le seuil, les fenêtres, l'enseigne."""
    c, s = np.cos(lacet), np.sin(lacet)
    Ry_ = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    pied = np.array([x0, 0.0, z0])
    P_ = lambda x, y, z: pied + Ry_ @ np.array([x, y, z], float)
    K = dict(mur=col_(mur), toit=col_(toit), toit2=col_(toit2), porte=col_(porte), cadre=col_(cadre), volet=col_(volet),
             vitre=col_(vitre), pierre=col_(pierre), joint=col_(joint), sombre=hexa('#2B2F36'), terre=hexa('#C8693F'),
             feuille=hexa('#4F8A3C'), feuille2=hexa('#6AA64A'), metal=hexa('#3D4148'), brique=hexa('#A65A3C'))
    info = dict(fenetres=[])

    def local(fn):
        """Une peinture écrite dans le repère de la façade (x le long du mur, z vers la rue)."""
        def f(P):
            return fn((P - pied) @ Ry_)
        return f

    murs = enduit(K['mur'], K['pierre'], K['joint'], lx, socle=socle)
    if bardage:
        murs = clins(murs, *bardage)
    o.forme(Bo(f'murs{n}', None, P_(0, h / 2, -lz), V(lx, h / 2, lz), R=Ry_, paint=local(murs)))
    # Le toit : deux pans (faîtage le long de x) sur les pignons, qui prolongent l'enduit des murs.
    d = lz + 0.22
    tt = tuiles(K['toit'], K['toit2'])

    def toit_(Q):
        return tt(Q - np.array([0, h, -lz]))
    lisse = enduit(K['mur'], K['pierre'], K['joint'], lx, socle=0.0, chaine=False)
    if bardage:
        lisse = clins(lisse, *bardage)
    toit_deux_pans(o, n, P_(0, h, -lz), lx, lz, d, R=Ry_, tuile=local(toit_), dessous=K['toit2'], pignon=local(lisse),
                   trou=None if trou_toit is None else (trou_toit[0], trou_toit[1], trou_toit[2] + lz, trou_toit[3] + lz))
    # La génoise : une corniche sous le bord du toit.
    o.forme(Bo(f'corniche{n}', None, P_(0, h - 0.03, 0.04), V(lx + 0.06, 0.04, 0.05), R=Ry_, couleur=K['cadre']))
    if cheminee:
        o.forme(Bo(f'cheminee{n}', None, P_(lx * 0.55, h + d * 0.62, -lz * 0.9), V(0.13, 0.32, 0.13), R=Ry_, couleur=K['brique']))
        o.forme(Bo(f'chapeau{n}', None, P_(lx * 0.55, h + d * 0.62 + 0.33, -lz * 0.9), V(0.16, 0.03, 0.16), R=Ry_, couleur=K['pierre']))
        o.accroche(f'foyer{n}', P_(lx * 0.55, h + d * 0.62 + 0.37, -lz * 0.9), normale=(0, 1, 0), haut=(0, 0, -1))       # la fumée : src/petites-vies.ts

    if porte_x is not None and porte_double:
        px, PL = porte_x, PORTE_L2
        o.forme(Bo(f'chambranle{n}', None, P_(px, PORTE_H / 2 + 0.04, 0.025), V(PL + 0.07, PORTE_H / 2 + 0.06, 0.025), R=Ry_, couleur=K['cadre']))
        # L'ouverture : la pièce sombre derrière, un bout de plancher au pied.
        def ouverture(Q):
            col = np.tile(hexa('#3B2A20'), (len(Q), 1))
            col[Q[:, 1] < 0.12] = hexa('#8A6040')
            col[(Q[:, 1] > 0.5) & (Q[:, 1] < 1.0) & (np.abs(Q[:, 0] - px - 0.2) < 0.22)] = hexa('#5A4030')
            return col
        o.forme(Bo(f'ouverture{n}', None, P_(px, PORTE_H / 2 + 0.02, 0.052), V(PL, PORTE_H / 2, 0.003), R=Ry_, paint=local(ouverture)))
        battant = planches(K['porte'], K['porte'] * 0.72, axe=2, pas=0.105, part=0.09)
        for j, sx in enumerate((-1, 1)):
            # Chaque battant, rabattu à angle droit vers la rue, contre le bord de l'ouverture.
            bx = px + sx * (PL + 0.035)
            o.forme(Bo(f'porte{n}_{j}', None, P_(bx, PORTE_H / 2 + 0.02, 0.07 + PL / 2), V(0.02, PORTE_H / 2, PL / 2), R=Ry_, paint=local(battant)))
            o.forme(E(f'poignee{n}_{j}', None, P_(bx - sx * 0.03, PORTE_H * 0.47, 0.07 + PL * 0.85), V(0.02, 0.025, 0.025), R=Ry_, couleur=hexa('#D9B44A'), maille=0.3))
        o.forme(Bo(f'seuil{n}', None, P_(px, 0.035, 0.16), V(PL + 0.12, 0.035, 0.13), R=Ry_, couleur=K['pierre']))
        o.forme(Bo(f'linteau{n}', None, P_(px, PORTE_H + 0.13, 0.04), V(PL + 0.12, 0.05, 0.04), R=Ry_, couleur=K['pierre']))
        info['porte'] = dict(centre=P_(px, PORTE_H / 2, 0.06), demi=(PL + 0.08, PORTE_H / 2 + 0.08, 0.1), seuil=P_(px, 0, 0.55))
        if fleurs:
            for j, sx in enumerate((-1, 1)):
                xx = px + sx * (PL + 0.34)
                if abs(xx) < lx - 0.15 and not any(abs(xx - fx) < 0.45 and e == 0 for fx, e in fenetres) and not (vitrine and abs(xx - vitrine[0]) < vitrine[1] + 0.25):
                    pot(o, f'pot{n}{j}', P_(xx, 0, 0.2), K, fleurs[j % len(fleurs)])
    elif porte_x is not None:
        px = porte_x
        o.forme(Bo(f'chambranle{n}', None, P_(px, PORTE_H / 2 + 0.04, 0.025), V(PORTE_L + 0.07, PORTE_H / 2 + 0.06, 0.025), R=Ry_, couleur=K['cadre']))
        battant = planches(K['porte'], K['porte'] * 0.72, axe=0, pas=0.105, part=0.09)

        def porte_(Q):
            col = battant(Q)
            u, v = (Q[:, 0] - px) / PORTE_L, (Q[:, 1] - 0.02) / PORTE_H
            col[(np.abs(v - 0.8) < 0.11) & (np.abs(u) < 0.62) & (np.abs(u) > 0.06)] = K['vitre']        # l'imposte vitrée
            col[np.hypot(u - 0.7, (v - 0.47) * 3.2) < 0.08] = hexa('#D9B44A')                              # la poignée
            return col
        o.forme(Bo(f'porte{n}', None, P_(px, PORTE_H / 2 + 0.02, 0.055), V(PORTE_L, PORTE_H / 2, 0.012), R=Ry_, paint=local(porte_)))
        o.forme(E(f'poignee{n}', None, P_(px + PORTE_L * 0.7, PORTE_H * 0.47, 0.075), V(0.025, 0.025, 0.02), R=Ry_, couleur=hexa('#D9B44A'), maille=0.3))
        o.forme(Bo(f'seuil{n}', None, P_(px, 0.035, 0.16), V(PORTE_L + 0.12, 0.035, 0.13), R=Ry_, couleur=K['pierre']))
        o.forme(Bo(f'linteau{n}', None, P_(px, PORTE_H + 0.13, 0.04), V(PORTE_L + 0.12, 0.05, 0.04), R=Ry_, couleur=K['pierre']))
        info['porte'] = dict(centre=P_(px, PORTE_H / 2, 0.06), demi=(PORTE_L + 0.08, PORTE_H / 2 + 0.08, 0.1), seuil=P_(px, 0, 0.55))
        if fleurs:
            for j, sx in enumerate((-1, 1)):
                xx = px + sx * (PORTE_L + 0.32)
                if abs(xx) < lx - 0.15 and not any(abs(xx - fx) < 0.45 and e == 0 for fx, e in fenetres) and not (vitrine and abs(xx - vitrine[0]) < vitrine[1] + 0.25):
                    pot(o, f'pot{n}{j}', P_(xx, 0, 0.2), K, fleurs[j % len(fleurs)])

    for k, (fx, e) in enumerate(fenetres):
        y = (REZ * 0.52 if e == 0 else REZ + ETAGE * (e - 1) + ETAGE * 0.5)
        if e > 0 and y > h:                    # plus haut que le mur : une lucarne dans le toit, pas une fenêtre dans le vide
            y = lucarne_(o, f'{n}_{k}', f'f{n}_{k}', P_, Ry_, fx, h, lz, d, K, tt, fleurs[k % len(fleurs)] if fleurs else None)
            info['fenetres'].append(dict(centre=P_(fx, y, 0.05), etage=e, appui=P_(fx, y - 0.2, 0.14)))
            continue
        if e > 0:
            y = min(y, h + 0.045 - 0.385)      # le haut du cadre reste sous le toit (il le perçait d'un trait blanc)
        sans = volet_mobile[1] if volet_mobile and volet_mobile[0] == k else None
        fenetre(o, f'f{n}_{k}', P_, Ry_, fx, y, K, fleurs[k % len(fleurs)] if fleurs else None, balcon=(balcon and e == 1), sans_volet=sans)
        if sans is not None:
            sx = (-1, 1)[sans]
            info['volet'] = P_(fx + sx * (0.26 + 0.045 + 0.01), y, 0.025)
        info['fenetres'].append(dict(centre=P_(fx, y, 0.05), etage=e, appui=P_(fx, y - 0.3, 0.14)))
    if vitrine:
        vx, vl = vitrine
        o.forme(Bo(f'vitrine_cadre{n}', None, P_(vx, 0.95, 0.03), V(vl + 0.06, 0.55, 0.03), R=Ry_, couleur=K['porte']))
        v_ = lambda Q: np.where(((np.abs(Q[:, 0] - vx) < 0.02) | (np.abs(Q[:, 1] - 1.12) < 0.015))[:, None], K['porte'], K['vitre'])
        o.forme(Bo(f'vitrine{n}', None, P_(vx, 0.98, 0.055), V(vl, 0.45, 0.006), R=Ry_, paint=local(v_)))
        o.forme(Bo(f'vitrine_appui{n}', None, P_(vx, 0.5, 0.11), V(vl + 0.1, 0.03, 0.1), R=Ry_, couleur=K['pierre']))
        info['vitrine'] = dict(centre=P_(vx, 0.98, 0.06), appui=P_(vx, 0.53, 0.12), demi=vl)
        if store:
            a_, b_ = col_(store[0]), col_(store[1])
            rs = lambda Q: np.where((((Q[:, 0] - vx) / 0.16) % 1 < 0.5)[:, None], a_, b_)
            o.forme(Bo(f'store{n}', None, P_(vx, 1.62, 0.3), V(vl + 0.12, 0.012, 0.3), R=Ry_ @ Rx(0.42), paint=local(rs)))
            for j in range(int((vl + 0.12) / 0.08)):
                xx = vx - vl - 0.08 + j * 0.16
                o.forme(E(f'festons{n}_{j}', None, P_(xx + 0.08, 1.475, 0.575), V(0.075, 0.045, 0.012), R=Ry_, couleur=a_ if j % 2 == 0 else b_, maille=0.3))
    if lucarne:
        lucarne_(o, f'{n}', f'lucarne_fenetre{n}', P_, Ry_, 0.0, h, lz, d, K, tt, None)
    if enseigne:
        cote, nom, fond, encre = enseigne
        ex = (porte_x if porte_x is not None else 0) + cote * (PORTE_L + 0.42)
        ey = PORTE_H + 0.3
        o.forme(Bo(f'potence{n}', None, P_(ex, ey + 0.2, 0.25), V(0.015, 0.015, 0.25), R=Ry_, couleur=K['metal']))
        o.forme(Bo(f'console{n}', None, P_(ex, ey + 0.08, 0.06), V(0.012, 0.12, 0.05), R=Ry_, couleur=K['metal']))
        centre = P_(ex, ey - 0.05, 0.32)
        o.forme(Bo(f'enseigne{n}', None, centre, V(0.012, 0.2, 0.2), R=Ry_, paint=peint_picto(fond, encre, nom, centre, (Ry_ @ V(0, 0, 1), Ry_ @ V(0, 1, 0)), 0.17)))
        for j, dz in enumerate((-0.14, 0.14)):
            o.forme(Bo(f'chainette{n}{j}', None, P_(ex, ey + 0.17, 0.32 + dz), V(0.004, 0.035, 0.004), R=Ry_, couleur=K['metal']))
        info['enseigne'] = dict(centre=centre)
    return info


def lucarne_(o, n, nom, P_, Ry_, x, h, lz, d, K, tt, fleur):
    """Une lucarne : une petite fenêtre sans volets, dans son bout de mur et sous son petit toit à deux pans, qui entre
    dans le grand toit (faîtage à `d` au-dessus des murs, hauts de `h`) sans le dépasser. Rend le milieu de la fenêtre."""
    larg, haut = 0.27, d - 0.34                            # demi-largeur, hauteur de ses murs au-dessus de `h`
    y, fond = h + haut - 0.25, (lz - 0.08) / 2
    o.forme(Bo(f'lucarne{n}', None, P_(x, h + haut / 2, -fond), V(larg, haut / 2, fond), R=Ry_, couleur=K['mur']))
    c, R = P_(x, h + haut, -fond), Ry_ @ np.array([[0, 0, -1], [0, 1, 0], [1, 0, 0]])
    toit_deux_pans(o, f'_lucarne{n}', c, fond, larg, larg + 0.05, R=R, tuile=lambda P: tt((P - c) @ R), dessous=K['toit2'],
                   pignon=lambda P: np.tile(K['mur'], (len(P), 1)), deborde=0.08, ep=0.04)
    fenetre(o, nom, P_, Ry_, x, y, K, fleur, l=0.17, hf=0.2, volets=False)
    return y


def fenetre(o, nom, P_, Ry_, x, y, K, fleur, balcon=False, l=0.26, hf=0.34, sans_volet=None, volets=True):
    """Une fenêtre en relief : cadre, vitre à croisillons, appui, volets ouverts, jardinière fleurie."""
    o.forme(Bo(f'{nom}_cadre', None, P_(x, y, 0.02), V(l + 0.045, hf + 0.045, 0.02), R=Ry_, couleur=K['cadre']))

    def vitre(Q):
        q = (Q - P_(x, y, 0)) @ Ry_
        col = np.tile(K['vitre'], (len(Q), 1))
        reflet = (q[:, 0] + q[:, 1] * 0.6) % 0.5 < 0.06
        col[reflet] = K['vitre'] * 1.18
        col[(np.abs(q[:, 0]) < 0.014) | (np.abs(q[:, 1] - hf * 0.25) < 0.014)] = K['cadre']
        return np.clip(col, 0, 1)
    o.forme(Bo(f'{nom}_vitre', None, P_(x, y, 0.042), V(l, hf, 0.004), R=Ry_, paint=vitre))
    o.forme(Bo(f'{nom}_appui', None, P_(x, y - hf - 0.06, 0.06), V(l + 0.08, 0.025, 0.07), R=Ry_, couleur=K['pierre']))
    vv = planches(K['volet'], K['volet'] * 0.75, axe=1, pas=0.07, part=0.18)
    for j, sx in enumerate((-1, 1)):
        if not volets or j == sans_volet:
            continue
        o.forme(Bo(f'{nom}_volet{j}', None, P_(x + sx * (l + 0.045 + l / 2 + 0.01), y, 0.025), V(l / 2, hf + 0.03, 0.012), R=Ry_, paint=lambda P: vv(P)))
    if balcon:
        o.forme(Bo(f'{nom}_balcon', None, P_(x, y - hf - 0.04, 0.22), V(l + 0.25, 0.03, 0.22), R=Ry_, couleur=K['pierre']))
        for j in range(9):
            xx = x - l - 0.22 + j * (2 * l + 0.44) / 8
            o.forme(Bo(f'{nom}_barreau{j}', None, P_(xx, y - hf + 0.15, 0.42), V(0.008, 0.17, 0.008), R=Ry_, couleur=K['metal']))
        o.forme(Bo(f'{nom}_rampe', None, P_(x, y - hf + 0.33, 0.42), V(l + 0.25, 0.012, 0.015), R=Ry_, couleur=K['metal']))
    elif fleur is not None:
        o.forme(Bo(f'{nom}_bac', None, P_(x, y - hf - 0.0, 0.13), V(l + 0.02, 0.05, 0.06), R=Ry_, couleur=K['terre']))
        for j in range(5):
            xx = x - l + 0.04 + j * (2 * l - 0.08) / 4
            o.forme(E(f'{nom}_feuille{j}', None, P_(xx, y - hf + 0.07, 0.14), V(0.065, 0.05, 0.05), R=Ry_, couleur=K['feuille' if j % 2 else 'feuille2'], maille=0.3))
            o.forme(E(f'{nom}_fleur{j}', None, P_(xx + 0.02, y - hf + 0.11, 0.17), V(0.025, 0.02, 0.02), R=Ry_, couleur=col_(fleur), maille=0.3))


def pot(o, nom, p, K, fleur, r=0.11, h=0.2):
    """Un pot de terre cuite fleuri, posé au sol en `p`."""
    o.forme(Cy(f'{nom}_pot', None, p, p + V(0, h, 0), r * 0.75, r, couleur=K['terre'], cotes=12))
    for j, (dx, dz, s) in enumerate(((0, 0, 1.0), (-0.45, 0.3, 0.7), (0.45, 0.25, 0.75))):
        o.forme(E(f'{nom}_feuille{j}', None, p + V(dx * r, h + 0.05 * s, dz * r), V(r * 0.8 * s, r * 0.6 * s, r * 0.8 * s), couleur=K['feuille' if j % 2 else 'feuille2'], maille=0.3))
    for j, (dx, dz) in enumerate(((0.3, 0.4), (-0.4, 0.1), (0.1, -0.3))):
        o.forme(E(f'{nom}_fleur{j}', None, p + V(dx * r, h + 0.1, dz * r), V(0.025, 0.02, 0.025), couleur=col_(fleur), maille=0.3))


def bandeau(o, n, largeur, fond, filet='#D9B44A', y=REZ + 0.1, x=0.0, z=0.0, hauteur=0.26):
    """Le bandeau d'une devanture, au-dessus du rez, où le jeu écrit en grand le nom du lieu (POSTE,
    AUBERGE…) : l'enfant le lit. Rien n'est peint : une étiquette `enseigne` vierge (lecture, relecture)."""
    o.forme(Bo(f'bandeau{n}', None, V(x, y, z + 0.03), V(largeur / 2, hauteur / 2, 0.03), couleur=hexa(fond)))
    for i, dy in enumerate((-1, 1)):
        o.forme(Bo(f'filet_bandeau{n}_{i}', None, V(x, y + dy * (hauteur / 2 + 0.01), z + 0.05), V(largeur / 2 + 0.03, 0.014, 0.014), couleur=hexa(filet)))
    o.etiquette('enseigne', [x, y, z + 0.062], largeur - 0.12, hauteur - 0.06)


# ─── Le masque des couleurs (jeu annexe 4, « Mirabou en couleurs ») : ce que le jeu peut repeindre ───────────────────
ROLES = {'mur': (1, 0, 0), 'volet': (0, 1, 0), 'porte': (0, 0, 1)}


def repeignable(o, teintes, regles, tol=0.035):
    """Une image de plus (`<objet>.masque.png`, même dépliage) qui dit où sont le mur (rouge), les volets (vert) et la
    porte (bleu) ; le jeu repeint avec elle (src/peindre.ts). `teintes` : la couleur peinte de chaque rôle, écrite dans la
    fiche ; `regles` : (début du nom de la forme, rôle), une forme peut en avoir plusieurs (un étage : son mur et les
    cadres de ses fenêtres). Une forme ne prend un rôle que là où elle est vraiment de cette couleur, plus ou moins
    foncée (`tol`) : ni les pierres, ni les vitres."""
    ref = {r: col_(c) for r, c in teintes.items()}

    def masque(p, roles):
        def f(P):
            col = p.color(P)
            out = np.zeros((len(P), 3))
            for role in roles:
                c = ref[role]
                s = (col @ c) / (c @ c)
                out[(np.abs(col - s[:, None] * c).max(axis=1) < tol) & (s > 0.62) & (s < 1.12)] = ROLES[role]
            return out
        return f

    def noir(P):
        return np.zeros((len(P), 3))
    t = {}
    for p in o.parts():
        roles = [r for debut, r in regles if p.nom.startswith(debut)]
        t[p.nom] = masque(p, roles) if roles else noir
    o.tenues['masque'] = t
    o.info['teintes'] = {r: '#%02X%02X%02X' % tuple(int(round(x * 255)) for x in c) for r, c in ref.items()}


FACADE_REPEINTE = [('murs', 'mur'), ('pignon', 'mur'), ('lucarne0', 'mur'), ('porte0', 'porte')] + [(f'f0_{k}_volet', 'volet') for k in range(8)]

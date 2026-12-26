# La ferme de Gisèle, à l'alpage (lot MA du chapitre « Là-haut ») : un chalet de montagne au rez-de-chaussée de
# pierre et à l'étage de bois, un balcon fleuri sous le pignon, un toit de lauzes qui déborde, une cheminée ; à
# gauche, l'étable accolée, plus basse, sa grande porte de planches (objet à part, alpage_etable_porte, que la page
# ouvre quand les bêtes sont parties) et son fenil sous le toit, du foin qui dépasse. Sous l'avant-toit, à droite, une
# pile de bûches. Couleurs propres à la maison (volets, jardinières) ; pierre, bois et planches : charte des matières.
# Origine : au pied de la porte de la ferme, la façade en z = 0, tournée vers +z.
# Étiquette vierge « nom » (la petite plaque à côté de la porte : le jeu y écrit ce que disent les fiches).
# Zone « porte » (aller vers Gisèle) ; places « plume » (devant la porte) et « gisele » (sur le seuil).
import numpy as np

from fabrique.base import Bo, Cy, E, V, Rx, Rz
from fabrique.matieres import bois, hexton, nappe, pierre, planche
from fabrique.ouvrage import Objet
from objets._village import planches

LX = 2.3                 # demi-largeur de la maison (x)
PZ = 3.4                 # profondeur (vers -z)
H0 = 1.15                # haut du soubassement de pierre
H1 = 2.75                # haut des murs (avant-toit)
FAITE = 4.1              # le faîte
EX = (-6.0, -LX)         # l'étable, de x0 à x1
EH = 2.2                 # haut des murs de l'étable
EF = 3.25                # son faîte
PORTE_E = (-4.15, 1.5)   # la grande porte de l'étable : milieu x, largeur


def decrire():
    o = Objet('alpage_ferme', 'La ferme de Gisèle', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(volet='#4F7186', volet2='#3E5B6C', cadre='#EDE6D6', vitre='#33424D', porte=hexton('bois', 0.6),
                   lauze=hexton('pierre', 1.3), lauze2=hexton('pierre', 0.7), foin='#CDB36A', foin2='#B39A52',
                   jardiniere=hexton('bois', 1.2), geranium=hexton('fleur', 0), feuille=hexton('feuillage', 1.6),
                   seuil=hexton('pierre', 2.3), sombre='#2A231D', fer='#3D4148', plaque=hexton('planche', 2.6))
    P = pierre(taille=0.4, mousse=0.25, haut=0.9, graine=1.0)
    murbois = planche(axe=(0, 1, 0), pas=0.05)
    # ── La maison : le soubassement de pierre, l'étage de planches debout, les pignons ─────────────────────────
    o.forme(Bo('socle', None, V(0, H0 / 2, -PZ / 2), V(LX + 0.04, H0 / 2, PZ / 2 + 0.04), paint=P, proxy='meuble'))
    o.forme(Bo('etage', None, V(0, (H0 + H1) / 2, -PZ / 2), V(LX, (H1 - H0) / 2, PZ / 2), paint=murbois, proxy='meuble'))
    o.forme(Bo('cordon', None, V(0, H0 + 0.02, -PZ / 2), V(LX + 0.07, 0.04, PZ / 2 + 0.07), paint=bois(axe=(1, 0, 0))))
    pente = np.arctan2(FAITE - H1, LX)
    for z in (0.0, -PZ):
        # le pignon : des planches en triangle (marches de plus en plus courtes)
        for k in range(7):
            h = H1 + (k + 0.5) * (FAITE - H1) / 7
            w = LX * (1 - (k + 0.5) / 7)
            o.forme(Bo(f'pignon{z}_{k}', None, V(0, h, z - 0.01 * np.sign(z + 0.1)), V(w, (FAITE - H1) / 14 + 0.002, 0.02), paint=murbois))
    # ── Le toit de lauzes, qui déborde devant (au-dessus du balcon) et sur les côtés ─────────────────────────
    L = np.hypot(LX, FAITE - H1) + 0.55
    for s in (-1, 1):
        cx = s * (LX / 2 + 0.27 * np.cos(pente))
        cy = (H1 + FAITE) / 2 - 0.27 * np.sin(pente) + 0.08
        o.forme(Bo(f'toit{s}', None, V(cx, cy, -PZ / 2 + 0.35), V(L / 2, 0.07, PZ / 2 + 0.95), R=Rz(-s * pente),
                   paint=planches(K['lauze'], K['lauze2'], axe=2, pas=0.32, part=0.08), proxy='meuble'))
    o.forme(Bo('faite', None, V(0, FAITE + 0.13, -PZ / 2 + 0.35), V(0.09, 0.07, PZ / 2 + 0.95), couleur=K['lauze2']))
    # la cheminée, à droite, et sa pierre plate
    o.forme(Bo('cheminee', None, V(1.1, FAITE - 0.1, -PZ * 0.6), V(0.24, 0.75, 0.24), paint=P))
    o.forme(Bo('chapeau', None, V(1.1, FAITE + 0.7, -PZ * 0.6), V(0.32, 0.04, 0.32), couleur=K['lauze2']))
    o.accroche('foyer', (1.1, FAITE + 0.75, -PZ * 0.6), normale=(0, 1, 0), haut=(0, 0, -1))       # la fumée : src/petites-vies.ts
    # ── La façade : la porte, le seuil, les fenêtres à volets, le balcon fleuri ────────────────────────────────
    o.forme(Bo('porte', None, V(0, 0.98, 0.02), V(0.42, 0.95, 0.03), paint=planches(K['porte'], K['sombre'], axe=0, pas=0.14, part=0.08)))
    o.forme(Bo('linteau', None, V(0, 1.98, 0.05), V(0.56, 0.06, 0.06), paint=bois(axe=(1, 0, 0))))
    o.forme(E('poignee', None, V(0.3, 0.98, 0.07), V(0.03, 0.03, 0.03), couleur=K['fer']))
    o.forme(Bo('seuil', None, V(0, 0.06, 0.28), V(0.6, 0.06, 0.28), couleur=K['seuil'], proxy='meuble'))
    fen = [(-1.45, 0.62), (1.45, 0.62), (-1.25, 2.05), (1.25, 2.05)]
    for i, (x, y) in enumerate(fen):
        o.forme(Bo(f'cadre{i}', None, V(x, y, 0.02), V(0.34, 0.36, 0.02), couleur=K['cadre']))
        o.forme(Bo(f'fenetre{i}', None, V(x, y, 0.03), V(0.29, 0.31, 0.02), couleur=K['vitre']))
        o.forme(Bo(f'croisee{i}', None, V(x, y, 0.06), V(0.02, 0.32, 0.01), couleur=K['cadre']))
        for s in (-1, 1):
            o.forme(Bo(f'volet{i}{s}', None, V(x + s * 0.53, y, 0.06), V(0.19, 0.37, 0.025), paint=planches(K['volet'], K['volet2'], axe=1, pas=0.1, part=0.1)))
    # les jardinières de géraniums sous les fenêtres du bas
    for i, (x, y) in enumerate(fen[:2]):
        o.forme(Bo(f'jardiniere{i}', None, V(x, y - 0.42, 0.15), V(0.36, 0.08, 0.1), couleur=K['jardiniere']))
        for k in range(5):
            o.forme(E(f'feuilles{i}_{k}', None, V(x - 0.28 + k * 0.14, y - 0.3, 0.16), V(0.09, 0.07, 0.08), couleur=K['feuille'], maille=0.3))
            o.forme(E(f'geranium{i}_{k}', None, V(x - 0.24 + k * 0.13, y - 0.24 + 0.02 * (k % 2), 0.18), V(0.045, 0.04, 0.045), couleur=K['geranium'], maille=0.3))
    # le balcon, sous le pignon, sur ses consoles
    o.forme(Bo('balcon', None, V(0, H1 - 0.15, 0.45), V(LX - 0.2, 0.04, 0.45), paint=planche(axe=(1, 0, 0)), proxy='meuble'))
    for k in range(19):
        x = -LX + 0.3 + k * (2 * LX - 0.6) / 18
        o.forme(Bo(f'barreau{k}', None, V(x, H1 + 0.2, 0.86), V(0.035, 0.3, 0.012), couleur=hexton('planche', 2.1)))
    o.forme(Bo('main', None, V(0, H1 + 0.52, 0.86), V(LX - 0.2, 0.03, 0.04), paint=planche(axe=(1, 0, 0))))
    for s in (-1, 1):
        o.forme(Bo(f'console{s}', None, V(s * (LX - 0.4), H1 - 0.35, 0.3), V(0.05, 0.16, 0.3), R=Rx(0.5), paint=bois(axe=(0, 0, 1))))
    # la petite plaque à côté de la porte (vierge)
    o.forme(Bo('plaque', None, V(-0.72, 1.45, 0.03), V(0.2, 0.11, 0.015), couleur=K['plaque']))
    o.etiquette('nom', [-0.72, 1.45, 0.047], 0.36, 0.18, normale=[0, 0, 1])
    # ── L'étable, accolée à gauche : pierre jusqu'en haut, le fenil sous le toit, la grande porte ─────────────────
    ex0, ex1 = EX
    exm, exl = (ex0 + ex1) / 2, (ex1 - ex0) / 2
    o.forme(Bo('etable', None, V(exm, EH / 2, -PZ / 2 + 0.2), V(exl, EH / 2, PZ / 2 - 0.2), paint=pierre(taille=0.45, mousse=0.3, haut=1.5, graine=2.0), proxy='meuble'))
    ep = np.arctan2(EF - EH, exl)
    for s in (-1, 1):
        o.forme(Bo(f'etoit{s}', None, V(exm + s * (exl / 2 + 0.15), (EH + EF) / 2 + 0.06, -PZ / 2 + 0.3), V(np.hypot(exl, EF - EH) / 2 + 0.3, 0.06, PZ / 2 + 0.55),
                   R=Rz(-s * ep), paint=planches(K['lauze'], K['lauze2'], axe=2, pas=0.3, part=0.08)))
    for k in range(5):
        h = EH + (k + 0.5) * (EF - EH) / 5
        w = exl * (1 - (k + 0.5) / 5)
        o.forme(Bo(f'fenil{k}', None, V(exm, h, 0.0), V(w, (EF - EH) / 10 + 0.002, 0.02), paint=murbois))
    o.forme(Bo('fenil_trou', None, V(exm, EH + 0.32, 0.03), V(0.32, 0.22, 0.02), couleur=K['sombre']))
    for k in range(6):
        o.forme(E(f'foin{k}', None, V(exm - 0.25 + k * 0.1, EH + 0.18 + 0.03 * (k % 3), 0.08), V(0.09, 0.06, 0.08), couleur=K['foin'] if k % 2 else K['foin2'], maille=0.3))
    px, pl = PORTE_E
    o.forme(Bo('baie', None, V(px, 0.85, 0.0), V(pl / 2, 0.85, 0.02), couleur=K['sombre']))     # le noir derrière la porte
    o.forme(Bo('elinteau', None, V(px, 1.76, 0.04), V(pl / 2 + 0.12, 0.07, 0.06), paint=bois(axe=(1, 0, 0))))
    # ── Sous l'avant-toit, à droite : la pile de bûches ──────────────────────────────────────────────────────
    for r in range(4):
        for k in range(9):
            z = -0.5 - k * 0.3
            o.forme(Cy(f'buche{r}_{k}', None, V(LX + 0.05, 0.1 + r * 0.19, z), V(LX + 0.55, 0.1 + r * 0.19, z + 0.02 * (k % 2)), 0.095, cotes=7,
                       paint=bois(axe=(1, 0, 0)), proxy='meuble' if r == 0 and k == 0 else None))
    # ── Ce qui se touche, où l'on se tient ───────────────────────────────────────────────────────────────────
    o.zone('porte', (0, 1.0, 0.1), (0.55, 1.0, 0.2))
    o.place('gisele', (0.0, 0.45), 0.0)
    o.place('plume', (0.4, 1.6), np.pi)
    return o

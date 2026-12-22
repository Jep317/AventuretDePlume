# La salle du théâtre du village, vue du public (jeu annexe 2, 22/12) : petite, en bois, chaude. Au fond, le cadre de
# scène ; l'estrade, le rideau, les toiles et les cartons sont ceux du jeu (src/theatre-objets.ts), posés à l'origine :
# le milieu de l'estrade, au sol, la salle vers +z. Devant, des bancs de chaque côté d'un tapis rouge ; des appliques,
# des guirlandes, une petite fenêtre haute à droite.
import numpy as np

from fabrique.base import Bo, Cy, E, Rx, V, hexa
from fabrique.ouvrage import Objet
from objets._quai import lattes
from objets._theatre import CREME, OR, ROUGE, ROUGE2, masque

DROITE, FOND, AVANT, HAUT = 2.75, -0.95, 5.9, 3.25
ZC = 0.7                               # le nu du cadre de scène (les mâts du rideau sont à z = 0,7)
CX, CY = 1.53, 2.42                    # l'ouverture du cadre : demi-largeur (celle de l'estrade), haut


def decrire():
    o = Objet('theatre_dedans', 'La salle du théâtre', image=1024, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(mur='#EBD6AC', raie='#E2C893', lambris='#9A6B45', lambris2='#7C5233', sol='#B98A5C', sol2='#8E6540', cadre='#2F5D62',
                   cadre2='#264C50', or_=OR, rouge=ROUGE, rouge2=ROUGE2, creme=CREME, poutre='#7C5233', plafond='#C9A878', bois='#A9764A',
                   bois2='#80552F', ampoule='#FFE9A8', fer='#3D4148', ciel='#BFE0F2')

    def cote(P):
        y, u = P[:, 1], P[:, 2]
        col = np.tile(K['mur'], (len(P), 1))
        col[((u / 0.36) % 1) < 0.42] = K['raie']
        bas = y < 1.0
        col[bas] = K['lambris']
        col[bas & (((u / 0.2) % 1) < 0.08)] = K['lambris2']
        col[(np.abs(y - 1.0) < 0.03) | (y < 0.1)] = K['lambris2']
        return col
    zm, dz = (FOND + AVANT) / 2, (AVANT - FOND) / 2
    for nom, s in (('gauche', -1), ('droite', 1)):
        o.forme(Bo(nom, None, V(s * (DROITE + 0.03), HAUT / 2, zm), V(0.03, HAUT / 2, dz), paint=cote))
    o.forme(Bo('fond', None, V(0, HAUT / 2, FOND - 0.03), V(DROITE, HAUT / 2, 0.03), couleur=K['cadre2']))
    o.forme(Bo('sol', None, V(0, -0.01, zm), V(DROITE, 0.01, dz), paint=lattes(K['sol'], K['sol2'], 0, 0.2, part=0.05)))
    o.forme(Bo('plafond', None, V(0, HAUT + 0.02, zm), V(DROITE, 0.02, dz), couleur=K['plafond']))
    for k in range(4):
        o.forme(Bo(f'poutre{k}', None, V(0, HAUT - 0.08, 1.45 + k * 1.2), V(DROITE, 0.08, 0.08), couleur=K['poutre']))

    # ─── Le cadre de scène : le mur percé, sa moulure dorée, les masques au-dessus ───────────────
    def mur_scene(P):
        col = np.tile(K['cadre'], (len(P), 1))
        col[P[:, 1] < 0.1] = K['cadre2']
        a = np.abs(P[:, 0])
        # Un panneau de moulure dorée de chaque côté.
        u, v = np.abs(a - (CX + DROITE) / 2 - 0.02), np.abs(P[:, 1] - 1.35)
        bord = np.maximum(u - 0.36, v - 0.95)
        col[np.abs(bord) < 0.017] = K['or_']
        return col
    for i, s in enumerate((-1, 1)):
        o.forme(Bo(f'cadre{i}', None, V(s * (CX + DROITE) / 2, HAUT / 2, ZC), V((DROITE - CX) / 2, HAUT / 2, 0.05), paint=mur_scene))
        o.forme(Bo(f'moulure{i}', None, V(s * (CX + 0.02), CY / 2 + 0.02, ZC + 0.06), V(0.08, CY / 2 + 0.02, 0.03), couleur=K['or_']))
    o.forme(Bo('cadre_haut', None, V(0, (CY + HAUT) / 2, ZC), V(CX, (HAUT - CY) / 2, 0.05), couleur=K['cadre']))
    yr = 2.86
    masque(o, 'masque_rit', V(-0.22, yr + 0.03, ZC + 0.12), 0.23, True)
    masque(o, 'masque_pleure', V(0.25, yr - 0.05, ZC + 0.1), 0.21, False)
    for i, s in enumerate((-1, 1)):
        # Les guirlandes de part et d'autre des masques.
        for k in range(9):
            t = k / 8
            x = s * (0.5 + t * (DROITE - 0.62))
            y = 3.02 - 0.26 * (1 - (2 * t - 1) ** 2)
            o.forme(E(f'ampoule{i}{k}', None, V(x, y, ZC + 0.12), V(0.035, 0.045, 0.035), couleur=K['ampoule'], maille=0.3))
        # Les appliques : une sur chaque panneau du cadre, deux sur les murs.
        for k, (x, y, z, n) in enumerate(((s * 2.16, 1.75, ZC + 0.05, V(0, 0, 1)), (s * DROITE, 1.75, 1.9, V(-s, 0, 0)), (s * DROITE, 1.75, 3.9, V(-s, 0, 0)))):
            p = V(x, y, z)
            o.forme(Cy(f'bras{i}{k}', None, p, p + n * 0.14, 0.015, couleur=K['or_'], cotes=6))
            o.forme(E(f'globe{i}{k}', None, p + n * 0.15 + V(0, 0.09, 0), V(0.075, 0.085, 0.075), couleur=K['ampoule'], maille=0.4))
            o.forme(Cy(f'coupe{i}{k}', None, p + n * 0.15 - V(0, 0.02, 0), p + n * 0.15 + V(0, 0.04, 0), 0.03, 0.07, couleur=K['or_'], cotes=12))

    # ─── Les bancs, de chaque côté du tapis ───────────────────────────────────────────────────────
    o.forme(Bo('tapis', None, V(0, 0.004, (ZC + AVANT) / 2 + 0.2), V(0.42, 0.004, (AVANT - ZC) / 2 - 0.2), paint=lambda P: np.where((np.abs(P[:, 0]) > 0.35)[:, None], K['or_'], K['rouge'])))
    for r, z in enumerate((2.35, 3.25, 4.15)):
        for i, s in enumerate((-1, 1)):
            cx, l = s * 1.52, 0.88
            o.forme(Bo(f'banc{r}{i}', None, V(cx, 0.3, z), V(l, 0.022, 0.15), paint=lattes(K['bois'], K['bois2'], 2, 0.1, part=0.08)))
            o.forme(Bo(f'coussin{r}{i}', None, V(cx, 0.335, z), V(l - 0.06, 0.018, 0.125), couleur=K['rouge']))
            o.forme(Bo(f'dossier{r}{i}', None, V(cx, 0.56, z + 0.19), V(l, 0.1, 0.018), R=Rx(0.12), paint=lattes(K['bois'], K['bois2'], 1, 0.1, part=0.08)))
            for j, t in enumerate((-1, 1)):
                x = cx + t * (l - 0.05)
                o.forme(Bo(f'pied{r}{i}{j}', None, V(x, 0.15, z), V(0.025, 0.15, 0.13), couleur=K['bois2']))
                o.forme(Bo(f'montant{r}{i}{j}', None, V(x, 0.36, z + 0.17), V(0.025, 0.3, 0.018), R=Rx(0.12), couleur=K['bois2']))
    return o

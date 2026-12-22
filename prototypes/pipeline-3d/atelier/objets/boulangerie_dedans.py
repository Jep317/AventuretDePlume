# L'intérieur de la boulangerie de Rosalie, vu de derrière le comptoir (jeu annexe 1, lot JA1, 22/12) : on sert avec
# Plume, les clients sont de l'autre côté, la rue se voit par la vitrine et la porte. Au premier plan le comptoir : sept
# assiettes et leur étiquette (« prix.<gourmandise> », le jeu y écrit le nom et le prix), le plateau du client et ses cinq
# places (accroches « place.0 » à « place.4 »). À droite le four et le pétrin de Rosalie ; à gauche les étagères à pains.
# Mêmes couleurs que la façade (boulangerie.py). Repère : x vers la droite de l'image, z vers le spectateur.
import numpy as np

from fabrique.base import Bo, C, Cy, E, T, V, Rx, Ry, Rz
from fabrique.ouvrage import Objet
from objets._quai import lattes

GAUCHE, DROITE, FOND, AVANT, HAUT = -2.0, 2.5, -2.3, 2.2, 2.3
PORTE = (-1.62, -0.82, 1.72)
VIT = (-0.45, 1.05, 0.72, 1.62)
COMPTOIR = dict(x0=-0.62, x1=1.72, z0=0.0, z1=0.72, h=0.6)
PRODUITS = ['croissant', 'baguette', 'brioche', 'chou', 'sable', 'chausson', 'tarte']      # de gauche à droite
PAS, X0, ZP = 0.31, -0.38, 0.53          # l'écart des assiettes, la première, leur rang
ZT, XT = 0.18, 0.5                       # le plateau du client


def decrire():
    o = Objet('boulangerie_dedans', "L'intérieur de la boulangerie", image=1024, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(mur='#F4E6CC', motif='#EAD4AC', carreau='#E9D5B0', carreau2='#D8BE96', plinthe='#2F6F6A', boiserie='#2F6F6A',
                   boiserie2='#245652', sol='#D9B48A', sol2='#C2966A', bois='#B5824E', joint='#8A5F38', etagere='#9A6B40',
                   ciel='#BFE0F2', maison='#F2C9A8', maison2='#E3D3F0', toit='#C0533A', vitre='#6E9DB8', volet='#4F8A3C', pave='#CDBB98',
                   brique='#B9694A', brique2='#A3573C', mortier='#D9B79A', fer='#3D4148', feu='#FFB040', feu2='#F2682A', noir='#3A2418',
                   assiette='#FBF6EC', filet='#3E7DB8', etiq='#FFF9EC', osier='#C99466', osier2='#9A6B40', pain='#D9964A', croute='#B8702F',
                   clair='#F0C27A', farine='#FBF7EE', pate='#F3E2BC', or_='#C8913A', marche='#C49264', tapis='#C8573F', rouge='#E0414B')

    def papier(P, u):
        y = P[:, 1]
        col = np.tile(K['mur'], (len(P), 1))
        col[(((u + 0.09 * (np.floor(y / 0.18) % 2)) / 0.18) % 1 < 0.14) & ((y / 0.18) % 1 < 0.14)] = K['motif']
        bas = y < 0.95
        k = (np.floor(u / 0.12) + np.floor(y / 0.12)) % 2 == 0
        col[bas] = K['carreau']
        col[bas & k] = K['carreau2']
        col[np.abs(y - 0.96) < 0.02] = K['boiserie']
        col[y < 0.07] = K['plinthe']
        return col

    # ─── Le mur de la rue : la porte vitrée et la vitrine, vues du dedans ─────────────────────
    ep, zf = 0.05, FOND
    px0, px1, ph = PORTE
    vx0, vx1, vy0, vy1 = VIT
    for i, (xa, xb, ya, yb) in enumerate([(GAUCHE, px0, 0, HAUT), (px1, vx0, 0, HAUT), (vx1, DROITE, 0, HAUT), (px0, px1, ph, HAUT), (vx0, vx1, 0, vy0), (vx0, vx1, vy1, HAUT)]):
        o.forme(Bo(f'rue{i}', None, V((xa + xb) / 2, (ya + yb) / 2, zf - ep / 2), V((xb - xa) / 2, (yb - ya) / 2, ep / 2), paint=lambda P: papier(P, P[:, 0])))

    def dehors(P):
        x, y = P[:, 0], P[:, 1]
        col = np.tile(K['ciel'], (len(P), 1))
        for cx, l, h, mur in ((-1.75, 0.62, 1.42, 'maison2'), (-0.35, 0.72, 1.3, 'maison'), (1.05, 0.62, 1.45, 'maison2')):
            m = np.abs(x - cx) < l
            col[m & (y < h)] = K[mur]
            col[m & (y >= h) & (y < h + 0.4 - np.abs(x - cx) * 0.55)] = K['toit']
            for s in (-1, 1):
                f = np.abs(x - cx - s * l * 0.5)
                col[(f < 0.17) & (np.abs(y - h + 0.36) < 0.16)] = K['volet']
                col[(f < 0.1) & (np.abs(y - h + 0.36) < 0.15)] = K['vitre']
        col[y < 0.42] = K['pave']
        return col
    o.forme(Bo('dehors', None, V(-0.3, 1.0, zf - 0.55), V(2.6, 1.1, 0.01), paint=dehors))
    o.forme(Bo('trottoir', None, V(-0.3, -0.01, zf - 0.3), V(2.6, 0.01, 0.27), couleur=K['pave']))
    # Les cadres ; la porte : des petits bois et une barre (on voit la rue à travers).
    def cadre(nom, x0, x1, y0, y1, e=0.035):
        for i, (a, b) in enumerate((((x0, y0), (x1, y0)), ((x0, y1), (x1, y1)), ((x0, y0), (x0, y1)), ((x1, y0), (x1, y1)))):
            c = V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, zf)
            o.forme(Bo(f'{nom}{i}', None, c, V(abs(b[0] - a[0]) / 2 + e, abs(b[1] - a[1]) / 2 + e, 0.04), couleur=K['boiserie']))
    cadre('cadre_porte', px0, px1, 0.02, ph)
    cadre('cadre_vitrine', vx0, vx1, vy0, vy1)
    o.forme(Bo('porte_bas', None, V((px0 + px1) / 2, 0.35, zf), V((px1 - px0) / 2, 0.33, 0.022), paint=lattes(K['boiserie'], K['boiserie2'], 0, 0.13, part=0.08)))
    o.forme(Bo('porte_milieu', None, V((px0 + px1) / 2, 1.0, zf), V(0.018, 0.7, 0.018), couleur=K['boiserie']))
    o.forme(Bo('porte_travers', None, V((px0 + px1) / 2, 1.2, zf), V((px1 - px0) / 2, 0.018, 0.018), couleur=K['boiserie']))
    o.forme(E('poignee', None, V(px1 - 0.08, 0.86, zf + 0.045), V(0.028, 0.028, 0.025), couleur=K['or_'], maille=0.5))
    o.forme(Bo('vitrine_milieu', None, V((vx0 + vx1) / 2, (vy0 + vy1) / 2, zf), V(0.018, (vy1 - vy0) / 2, 0.018), couleur=K['boiserie']))
    o.forme(Cy('clochette', None, V(px1 - 0.14, ph + 0.04, zf + 0.1), V(px1 - 0.14, ph + 0.13, zf + 0.1), 0.045, 0.016, couleur=K['or_'], cotes=12))
    # Le rideau court de la vitrine, et la tablette où des pains attendent dos à nous.
    o.forme(Bo('tablette', None, V((vx0 + vx1) / 2, vy0 + 0.01, zf + 0.14), V((vx1 - vx0) / 2 + 0.05, 0.016, 0.13), couleur=K['etagere']))
    for k in range(5):
        o.forme(E(f'boule{k}', None, V(vx0 + 0.17 + k * 0.29, vy0 + 0.085, zf + 0.14), V(0.1, 0.068, 0.085), couleur=K['pain'] if k % 2 else K['croute'], maille=0.45))
    for k in range(8):
        o.forme(Bo(f'feston{k}', None, V(vx0 + 0.09 + k * 0.188, vy1 - 0.05, zf + 0.05), V(0.09, 0.075, 0.006), couleur=K['rouge'] if k % 2 else K['farine']))

    # ─── Les murs de côté, le sol, le plafond ─────────────────────────────────────────────────
    zm, dz = (FOND + AVANT) / 2, (AVANT - FOND) / 2
    for nom, x in (('gauche', GAUCHE - 0.03), ('droite', DROITE + 0.03)):
        o.forme(Bo(nom, None, V(x, HAUT / 2, zm), V(0.03, HAUT / 2, dz), paint=lambda P: papier(P, P[:, 2])))
    def carrelage(P):
        col = np.tile(K['sol'], (len(P), 1))
        col[(np.floor(P[:, 0] / 0.32) + np.floor(P[:, 2] / 0.32)) % 2 == 0] = K['sol2']
        return col
    o.forme(Bo('sol', None, V((GAUCHE + DROITE) / 2, -0.01, zm), V((DROITE - GAUCHE) / 2, 0.01, dz), paint=carrelage))
    o.forme(Bo('plafond', None, V((GAUCHE + DROITE) / 2, HAUT + 0.02, zm), V((DROITE - GAUCHE) / 2, 0.02, dz), couleur=K['etagere']))
    for k in range(4):
        o.forme(Bo(f'poutre{k}', None, V(GAUCHE + 0.55 + k * 1.15, HAUT - 0.05, zm), V(0.06, 0.06, dz), couleur=K['joint']))

    # ─── Les étagères à pains, à gauche ────────────────────────────────────────────────────────
    for r, y in enumerate((0.75, 1.12, 1.49)):
        o.forme(Bo(f'etagere{r}', None, V(GAUCHE + 0.14, y, -0.75), V(0.14, 0.018, 0.75), couleur=K['etagere']))
        for k in range(5):
            z = -1.32 + k * 0.29
            if r == 1:
                for j in range(2):
                    o.forme(C(f'long{r}{k}{j}', None, V(GAUCHE + 0.06, y + 0.045 + j * 0.045, z + 0.03 * j), V(GAUCHE + 0.24, y + 0.045 + j * 0.045, z), 0.028, couleur=K['pain'] if j else K['croute'], maille=0.4))
            else:
                o.forme(E(f'miche{r}{k}', None, V(GAUCHE + 0.15, y + 0.085, z), V(0.1, 0.068, 0.11), couleur=K['clair'] if (k + r) % 2 else K['pain'], maille=0.45))

    # ─── Le four de briques, à droite au fond, et le pétrin de Rosalie ─────────────────────────
    fx, fz = 1.98, -1.9
    def briques(P):
        rang = np.floor(P[:, 1] / 0.085)
        col = np.tile(K['brique'], (len(P), 1))
        u = (P[:, 0] + P[:, 2]) / 0.2 + 0.5 * (rang % 2)
        col[(np.floor(u) + rang) % 3 == 0] = K['brique2']
        col[((P[:, 1] / 0.085) % 1 < 0.12) | (u % 1 < 0.05)] = K['mortier']
        return col
    o.forme(Bo('four', None, V(fx, 0.75, fz), V(0.5, 0.75, 0.42), paint=briques))
    o.forme(Bo('hotte', None, V(fx, 1.9, fz - 0.05), V(0.3, 0.42, 0.3), paint=briques))
    o.forme(Bo('four_tablette', None, V(fx, 0.68, fz + 0.44), V(0.42, 0.025, 0.05), couleur=K['fer']))
    o.forme(Cy('gueule', None, V(fx, 0.92, fz + 0.4), V(fx, 0.92, fz + 0.425), 0.25, couleur=K['noir'], cotes=22))
    for k, (dx, h) in enumerate(((-0.12, 0.13), (-0.04, 0.2), (0.05, 0.16), (0.13, 0.11))):
        o.forme(E(f'flamme{k}', None, V(fx + dx, 0.78 + h / 2, fz + 0.43), V(0.045, h / 2 + 0.02, 0.012), couleur=K['feu'] if k % 2 else K['feu2'], maille=0.5))
    o.forme(T('arc', None, V(fx, 0.92, fz + 0.425), 0.265, 0.03, R=Rx(np.pi / 2), couleur=K['mortier'], maille=0.7))
    tx, tz, th = 1.6, -0.54, 0.62
    o.forme(Bo('petrin', None, V(tx, th - 0.03, tz), V(0.55, 0.03, 0.24), paint=lattes(K['bois'], K['joint'], 0, 0.16, part=0.05)))
    for i, (sx, sz) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))):
        o.forme(Bo(f'pied{i}', None, V(tx + sx * 0.5, (th - 0.06) / 2, tz + sz * 0.19), V(0.03, (th - 0.06) / 2, 0.03), couleur=K['joint']))
    o.forme(E('farine', None, V(tx, th, tz), V(0.38, 0.006, 0.17), couleur=K['farine'], maille=0.5))
    o.forme(E('pate', None, V(tx - 0.06, th + 0.045, tz), V(0.15, 0.06, 0.12), couleur=K['pate'], maille=0.7))
    o.forme(C('rouleau', None, V(tx + 0.18, th + 0.03, tz - 0.08), V(tx + 0.4, th + 0.03, tz + 0.06), 0.028, couleur=K['etagere'], maille=0.6))

    # ─── Le comptoir, les assiettes et leurs étiquettes, le plateau du client ──────────────────
    x0, x1, z0, z1, h = COMPTOIR['x0'], COMPTOIR['x1'], COMPTOIR['z0'], COMPTOIR['z1'], COMPTOIR['h']
    o.forme(Bo('comptoir', None, V((x0 + x1) / 2, h / 2 - 0.02, (z0 + z1) / 2), V((x1 - x0) / 2 - 0.04, h / 2 - 0.02, (z1 - z0) / 2 - 0.05), paint=lattes(K['bois'], K['joint'], 0, 0.155, part=0.06)))
    o.forme(Bo('dessus', None, V((x0 + x1) / 2, h - 0.02, (z0 + z1) / 2), V((x1 - x0) / 2, 0.02, (z1 - z0) / 2), couleur=K['boiserie']))
    for i, nom in enumerate(PRODUITS):
        x = X0 + i * PAS
        # Une assiette penchée vers nous sur un petit gradin, et son étiquette debout au bord du comptoir.
        o.forme(Cy(f'assiette{i}', None, V(x, h, ZP - 0.07), V(x, h + 0.016, ZP - 0.07), 0.11, 0.14, couleur=K['assiette'], cotes=24))
        o.forme(T(f'lisere{i}', None, V(x, h + 0.016, ZP - 0.07), 0.137, 0.005, couleur=K['filet'], maille=0.6))
        o.accroche(f'assiette.{nom}', (x, h + 0.016, ZP - 0.07), normale=(0, 1, 0), haut=(0, 0, -1))
        c, n, ht = V(x, h + 0.005, z1 + 0.012), V(0, 0.35, 0.937), V(0, 0.937, -0.35)
        o.forme(Bo(f'etiq{i}', None, c, V(0.146, 0.085, 0.006), R=Rx(-0.357), couleur=K['etiq']))
        o.etiquette(f'prix.{nom}', c + n * 0.008, 0.284, 0.162, normale=n, haut=ht)
        o.zone(nom, (x, h + 0.02, ZP + 0.02), (PAS / 2 - 0.005, 0.17, 0.2))
    o.forme(Bo('plateau', None, V(XT, h + 0.01, ZT), V(0.47, 0.01, 0.1), couleur=K['etagere']))
    for i, (cx, cz, lx, lz) in enumerate(((XT, ZT - 0.1, 0.48, 0.01), (XT, ZT + 0.1, 0.48, 0.01), (XT - 0.47, ZT, 0.01, 0.1), (XT + 0.47, ZT, 0.01, 0.1))):
        o.forme(Bo(f'rebord{i}', None, V(cx, h + 0.022, cz), V(lx, 0.022, lz), couleur=K['joint']))
    for k in range(5):
        x = XT + (k - 2) * 0.18
        o.accroche(f'place.{k}', (x, h + 0.02, ZT), normale=(0, 1, 0), haut=(0, 0, -1))
        o.zone(f'place.{k}', (x, h + 0.09, ZT), (0.089, 0.09, 0.1))
    # La marche des clients (les plus petits montent dessus), et un tapis jusqu'à la porte.
    o.forme(Bo('marche', None, V(XT, 0.1, z0 - 0.31), V(0.42, 0.1, 0.24), paint=lattes(K['marche'], K['joint'], 0, 0.21, part=0.05)))
    o.forme(Bo('tapis', None, V(-0.75, 0.002, -1.35), V(0.55, 0.003, 0.8), couleur=K['tapis']))

    o.place('plume', (-0.95, 0.55), 0.95)
    o.place('client', (XT, z0 - 0.35), 0.0, y=0.2)
    o.place('attend1', (-0.45, -0.95), 0.35)
    o.place('attend2', (-1.2, -1.35), 0.5)
    o.place('porte', ((px0 + px1) / 2, FOND + 0.3), 0.3)
    o.place('rosalie', (tx - 0.02, tz - 0.5), -0.25)
    return o

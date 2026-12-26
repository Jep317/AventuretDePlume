# Le décor de la poste du village : la pièce entière (trois murs, plancher, poutres), les casiers à
# lettres et leur meuble à tiroirs, un comptoir, un tapis, la fenêtre à rideaux (à gauche), la double porte
# grande ouverte sur le village (à droite), et ce qui tient aux murs : horloge, tableau de liège, patère.
# Les objets posés (bureau, étagères, fauteuil, plante…) sont à part (poste_*.py, scene/poste.decor.json). Un décor est un objet comme un autre (formes, peinture, volumes surveillés) :
# ce qui a une forme se fabrique à l'atelier ; la lumière et la caméra restent au jeu (three.js).
# Repère : x vers la droite de l'image, z vers le spectateur. Le coin est derrière et à gauche ; le
# milieu de la pièce (où jouent les personnages) est à l'origine.
# Aucun nom ni texte n'est écrit sur le décor : ce qui se lit dans le jeu attend la relecture de Jérémie.
import math

import numpy as np

from fabrique.base import Bo, C, E, T, V, Rx, Ry, Rz
from fabrique.ouvrage import Objet
from objets._casier import cases

FOND, GAUCHE, DROITE = -1.25, -1.6, 1.8   # où sont les trois murs
AVANT = 4.3                          # le bord des murs de côté, derrière la caméra du plan large (3,0 avant le lot ED1 : le mur
                                     # de gauche s'arrêtait dans le champ, et le vieux meuble poussé sortait de la pièce)
TRAPPE = (-1.56, -1.14, 2.38, 2.93)  # le trou du plancher sous le vieux meuble (de x, à x, de z, à z), sur les joints des planches :
                                     # fermé par poste_planche (scene/poste.decor.json), il ne se voit pas
PORTE = (-0.56, 0.56, 1.4)            # la double porte du mur de droite : de z, à z, hauteur (Plume et Margot, ailes
                                     # ouvertes, y passent sans frôler : 21/12, une porte simple les cognait)
FEN = (-0.35, 1.15, 0.33, 0.3)       # la fenêtre du mur de gauche : z, y du milieu, demi-largeur, demi-hauteur
LARGEUR, HAUTEUR = 3.4, 1.9          # le mur du fond


def peindre_plancher(P, K):
    """Les planches du sol (repère de la poste) : commun au plancher et à la planche mobile (poste_planche)."""
    col = np.tile(K['planche'], (len(P), 1))
    u = (P[:, 2] - FOND) / 0.11
    col[(u % 1) < 0.06] = K['rainure']
    decale = np.floor(u) * 0.37
    col[(((P[:, 0] + decale) / 0.9) % 1) < 0.012] = K['rainure']
    return col


def decrire():
    o = Objet('poste', 'Poste du village', image=2048, mode='assemble', lisse=False)
    K = o.couleurs(papier='#F2E2C2', motif='#E3CDA4', lambris='#B98A5E', joint='#9C6F47', plinthe='#7E5536',
                   bois='#B07A4F', fonce='#5A3B25', tapis='#C8573F', bordure='#EBC37E', sol='#D7B88E',
                   ciel='#BFE0F2', cadre='#8C5E3A', colline='#8DBF6A', toit='#C8573F', maison='#F4E8D0',
                   rideau='#B8432F', rideau2='#D9654B', poutre='#6E4A2E', plafond='#8A6040', planche='#C49264',
                   rainure='#9E7046', dehors='#CDBB98', pave='#B7A47F', herbe='#93C46E', feuille='#5E9E48', tronc='#7A5233',
                   liege='#C9965A', note1='#F6EFA0', note2='#F2B8C6', note3='#BFE3F0', epingle='#D04A3A',
                   cadran='#FBF4E2', aiguille='#3A2A1E', laiton='#C9A040', casquette='#3D5F95', visiere='#26344F',
                   parapluie='#2F4A7A', vert='#3F8A5A', paillasson='#7C9A5A', tiroir='#9E6A42', bouton='#E3C27A',
                   clair='#9A6840', creux='#5A3B25', tranche='#B98358', etiquette='#EBC37E', paquet='#D9B98A', pli='#F3E6C8', ficelle='#8C5E3A')
    o.decor()
    # On n'est jamais derrière les murs, sous le plancher, ni au-dessus du plafond.
    def cachee(C, n):
        return (((C[:, 2] < FOND - 0.001) | (C[:, 0] < GAUCHE - 0.059) & (C[:, 0] > GAUCHE - 0.07) | (C[:, 0] > DROITE + 0.059) & (C[:, 0] < DROITE + 0.07) | (C[:, 1] > HAUTEUR + 0.001) | (n[:, 1] < -0.9))
                & (C[:, 0] < DROITE + 0.07))
    o.nettete(cachee)

    def mur(P, u):
        # papier peint à petits losanges au-dessus, lambris de bois en bas, plinthe.
        y = P[:, 1]
        col = np.tile(K['papier'], (len(P), 1))
        los = (np.abs(((u * 9) % 1) - 0.5) + np.abs(((y * 9) % 1) - 0.5)) < 0.07
        col[los] = K['motif']
        bas = y < 0.5
        col[bas] = K['lambris']
        col[bas & ((u * 7.5) % 1 < 0.05)] = K['joint']
        col[np.abs(y - 0.5) < 0.012] = K['joint']
        col[y < 0.06] = K['plinthe']
        return col

    def fond(P):
        return mur(P, P[:, 0])

    def cote(P):
        # Le mur de gauche est percé d'une vraie fenêtre (21/12, la poste quartier général : Margot entre par là la
        # nuit de la tempête) ; le village se voit dehors, sur un fond peint (« dehors_fenetre »).
        return mur(P, P[:, 2])

    def plancher(P):
        return peindre_plancher(P, K)

    o.forme(Bo('mur_fond', None, V(0.1, HAUTEUR / 2, FOND - 0.03), V(LARGEUR / 2, HAUTEUR / 2, 0.03), paint=fond, proxy='meuble', partie='meuble'))
    fz, fy, fl, fh = FEN
    for nom, (za, zb, ya, yb) in (('mur_gauche', (FOND, fz - fl, 0, HAUTEUR)), ('mur_gauche_avant', (fz + fl, AVANT, 0, HAUTEUR)),
                                  ('allege', (fz - fl, fz + fl, 0, fy - fh)), ('linteau_fenetre', (fz - fl, fz + fl, fy + fh, HAUTEUR))):
        o.forme(Bo(nom, None, V(GAUCHE - 0.03, (ya + yb) / 2, (za + zb) / 2), V(0.03, (yb - ya) / 2, (zb - za) / 2), paint=cote, proxy='meuble', partie='meuble'))

    # Dehors, par la fenêtre : l'herbe, puis un fond peint (ciel, colline, deux maisons à toit rouge, un arbre, un nuage).
    XD = GAUCHE - 0.9
    def dehors_fenetre(P):
        z, y = P[:, 2] - fz, P[:, 1]
        col = np.tile(K['ciel'], (len(P), 1))
        col[y < 0.95 + 0.12 * np.cos(z * 3.1) + 0.05 * np.cos(z * 7 + 1)] = K['colline']
        for mz, my, l in ((-0.3, 0.95, 0.17), (0.32, 0.9, 0.14)):
            col[(np.abs(z - mz) < l) & (y > my - 0.25) & (y < my)] = K['maison']
            col[(np.abs(z - mz) < l * 0.35) & (y > my - 0.25) & (y < my - 0.12)] = K['cadre']
            col[(y >= my) & (y < my + 0.17 - np.abs(z - mz) * 0.9)] = K['toit']
        col[((z - 0.05) / 0.025) ** 2 + ((y - 0.95) / 0.3) ** 2 < 1] = K['tronc']
        col[((z - 0.05) / 0.16) ** 2 + ((y - 1.28) / 0.16) ** 2 < 1] = K['feuille']
        col[((z + 0.1) / 0.22) ** 2 + ((y - 1.7) / 0.07) ** 2 < 1] = K['maison']
        return col
    o.forme(Bo('dehors_fenetre', None, V(XD, 1.1, fz), V(0.02, 1.1, 1.1), paint=dehors_fenetre))
    o.forme(Bo('herbe_fenetre', None, V((XD + GAUCHE) / 2 - 0.03, -0.01, fz), V((GAUCHE - XD) / 2, 0.008, 1.1), couleur=K['herbe']))


    # Le plancher (sous le tapis), le plafond et ses poutres.
    tx0, tx1, tz0, tz1 = TRAPPE
    for nom, (xa, xb, za, zb) in (('plancher', (GAUCHE, DROITE, FOND, tz0)), ('plancher_avant', (GAUCHE, DROITE, tz1, AVANT)),
                                  ('plancher_mur', (GAUCHE, tx0, tz0, tz1)), ('plancher_trappe', (tx1, DROITE, tz0, tz1))):
        # (dessus à 0 : à -1 mm il se battait avec le sol commun de rendu.ts, qui effaçait ses joints par plaques)
        o.forme(Bo(nom, None, V((xa + xb) / 2, -0.005, (za + zb) / 2), V((xb - xa) / 2, 0.005, (zb - za) / 2), paint=plancher))
    o.forme(Bo('plafond', None, V((GAUCHE + DROITE) / 2, HAUTEUR + 0.02, (FOND + AVANT) / 2), V((DROITE - GAUCHE) / 2, 0.02, (AVANT - FOND) / 2), couleur=K['plafond']))
    for i, z in enumerate((-0.95, -0.35, 0.25, 0.85, 1.45, 2.05, 2.65, 3.25, 3.85)):
        o.forme(Bo(f'poutre{i}', None, V((GAUCHE + DROITE) / 2, HAUTEUR - 0.05, z), V((DROITE - GAUCHE) / 2, 0.05, 0.06), couleur=K['poutre']))

    # Le mur de droite, percé de la porte ouverte sur le village.
    z0, z1, hp = PORTE
    def droit(P):
        return mur(P, -P[:, 2])
    xm = DROITE + 0.03
    o.forme(Bo('mur_droit_fond', None, V(xm, HAUTEUR / 2, (FOND + z0) / 2), V(0.03, HAUTEUR / 2, (z0 - FOND) / 2), paint=droit, proxy='meuble', partie='meuble'))
    o.forme(Bo('mur_droit_avant', None, V(xm, HAUTEUR / 2, (z1 + AVANT) / 2), V(0.03, HAUTEUR / 2, (AVANT - z1) / 2), paint=droit, proxy='meuble', partie='meuble'))
    o.forme(Bo('linteau', None, V(xm, (hp + HAUTEUR) / 2, (z0 + z1) / 2), V(0.03, (HAUTEUR - hp) / 2, (z1 - z0) / 2), paint=droit))
    for i, z in enumerate((z0, z1)):
        o.forme(Bo(f'chambranle{i}', None, V(DROITE - 0.01, hp / 2, z), V(0.05, hp / 2 + 0.03, 0.03), couleur=K['cadre'], proxy='meuble', partie='meuble'))
    o.forme(Bo('chambranle_haut', None, V(DROITE - 0.01, hp + 0.03, (z0 + z1) / 2), V(0.05, 0.03, (z1 - z0) / 2 + 0.06), couleur=K['cadre'], proxy='meuble', partie='meuble'))
    # Les deux battants, ouverts en grand vers le dehors et rabattus à plat contre le mur, de part et d'autre : de
    # l'intérieur on ne les voit pas (de face, un battant à angle droit se lisait comme une porte fermée) et rien ne
    # dépasse dans le passage. Vue de la place, la même double porte : _village.facade(porte_double=True).
    larg = (z1 - z0) / 2 - 0.01
    for i, (z, s_) in enumerate(((z0, -1), (z1, 1))):
        cb = V(DROITE + 0.09, hp / 2, z + s_ * (0.04 + larg / 2))
        def battant(P, cb=cb):
            q = P - cb
            col = np.tile(K['bois'], (len(P), 1))
            col[((q[:, 2] + larg / 2) / (larg / 3)) % 1 < 0.05] = K['fonce']
            col[np.abs(np.abs(q[:, 1]) - hp * 0.28) < 0.015] = K['fonce']
            return col
        o.forme(Bo(f'battant{i}', None, cb, V(0.02, hp / 2 - 0.02, larg / 2), paint=battant, proxy='meuble', partie='meuble'))
        o.forme(E(f'poignee{i}', None, cb + V(0.03, -0.05, s_ * (larg / 2 - 0.07)), V(0.018, 0.018, 0.018), couleur=K['laiton']))
    # Le paillasson devant la porte (trop fin pour être surveillé).
    def natte(P):
        col = np.tile(K['paillasson'], (len(P), 1))
        q = P - V(DROITE - 0.3, 0, (z0 + z1) / 2)
        col[(np.abs(q[:, 0]) > 0.14) | (np.abs(q[:, 2]) > 0.35)] = K['fonce']
        col[(np.abs(np.abs(q[:, 0]) - 0.07) < 0.008) & (np.abs(q[:, 2]) < 0.31)] = K['bordure']
        return col
    o.forme(Bo('paillasson', None, V(DROITE - 0.3, 0.003, (z0 + z1) / 2), V(0.17, 0.004, 0.38), paint=natte))

    # Dehors, par la porte : un chemin pavé, l'herbe, une maison, un arbre, le ciel.
    def chemin(P):
        col = np.tile(K['herbe'], (len(P), 1))
        dans = np.abs(P[:, 2] - (z0 + z1) / 2 + (P[:, 0] - DROITE) * 0.25) < 0.45
        col[dans] = K['dehors']
        pave = dans & ((((P[:, 0] * 8) % 1) < 0.08) | ((((P[:, 2] + np.floor(P[:, 0] * 8) * 0.5 / 8) * 8) % 1) < 0.08))
        col[pave] = K['pave']
        return col
    o.forme(Bo('dehors', None, V(DROITE + 1.6, -0.01, -0.4), V(1.5, 0.008, 1.9), paint=chemin))
    o.forme(Bo('ciel', None, V(DROITE + 3.2, 1.6, -0.6), V(0.05, 1.8, 2.6), couleur=K['ciel']))
    def facade(P):
        col = np.tile(K['maison'], (len(P), 1))
        q = P - V(DROITE + 1.9, 0, -1.3)
        col[(np.abs(q[:, 2] - 0.1) < 0.12) & (q[:, 1] < 0.55)] = K['cadre']
        col[(np.abs(np.abs(q[:, 2] + 0.25) - 0.0) < 0.12) & (np.abs(q[:, 1] - 0.75) < 0.12)] = K['ciel']
        return col
    o.forme(Bo('maison', None, V(DROITE + 1.9, 0.55, -1.3), V(0.4, 0.55, 0.5), paint=facade))
    o.forme(Bo('toit', None, V(DROITE + 1.9, 1.1, -1.3), V(0.45, 0.36, 0.36), R=Rx(math.pi / 4), couleur=K['toit']))
    o.forme(C('tronc', None, V(DROITE + 1.1, 0.0, 0.6), V(DROITE + 1.1, 0.9, 0.6), 0.05, 0.04, couleur=K['tronc']))
    for i, (dx, dy, dz, r) in enumerate(((0, 1.15, 0, 0.32), (-0.18, 1.0, 0.15, 0.22), (0.2, 1.05, -0.12, 0.24))):
        o.forme(E(f'feuillage{i}', None, V(DROITE + 1.1 + dx, dy, 0.6 + dz), V(r, r * 0.9, r), couleur=K['feuille']))
    for i, (x, z, r) in enumerate(((DROITE + 0.6, -1.1, 0.16), (DROITE + 0.95, -1.4, 0.2), (DROITE + 2.4, 0.2, 0.25))):
        o.forme(E(f'haie{i}', None, V(x, r * 0.7, z), V(r, r * 0.8, r), couleur=K['herbe']))

    # La fenêtre de gauche, en relief : cadre, croisillon, appui, tringle et rideaux noués.
    # Le croisillon est sur les deux battants (poste_fenetre_battant, posés par scene/poste.decor.json) : ils s'ouvrent.
    xf = GAUCHE + 0.015
    for i, (dz, dy, rz, ry) in enumerate(((0, fh + 0.02, fl + 0.04, 0.025), (0, -fh - 0.02, fl + 0.04, 0.025), (fl + 0.02, 0, 0.025, fh), (-fl - 0.02, 0, 0.025, fh))):
        o.forme(Bo(f'cadre{i}', None, V(xf, fy + dy, fz + dz), V(0.02, ry, rz), couleur=K['cadre']))
    o.forme(Bo('appui_fenetre', None, V(GAUCHE + 0.06, fy - fh - 0.06, fz), V(0.06, 0.02, fl + 0.08), couleur=K['bois']))
    o.forme(C('tringle', None, V(GAUCHE + 0.07, fy + fh + 0.1, fz - fl - 0.3), V(GAUCHE + 0.07, fy + fh + 0.1, fz + fl + 0.3), 0.012, couleur=K['laiton']))
    for i, s_ in enumerate((-1, 1)):
        zr = fz + s_ * (fl + 0.12)          # assez écartés pour que les battants s'ouvrent sans les traverser
        def drape(P, zr=zr):
            col = np.tile(K['rideau'], (len(P), 1))
            col[np.sin((P[:, 2] - zr) * 90) > 0.3] = K['rideau2']
            return col
        o.forme(C(f'rideau_haut{i}', None, V(GAUCHE + 0.08, fy + fh + 0.08, zr), V(GAUCHE + 0.08, fy + 0.05, zr - s_ * 0.02), 0.13, 0.06, plat=0.35, face=V(1, 0, 0), paint=drape))
        o.forme(C(f'rideau_bas{i}', None, V(GAUCHE + 0.08, fy + 0.05, zr - s_ * 0.02), V(GAUCHE + 0.08, fy - fh - 0.25, zr + s_ * 0.03), 0.06, 0.15, plat=0.35, face=V(1, 0, 0), paint=drape))
        o.forme(T(f'embrasse{i}', None, V(GAUCHE + 0.08, fy + 0.05, zr - s_ * 0.02), 0.05, 0.012, couleur=K['bordure']))
    # (le pot de géranium a quitté l'appui : les battants s'ouvrent vers l'intérieur)

    # Les casiers à lettres, contre le mur du fond : une caisse de bois, trois colonnes, deux rangées.
    cx, cy, lx, ly, lz = 0.45, 1.12, 0.5, 0.33, 0.14
    z0 = FOND + lz

    # Les cases sont creuses (objets/_casier.py), le volume reste le bloc plein ; le tri à venir (deux paquets ficelés, des plis
    # debout) attend dans quatre d'entre elles.
    o.volume(Bo('casiers', None, V(cx, cy, z0), V(lx, ly, lz), couleur=K['bois'], proxy='meuble', partie='meuble'))
    cl, ch = 2 * lx / 3, ly
    cases(o, 'casiers', (cx, cy, z0), (lx, ly, lz), 3, 2, bord=0.07 * cl, bas=0.1 * ch, haut=0.1 * ch, K=K, fond=0.03, etiquette=(0.4 * cl, 0.075 * ch, 0.0015))
    for i, (c, r, l, h) in enumerate(((0, 1, 0.075, 0.045), (2, 0, 0.06, 0.06))):
        x, y = cx - lx + (c + 0.5) * cl, cy - ly + (r + 0.1) * ch + h
        o.forme(Bo(f'paquet{i}', None, V(x, y, z0 + 0.02), V(l, h, 0.07), R=Ry(0.12 - 0.3 * i), couleur=K['paquet']))
        o.forme(Bo(f'ficelle{i}', None, V(x, y, z0 + 0.02), V(0.004, h + 0.001, 0.071), R=Ry(0.12 - 0.3 * i), couleur=K['ficelle']))
    for i, (c, r, k) in enumerate(((1, 1, 4), (1, 0, 3))):
        for j in range(k):
            x = cx - lx + (c + 0.5) * cl + (j - k / 2) * 0.03
            o.forme(Bo(f'pli{i}{j}', None, V(x, cy - ly + (r + 0.1) * ch + 0.057, z0 + 0.02), V(0.004, 0.055 - 0.004 * (j % 2), 0.08), R=Rz(-0.06), couleur=K['pli'] if j % 3 else K['paquet']))

    # Sous les casiers, un meuble à tiroirs (deux rangées de trois).
    # Chaque tiroir est une façade posée sur le meuble (7 mm), avec sa plaque de laiton.
    o.forme(Bo('meuble_bas', None, V(cx, 0.36, FOND + 0.125), V(lx, 0.36, 0.125), couleur=K['bois'], proxy='meuble', partie='meuble'))
    for r in range(2):
        for c in range(3):
            x, bas_, haut_ = cx - lx + (c + 0.5) * cl, max(0.06, 0.35 * (r + 0.1)), 0.35 * (r + 0.9)
            o.forme(Bo(f'tiroir{r}{c}', None, V(x, (bas_ + haut_) / 2, FOND + 0.25), V(0.44 * cl, (haut_ - bas_) / 2, 0.007), couleur=K['tiroir']))
            o.forme(Bo(f'bouton{r}{c}', None, V(x, 0.35 * (r + 0.5), FOND + 0.259), V(0.05 * cl, 0.0245, 0.004), couleur=K['bouton']))
    o.forme(Bo('dessus_bas', None, V(cx, 0.735, FOND + 0.135), V(lx + 0.02, 0.015, 0.135), couleur=K['fonce']))

    # L'horloge et le tableau de liège, au-dessus du comptoir ; la patère, sur le mur de droite.
    def cadran(P):
        q = P - V(1.3, 1.58, FOND + 0.03)
        col = np.tile(K['cadran'], (len(P), 1))
        a = np.arctan2(q[:, 0], q[:, 1])
        r = np.hypot(q[:, 0], q[:, 1])
        col[(r > 0.085) & ((np.abs(((a / (2 * math.pi) * 12) % 1) - 0.5) > 0.45))] = K['aiguille']
        col[(np.abs(q[:, 0]) < 0.006) & (q[:, 1] > 0) & (q[:, 1] < 0.07)] = K['aiguille']
        col[(np.abs(q[:, 1] + q[:, 0] * 0.4) < 0.006) & (q[:, 0] > 0) & (q[:, 0] < 0.05)] = K['aiguille']
        return col
    o.forme(E('cadran', None, V(1.3, 1.58, FOND + 0.02), V(0.11, 0.11, 0.02), paint=cadran))
    o.forme(T('tour_horloge', None, V(1.3, 1.58, FOND + 0.025), 0.115, 0.014, R=Rx(math.pi / 2), couleur=K['fonce']))
    def liege(P):
        q = P - V(1.0, 1.15, FOND)
        col = np.tile(K['liege'], (len(P), 1))
        for (nx, ny, c) in ((-0.13, 0.06, 'note1'), (0.0, 0.08, 'note3'), (0.12, 0.04, 'note2'), (-0.08, -0.07, 'note2'), (0.08, -0.07, 'note1')):
            d = (np.abs(q[:, 0] - nx) < 0.05) & (np.abs(q[:, 1] - ny) < 0.045)
            col[d] = K[c]
            col[d & (np.abs(q[:, 1] - ny - 0.012) < 0.004) & (np.abs(q[:, 0] - nx) < 0.035)] = K['aiguille'] * 0.6 + K[c] * 0.4
            col[(np.hypot(q[:, 0] - nx, q[:, 1] - ny - 0.035) < 0.008)] = K['epingle']
        col[(np.abs(q[:, 0]) > 0.21) | (np.abs(q[:, 1]) > 0.15)] = K['cadre']
        return col
    o.forme(Bo('liege', None, V(1.0, 1.15, FOND + 0.012), V(0.23, 0.17, 0.012), paint=liege))
    zp = -0.95
    o.forme(Bo('patere', None, V(DROITE - 0.015, 1.22, zp), V(0.015, 0.03, 0.22), couleur=K['fonce']))
    for i, dz in enumerate((-0.14, 0.0, 0.14)):
        o.forme(C(f'crochet{i}', None, V(DROITE - 0.03, 1.22, zp + dz), V(DROITE - 0.08, 1.25, zp + dz), 0.008, couleur=K['laiton']))
    # la casquette de facteur sur le premier crochet, le parapluie sur le dernier
    o.forme(E('casquette', None, V(DROITE - 0.11, 1.23, zp - 0.14), V(0.06, 0.045, 0.075), R=Rz(0.5), couleur=K['casquette']))
    o.forme(E('visiere', None, V(DROITE - 0.15, 1.19, zp - 0.14), V(0.035, 0.008, 0.06), R=Rz(0.5), couleur=K['visiere']))
    o.forme(T('poignee_parapluie', None, V(DROITE - 0.09, 1.235, zp + 0.14), 0.025, 0.007, R=Rx(math.pi / 2), couleur=K['fonce']))
    o.forme(C('parapluie', None, V(DROITE - 0.09, 1.21, zp + 0.14), V(DROITE - 0.1, 0.62, zp + 0.15), 0.025, 0.05, couleur=K['parapluie']))
    o.forme(C('pointe', None, V(DROITE - 0.1, 0.62, zp + 0.15), V(DROITE - 0.1, 0.55, zp + 0.15), 0.006, couleur=K['laiton']))

    # Le comptoir, à droite, et son plateau.
    o.forme(Bo('comptoir', None, V(1.05, 0.36, FOND + 0.42), V(0.42, 0.36, 0.22), couleur=K['bois'], proxy='meuble', partie='meuble'))
    o.forme(Bo('plateau', None, V(1.05, 0.74, FOND + 0.42), V(0.46, 0.025, 0.26), couleur=K['fonce'], proxy='meuble', partie='meuble'))

    # Le tapis rond (posé sur le sol, trop fin pour être surveillé).
    def tapis(P):
        r = np.hypot(P[:, 0] / 0.95, (P[:, 2] - 0.05) / 0.62)
        col = np.tile(K['tapis'], (len(P), 1))
        col[(np.abs(r - 0.85) < 0.035) | (np.abs(r - 0.55) < 0.025)] = K['bordure']
        return col
    o.forme(E('tapis', None, V(0, 0.0, 0.05), V(0.95, 0.004, 0.62), paint=tapis))
    # Les formes rondes du décor se voient de loin : des mailles grossières suffisent (le poids du
    # modèle suit le nombre de triangles, la peinture est dans l'image).
    for p in o.parts():
        if p.k != 'b':
            p.maille = 1.6 if p.nom == 'tapis' else 0.45
    return o

# Le grenier du moulin (lot T1, repère dans _grenier.py) : plancher, deux pans de toit (voliges), la charpente
# (trois fermes : entrait, arbalétriers, poinçon ; la panne faîtière et deux pannes), les deux pignons (œil-de-bœuf
# peint au fond), la lucarne sur le pan gauche (ouverte : on voit dehors), des sacs, une caisse, une malle.
# Places : « plume » (devant la table, vers -z), « lola » (à la lucarne, vers -x). Accroche « cachette » : sur
# l'entrait du fond, là où Lola a trouvé l'enveloppe.
import numpy as np

from fabrique.base import Bo, Cy, E, Rz, V
from fabrique.ouvrage import Objet
from objets._grenier import DX, DZ, FAITE, JAMBETTE, LUC_BAS, LUC_HAUT, LUC_TOIT, LUC_X, LUC_Z, PENTE, pan
from objets._village import planches


def decrire():
    o = Objet('grenier', 'Le grenier du moulin', image=2048, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(plancher='#9C7A52', joint='#6E5236', volige='#B08A5E', volige2='#94714A', charpente='#7A5A3A',
                   mur='#D9CDB5', pierre='#B5AC9C', ciel='#CFE7F3', colline='#7FAF52', sac='#EFE6D2', sac2='#D8CDB4',
                   caisse='#A07A4E', malle='#6E4B2F', fer='#3D4148', cadre='#F4F0E6', vitre='#BFDCEB')
    # le plancher
    o.forme(Bo('plancher', None, V(0, -0.03, 0), V(DX + 0.05, 0.03, DZ + 0.05), paint=planches(K['plancher'], K['joint'], axe=0, pas=0.16, part=0.06)))
    ang = np.arctan(PENTE)
    lpan = np.hypot(DX, FAITE - JAMBETTE) / 2
    vol = planches(K['volige'], K['volige2'], axe=2, pas=0.12, part=0.08)
    # les petits murs (jambettes)
    for s in (-1, 1):
        o.forme(Bo(f'jambette{s}', None, V(s * (DX + 0.02), JAMBETTE / 2, 0), V(0.02, JAMBETTE / 2, DZ), couleur=K['mur']))
    # les pans du toit : le pan droit d'un seul tenant ; le pan gauche en trois morceaux autour de la lucarne
    cx, cy = DX / 2, (FAITE + JAMBETTE) / 2

    def planche_pan(n, s, z0, z1, y0=JAMBETTE):
        x0 = -pan(y0) if s > 0 else pan(y0)
        xa, ya = (x0 + 0) / 2, (y0 + FAITE) / 2
        lp = np.hypot(abs(x0), FAITE - y0) / 2
        o.forme(Bo(n, None, V(xa, ya + 0.025, (z0 + z1) / 2), V(lp, 0.02, (z1 - z0) / 2), R=Rz(-s * ang), paint=vol))
    planche_pan('pan_droit', 1, -DZ, DZ)
    planche_pan('pan_gauche0', -1, -DZ, LUC_Z[0])
    planche_pan('pan_gauche1', -1, LUC_Z[1], DZ)
    planche_pan('pan_gauche2', -1, LUC_Z[0], LUC_Z[1], y0=LUC_TOIT)
    # la lucarne : allège sous la fenêtre, côtés, plafond, cadre ouvert ; dehors, un ciel et une colline peints
    lz = (LUC_Z[1] - LUC_Z[0]) / 2
    zc = (LUC_Z[0] + LUC_Z[1]) / 2
    xt = pan(LUC_TOIT)
    o.forme(Bo('luc_allege', None, V(LUC_X - 0.04, LUC_BAS / 2, zc), V(0.04, LUC_BAS / 2, lz + 0.04), couleur=K['mur']))
    o.forme(Bo('luc_sol', None, V((LUC_X + pan(JAMBETTE)) / 2, LUC_BAS, zc), V(abs(LUC_X - pan(JAMBETTE)) / 2 + 0.04, 0.012, lz + 0.04), couleur=K['plancher']))
    # Les joues : de dedans, un triangle entre le pan du toit, la fenêtre et le plafond de la lucarne. Une boîte posée À
    # PLAT CONTRE LE PAN, côté dehors (penchée comme lui) : ce qui dépasse est caché par le toit ou par l'allège, on ne
    # voit que le triangle. (Avant : des boîtes droites qui entraient dans la pièce sous le pan, d'où une découpe bizarre.)
    pente = np.array([np.cos(ang), np.sin(ang), 0.0])          # le long du pan gauche, en montant vers le faîtage
    dehors_n = np.array([-np.sin(ang), np.cos(ang), 0.0])      # vers le dehors du toit
    EPAIS = 0.3                                                 # l'épaisseur du mur de la lucarne, jusqu'au paysage
    ep, a0 = 0.4, np.array([-DX, JAMBETTE, 0.0])
    lj = (LUC_TOIT + 0.12 - JAMBETTE) / np.sin(ang)            # du pied du pan jusqu'au-dessus du plafond de la lucarne
    for s, z in ((-1, LUC_Z[0]), (1, LUC_Z[1])):
        c = a0 + pente * lj / 2 + dehors_n * (0.03 + ep / 2)
        o.forme(Bo(f'luc_cote{s}', None, V(c[0], c[1], z + s * 0.02), V(lj / 2, ep / 2, 0.02), R=Rz(ang), couleur=K['mur']))
        # dehors de la fenêtre, l'épaisseur du mur : des côtés droits jusqu'au paysage (on ne voit pas la joue penchée)
        o.forme(Bo(f'luc_tableau{s}', None, V(LUC_X - EPAIS / 2, (LUC_BAS + LUC_TOIT) / 2, z + s * 0.02), V(EPAIS / 2, (LUC_TOIT - LUC_BAS) / 2, 0.02), couleur=K['mur']))
    o.forme(Bo('luc_plafond', None, V((LUC_X - 0.3 + xt) / 2, LUC_TOIT + 0.02, zc), V(abs(xt - LUC_X + 0.3) / 2 + 0.02, 0.02, lz + 0.04), couleur=K['volige']))
    o.forme(Bo('luc_linteau', None, V(LUC_X, (LUC_HAUT + LUC_TOIT) / 2, zc), V(0.04, (LUC_TOIT - LUC_HAUT) / 2, lz), couleur=K['mur']))
    for s in (-1, 1):
        o.forme(Bo(f'luc_cadre{s}', None, V(LUC_X + 0.01, (LUC_BAS + LUC_HAUT) / 2, zc + s * (lz - 0.02)), V(0.03, (LUC_HAUT - LUC_BAS) / 2, 0.02), couleur=K['cadre']))

    def dehors(P):
        col = np.tile(K['ciel'], (len(P), 1))
        h = 0.62 + 0.08 * np.sin(P[:, 2] * 3 + 1) + 0.04 * np.sin(P[:, 2] * 9)
        col[P[:, 1] < h] = K['colline']
        col[(P[:, 1] < h) & (P[:, 1] > h - 0.03)] = K['colline'] * 0.85
        return col
    o.forme(Bo('luc_dehors', None, V(LUC_X - 0.31, (LUC_BAS + LUC_TOIT) / 2, zc), V(0.01, (LUC_TOIT - LUC_BAS) / 2 + 0.02, lz + 0.04), paint=dehors))
    # les pignons : le fond avec l'œil-de-bœuf peint, le devant (derrière qui regarde)
    def pignon(P):
        col = np.tile(K['mur'], (len(P), 1))
        r = np.hypot(P[:, 0], P[:, 1] - 1.1)
        col[np.abs(r - 0.2) < 0.04] = K['pierre']
        dedans = r < 0.16
        col[dedans] = K['vitre']
        col[dedans & ((np.abs(P[:, 0]) < 0.012) | (np.abs(P[:, 1] - 1.1) < 0.012))] = K['cadre']
        col[(np.sin(P[:, 0] * 29) * np.sin(P[:, 1] * 23) > 0.9) & ~dedans] = K['mur'] * 0.93
        return col
    for s, n in ((-1, 'fond'), (1, 'devant')):
        o.forme(Bo(f'pignon_{n}', None, V(0, FAITE / 2, s * (DZ + 0.02)), V(DX, FAITE / 2, 0.02), paint=pignon if s < 0 else (lambda P: np.tile(K['mur'], (len(P), 1)))))
    # la charpente : la panne faîtière, deux pannes, trois fermes
    ch = K['charpente']
    o.forme(Bo('faitiere', None, V(0, FAITE - 0.06, 0), V(0.06, 0.07, DZ), couleur=ch))
    for s in (-1, 1):
        # la panne, plaquée sous les voliges et penchée comme elles : on ne s'y cogne pas la tête
        y = (JAMBETTE + FAITE) / 2
        o.forme(Bo(f'panne{s}', None, V(s * (-pan(y)), y - 0.015, 0), V(0.05, 0.03, DZ), R=Rz(-s * ang), couleur=ch))
    yentrait = 1.28
    for k, z in enumerate((-1.55, 0.0, 1.55)):
        xe = -pan(yentrait)
        o.forme(Bo(f'entrait{k}', None, V(0, yentrait, z), V(xe, 0.055, 0.06), couleur=ch))
        o.forme(Bo(f'poincon{k}', None, V(0, (yentrait + FAITE) / 2, z), V(0.05, (FAITE - yentrait) / 2, 0.05), couleur=ch))
        for s in (-1, 1):
            # La ferme du milieu s'arrête à la panne : plus bas, l'arbalétrier serait à hauteur de tête de chaque côté de la table.
            y0 = (JAMBETTE + FAITE) / 2 if k == 1 else JAMBETTE
            xa = -pan(y0)
            o.forme(Bo(f'arbaletrier{k}{s}', None, V(s * xa / 2, (y0 + FAITE) / 2 - 0.03, z), V(np.hypot(xa, FAITE - y0) / 2, 0.05, 0.055), R=Rz(-s * ang), couleur=ch * 0.95))
    # des sacs de farine, une caisse, une vieille malle (le long des petits murs)
    for k, (x, z, y) in enumerate(((1.35, 1.6, 0.16), (1.25, 1.2, 0.16), (1.32, 1.4, 0.45), (1.4, -1.6, 0.16))):
        o.forme(E(f'sac{k}', None, V(x, y, z), V(0.17, 0.16, 0.14), couleur=K['sac'] if k % 2 else K['sac2'], maille=0.35))
    o.forme(Bo('caisse', None, V(1.25, 0.17, -1.0), V(0.2, 0.17, 0.2), paint=planches(K['caisse'], K['caisse'] * 0.75, axe=1, pas=0.085, part=0.12)))
    o.forme(Bo('malle', None, V(-1.15, 0.16, 1.5), V(0.3, 0.16, 0.2), couleur=K['malle']))
    o.forme(Cy('malle_couvercle', None, V(-1.45, 0.32, 1.5), V(-0.85, 0.32, 1.5), 0.2, couleur=K['malle'] * 1.1, cotes=12))
    for k, x in enumerate((-1.35, -0.95)):
        o.forme(Bo(f'malle_fer{k}', None, V(x, 0.22, 1.5), V(0.02, 0.22, 0.205), couleur=K['fer']))
    o.forme(Bo('malle_fond', None, V(-1.15, 0.3, 1.5), V(0.3, 0.02, 0.2), couleur=K['malle']))
    o.place('plume', (0.0, 0.62), np.pi)
    o.place('lola', (LUC_X + 0.25, (LUC_Z[0] + LUC_Z[1]) / 2), -np.pi / 2)
    o.accroche('cachette', (0.3, yentrait + 0.056, -1.55), normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('lucarne', (LUC_X, (LUC_BAS + LUC_HAUT) / 2, (LUC_Z[0] + LUC_Z[1]) / 2), (0.08, (LUC_HAUT - LUC_BAS) / 2, lz))
    o.info['jambette'], o.info['faite'], o.info['pente'] = JAMBETTE, FAITE, PENTE
    return o

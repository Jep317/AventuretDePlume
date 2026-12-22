# Le petit train (lot PC, maquette du pont) : une petite locomotive à vapeur et une voiture ouverte, à
# l'échelle des habitants (cheminée à 1,5 m ; Plume 0,9 m, Barnabé 1,3 m), voie de 60 cm. Il va vers +x.
# Origine au milieu de la loco, au niveau du dessus des rails ; la voiture suit derrière (-x).
import numpy as np

from fabrique.base import Bo, Cy, E, V
from fabrique.ouvrage import Objet
from objets.pont import RAIL_Z


def roue(o, n, x, z, r, K):
    o.forme(Cy(f'roue{n}', None, V(x, r, z - 0.03 * np.sign(z)), V(x, r, z + 0.03 * np.sign(z)), r, couleur=K['roue'], cotes=16))
    o.forme(Cy(f'moyeu{n}', None, V(x, r, z + 0.03 * np.sign(z)), V(x, r, z + 0.05 * np.sign(z)), r * 0.3, couleur=K['laiton'], cotes=10))


def couleurs(o):
    return o.couleurs(chaudiere='#2F6E5A', filet='#E2B53E', cabine='#2F6E5A', toit='#B8432F', chassis='#2A2C30',
                   roue='#C0392B', laiton='#E2B53E', fenetre='#CFE3EE', bois='#B98A55', banc='#8A5A35',
                   charbon='#26282B', fumee='#EDEDED', lanterne='#FFE08A')


def locomotive(o, K):
    """La locomotive seule (petit_train, et train_loco pour la page du petit train)."""
    zr = RAIL_Z + 0.03
    o.forme(Bo('chassis', None, V(0, 0.28, 0), V(0.95, 0.06, 0.42), couleur=K['chassis']))
    for i, x in enumerate((-0.55, 0.05, 0.55)):
        for z in (-zr, zr):
            roue(o, f'{i}{z}', x, z, 0.2 if i else 0.17, K)
    o.forme(Bo('tampon_av', None, V(1.0, 0.3, 0), V(0.04, 0.05, 0.45), couleur=K['roue']))
    for z in (-0.3, 0.3):
        o.forme(Cy(f'tampon{z}', None, V(1.02, 0.3, z), V(1.1, 0.3, z), 0.05, couleur=K['chassis'], cotes=10))
    # la chaudière, couchée, et ses cerclages dorés
    o.forme(Cy('chaudiere', None, V(-0.25, 0.62, 0), V(0.92, 0.62, 0), 0.3, couleur=K['chaudiere'], cotes=20))
    o.forme(Cy('boite_fumee', None, V(0.92, 0.62, 0), V(0.98, 0.62, 0), 0.31, couleur=K['chassis'], cotes=20))
    for k, x in enumerate((0.1, 0.45, 0.8)):
        o.forme(Cy(f'cercle{k}', None, V(x - 0.015, 0.62, 0), V(x + 0.015, 0.62, 0), 0.305, couleur=K['filet'], cotes=20))
    o.forme(E('phare', None, V(1.0, 0.75, 0), V(0.05, 0.08, 0.08), couleur=K['lanterne'], maille=0.4))
    o.forme(Cy('cheminee', None, V(0.75, 0.88, 0), V(0.75, 1.32, 0), 0.08, 0.13, couleur=K['chassis'], cotes=14))
    o.forme(Cy('cheminee_bord', None, V(0.75, 1.32, 0), V(0.75, 1.38, 0), 0.145, couleur=K['laiton'], cotes=14))
    o.forme(E('dome', None, V(0.3, 0.93, 0), V(0.12, 0.1, 0.12), couleur=K['laiton'], maille=0.4))
    o.forme(Cy('sifflet', None, V(-0.05, 0.9, 0), V(-0.05, 1.02, 0), 0.025, couleur=K['laiton'], cotes=8))
    # la cabine, ouverte à l'arrière, ses fenêtres rondes et son toit rouge
    def cabine(P):
        col = np.tile(K['cabine'], (len(P), 1))
        f = (np.hypot(P[:, 0] + 0.6, P[:, 1] - 1.0) < 0.13) & (np.abs(P[:, 2]) > 0.38)
        col[f] = K['fenetre']
        col[(np.abs(P[:, 1] - 0.62) < 0.02)] = K['filet']
        return col
    o.forme(Bo('cabine', None, V(-0.6, 0.85, 0), V(0.32, 0.5, 0.42), paint=cabine))
    o.forme(Bo('toit', None, V(-0.62, 1.38, 0), V(0.4, 0.035, 0.5), couleur=K['toit']))


def decrire():
    o = Objet('petit_train', 'Le petit train', image=1024, mode='assemble', lisse=False)
    o.decor()
    K = couleurs(o)
    zr = RAIL_Z + 0.03
    locomotive(o, K)
    # ─ La voiture ouverte, attachée derrière ─
    xv = -2.0
    o.forme(Bo('attelage', None, V(-1.1, 0.3, 0), V(0.18, 0.03, 0.03), couleur=K['chassis']))
    o.forme(Bo('v_chassis', None, V(xv, 0.28, 0), V(0.75, 0.06, 0.42), couleur=K['chassis']))
    for i, x in enumerate((xv - 0.45, xv + 0.45)):
        for z in (-zr, zr):
            roue(o, f'v{i}{z}', x, z, 0.17, K)
    def caisse(P):
        col = np.tile(K['bois'], (len(P), 1))
        col[((P[:, 0] / 0.12) % 1) < 0.08] = K['banc']
        return col
    o.forme(Bo('v_plancher', None, V(xv, 0.37, 0), V(0.75, 0.03, 0.44), couleur=K['banc']))
    for z in (-0.42, 0.42):
        o.forme(Bo(f'v_flanc{z}', None, V(xv, 0.52, z), V(0.75, 0.15, 0.02), paint=caisse))
    for x in (xv - 0.74, xv + 0.74):
        o.forme(Bo(f'v_bout{x}', None, V(x, 0.52, 0), V(0.02, 0.15, 0.42), paint=caisse))
    for k, x in enumerate((xv - 0.35, xv + 0.35)):
        o.forme(Bo(f'v_banc{k}', None, V(x, 0.55, 0), V(0.12, 0.03, 0.36), couleur=K['banc']))
    for x in (xv - 0.7, xv + 0.7):
        for z in (-0.4, 0.4):
            o.forme(Cy(f'v_montant{x}{z}', None, V(x, 0.67, z), V(x, 1.25, z), 0.022, couleur=K['laiton'], cotes=8))
    o.forme(Bo('v_toit', None, V(xv, 1.27, 0), V(0.82, 0.03, 0.48), couleur=K['toit']))
    o.info['longueur'] = 3.2
    return o

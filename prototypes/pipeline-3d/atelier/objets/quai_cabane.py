# Décor du quai : la cabane du pêcheur, en planches peintes, toit à deux pentes, porte et fenêtre à
# volets sur la face qui regarde +z, une cheminée. Origine au sol, au centre ; aucun texte.
import numpy as np

from fabrique.base import Bo, Cy, V, Rx
from fabrique.ouvrage import Objet

LX, LZ, H = 0.48, 0.32, 0.62        # demi-largeur, demi-profondeur, hauteur des murs


def decrire():
    o = Objet('quai_cabane', 'Cabane du pêcheur', image=512, mode='assemble', lisse=False)
    K = o.couleurs(mur='#5B9EB0', joint='#3E7484', toit='#C0533A', tuile='#943C2A', porte='#E2B04A', cadre='#F1E4C6',
                   vitre='#9CC7DA', volet='#E07A4A', pierre='#9E9A92', brique='#A65A3C', sombre='#2B3A40')

    def murs(P):
        col = np.tile(K['mur'], (len(P), 1))
        col[((P[:, 0] + P[:, 2]) / 0.06) % 1 < 0.08] = K['joint']          # planches verticales
        col[P[:, 1] < 0.05] = K['pierre']
        devant = P[:, 2] > LZ - 0.002
        # la porte, à droite, et la fenêtre, à gauche
        porte = devant & (np.abs(P[:, 0] - 0.2) < 0.1) & (P[:, 1] < 0.44)
        col[devant & (np.abs(P[:, 0] - 0.2) < 0.115) & (P[:, 1] < 0.46)] = K['cadre']
        col[porte] = K['porte']
        col[porte & (np.abs(P[:, 0] - 0.2 - 0.06) < 0.012) & (np.abs(P[:, 1] - 0.23) < 0.012)] = K['sombre']
        fen = devant & (np.abs(P[:, 0] + 0.2) < 0.085) & (np.abs(P[:, 1] - 0.36) < 0.085)
        col[devant & (np.abs(P[:, 0] + 0.2) < 0.1) & (np.abs(P[:, 1] - 0.36) < 0.1)] = K['cadre']
        col[fen] = K['vitre']
        col[fen & ((np.abs(P[:, 0] + 0.2) < 0.008) | (np.abs(P[:, 1] - 0.36) < 0.008))] = K['cadre']
        cote = np.abs(np.abs(P[:, 0]) - LX) < 0.002
        rond = cote & (np.hypot(P[:, 2], P[:, 1] - 0.4) < 0.07)
        col[cote & (np.hypot(P[:, 2], P[:, 1] - 0.4) < 0.085)] = K['cadre']
        col[rond] = K['vitre']
        return col
    o.forme(Bo('murs', None, V(0, H / 2, 0), V(LX, H / 2, LZ), paint=murs))
    # Les volets ouverts de part et d'autre de la fenêtre.
    for i, s in enumerate((-1, 1)):
        o.forme(Bo(f'volet{i}', None, V(-0.2 + s * 0.15, 0.36, LZ + 0.008), V(0.045, 0.09, 0.006), paint=lambda P: np.where(((P[:, 1] / 0.03) % 1 < 0.15)[:, None], K['joint'], K['volet'])))
    # Le toit : une boîte tournée d'un huitième de tour, la moitié basse cachée dans les murs.
    d = LZ + 0.1

    def toit(P):
        col = np.tile(K['toit'], (len(P), 1))
        y = P[:, 1] - H
        col[((y + np.abs(P[:, 2])) / 0.05) % 1 < 0.12] = K['tuile']
        return col
    o.forme(Bo('toit', None, V(0, H, 0), V(LX + 0.06, d / np.sqrt(2), d / np.sqrt(2)), R=Rx(np.pi / 4), paint=toit))
    o.forme(Bo('cheminee', None, V(-0.28, H + 0.26, -0.1), V(0.045, 0.12, 0.045), couleur=K['brique']))
    o.forme(Bo('cheminee_haut', None, V(-0.28, H + 0.385, -0.1), V(0.055, 0.012, 0.055), couleur=K['sombre']))
    # La marche devant la porte.
    o.forme(Bo('marche', None, V(0.2, 0.02, LZ + 0.05), V(0.13, 0.02, 0.05), couleur=K['pierre']))
    # Une lanterne à côté de la porte.
    o.forme(Cy('lanterne', None, V(0.36, 0.46, LZ + 0.03), V(0.36, 0.52, LZ + 0.03), 0.022, couleur=K['porte'], cotes=8))
    return o

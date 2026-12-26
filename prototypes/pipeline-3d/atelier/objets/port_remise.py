# La vieille remise du port (lot TQ, nuit de tempête) : une remise de planches délavées, posée sur le quai, où le
# capitaine range ce qui ne sert plus. Murs, sol de planches, socle de pierre ; la porte (port_remise_porte), sa
# barre (port_remise_barre) et le toit (port_remise_toit) sont à part : la page ouvre la porte, la fait claquer dans
# le vent, pose la barre, et le toit peut s'envoler. Dedans, la lentille du vieux phare (port_lentille) sous sa bâche.
# Origine au sol, au milieu ; la porte sur la face +z. Aucun texte.
import numpy as np

from fabrique.base import Bo, V
from fabrique.ouvrage import Objet
from objets._port import EPAIS, FAITE, H, LX, LZ, PORTE_H, PORTE_L, PORTE_X


def decrire():
    o = Objet('port_remise', 'La vieille remise du port', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(bois='#8C8778', bois2='#77705F', joint='#4E4A40', clair='#A8A190', pierre='#8F8A80', jointure='#6E6A62',
                   sol='#6B5A44', dedans='#3B352C', fer='#3D4148', rouille='#7A4E36', vert='#5F7A56')

    def planches(P):
        # planches verticales, une sur trois plus claire ou plus sombre, nœuds et taches de sel
        u = (P[:, 0] + P[:, 2]) / 0.085
        col = np.tile(K['bois'], (len(P), 1))
        k = np.floor(u) % 3
        col[k == 1] = K['bois2']
        col[k == 2] = K['clair']
        col[(u % 1) < 0.09] = K['joint']
        sel = (np.sin(P[:, 0] * 37 + P[:, 1] * 11) * np.sin(P[:, 2] * 29 - P[:, 1] * 23)) > 0.86
        col[sel] = K['clair'] * 1.05
        col[P[:, 1] < 0.1] = K['pierre']
        col[(P[:, 1] < 0.1) & (((P[:, 0] + P[:, 2]) / 0.12) % 1 < 0.1)] = K['jointure']
        return col

    def interieur(P):
        col = np.tile(K['dedans'], (len(P), 1))
        col[((P[:, 0] + P[:, 2]) / 0.085) % 1 < 0.09] = K['joint'] * 0.7
        return col

    # Les murs : quatre planches épaisses, la face +z percée de la porte (trois morceaux autour de l'ouverture).
    e = EPAIS
    o.forme(Bo('fond', None, V(0, H / 2, -LZ + e / 2), V(LX, H / 2, e / 2), paint=planches))
    for s in (-1, 1):
        o.forme(Bo(f'cote{s}', None, V(s * (LX - e / 2), H / 2, 0), V(e / 2, H / 2, LZ), paint=planches))
    g0, g1 = PORTE_X - PORTE_L / 2, PORTE_X + PORTE_L / 2
    o.forme(Bo('devant_g', None, V((-LX + g0) / 2, H / 2, LZ - e / 2), V((g0 + LX) / 2, H / 2, e / 2), paint=planches))
    o.forme(Bo('devant_d', None, V((g1 + LX) / 2, H / 2, LZ - e / 2), V((LX - g1) / 2, H / 2, e / 2), paint=planches))
    o.forme(Bo('linteau', None, V(PORTE_X, (PORTE_H + H) / 2, LZ - e / 2), V(PORTE_L / 2, (H - PORTE_H) / 2, e / 2), paint=planches))
    # Le dedans : un doublage sombre (on voit dans la remise par la porte ou d'en haut quand le toit est parti).
    o.forme(Bo('dedans_fond', None, V(0, H / 2, -LZ + e + 0.003), V(LX - e, H / 2, 0.003), paint=interieur))
    for s in (-1, 1):
        o.forme(Bo(f'dedans{s}', None, V(s * (LX - e - 0.003), H / 2, 0), V(0.003, H / 2, LZ - e), paint=interieur))
    o.forme(Bo('sol', None, V(0, 0.012, 0), V(LX - e, 0.012, LZ - e), paint=lambda P: np.where((((P[:, 0]) / 0.1) % 1 < 0.08)[:, None], K['joint'], K['sol'])))
    # Les pignons (triangles sous le toit, sur les côtés : le faîtage va le long de x), en bandes de planches serrées
    # que le débord du toit couvre.
    n = 10
    for s in (-1, 1):
        x = s * (LX - e / 2)
        for i in range(n):
            y0 = H + i * FAITE / n
            l = LZ * (1 - (i + 0.5) / n)
            o.forme(Bo(f'pignon{s}_{i}', None, V(x, y0 + FAITE / (2 * n), 0), V(e / 2, FAITE / (2 * n), l), paint=planches))
    # Le cadre de la porte, et les deux crochets où l'on pose la barre (de part et d'autre de l'ouverture).
    for s, x in ((-1, g0), (1, g1)):
        o.forme(Bo(f'montant{s}', None, V(x + s * 0.02, PORTE_H / 2, LZ + 0.004), V(0.02, PORTE_H / 2, 0.008), couleur=K['bois2']))
        o.forme(Bo(f'crochet{s}', None, V(x + s * 0.035, 0.36, LZ + 0.03), V(0.018, 0.012, 0.028), couleur=K['fer']))
        o.forme(Bo(f'crochet_dent{s}', None, V(x + s * 0.035, 0.385, LZ + 0.052), V(0.018, 0.025, 0.006), couleur=K['fer']))
    o.forme(Bo('traverse', None, V(PORTE_X, PORTE_H + 0.02, LZ + 0.004), V(PORTE_L / 2 + 0.04, 0.02, 0.008), couleur=K['bois2']))
    # Un vieil anneau rouillé au mur, de la mousse au pied.
    o.forme(Bo('mousse', None, V(-LX + 0.2, 0.11, LZ + 0.003), V(0.15, 0.015, 0.004), couleur=K['vert']))
    # Accroches : la porte (à son gond, à gauche de l'ouverture), la barre (sur les crochets), le toit (en haut des murs).
    o.accroche('porte', [g0, 0.0, LZ + 0.012], normale=(0, 1, 0), haut=(0, 0, -1))
    o.accroche('barre', [PORTE_X, 0.39, LZ + 0.04], normale=(0, 1, 0), haut=(0, 0, -1))
    o.accroche('toit', [0, H, 0], normale=(0, 1, 0), haut=(0, 0, -1))
    o.accroche('lentille', [-0.22, 0.024, -0.1], normale=(0, 1, 0), haut=(0, 0, -1))
    # Ce qu'on touche : la porte (la pousser), les crochets (y poser la barre).
    o.zone('porte', [PORTE_X, PORTE_H / 2, LZ + 0.05], [PORTE_L / 2 + 0.02, PORTE_H / 2, 0.08])
    o.zone('crochets', [PORTE_X, 0.38, LZ + 0.06], [PORTE_L / 2 + 0.07, 0.06, 0.06])
    return o

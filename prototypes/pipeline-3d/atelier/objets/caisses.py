# Les caisses du quai : deux caisses de bois côte à côte, une troisième posée sur celle de gauche.
# Entre les deux caisses du bas, un jour de 4 cm : c'est là qu'une lettre sera cachée (moment
# lettre-des-caisses, lettre.l7) ; il est déclaré comme une fente verticale (`entre`).
# À la taille de Plume (épaule à 0,48 m) : le dessus de la caisse de droite, où l'on pose, est à 0,28 m.
# Origine au sol, au milieu du jour ; les faces regardent +z.
import numpy as np

from fabrique.base import Bo, V, Ry
from fabrique.ouvrage import Objet

L, H, P = 0.34, 0.28, 0.30          # une caisse
JOUR = 0.04                         # entre les deux caisses du bas


def decrire():
    o = Objet('caisses', 'Caisses du quai', image=512, mode='assemble', lisse=False)
    K = o.couleurs(bois='#C9A06A', fente='#6E5034', coin='#A77B4B', clou='#4E4038')

    def caisse(c, R):
        def peindre(Q):
            q = (Q - c) @ R                  # repère de la caisse
            col = np.tile(K['bois'], (len(Q), 1))
            # des lattes horizontales sur les quatre côtés, et sur le dessus
            cote = np.abs(q[:, 1]) < H / 2 - 0.002
            col[cote & ((((q[:, 1] + H / 2) / (H / 4)) % 1) < 0.06)] = K['fente']
            col[(np.abs(q[:, 1]) > H / 2 - 0.002) & ((((q[:, 0] + L / 2) / (L / 4)) % 1) < 0.06)] = K['fente']
            # les montants des coins
            coin = (np.abs(np.abs(q[:, 0]) - L / 2 + 0.02) < 0.02) & (np.abs(q[:, 1]) < H / 2 - 0.002)
            coin |= (np.abs(np.abs(q[:, 2]) - P / 2 + 0.02) < 0.02) & (np.abs(q[:, 0]) > L / 2 - 0.002)
            col[coin] = K['coin']
            clou = coin & (np.abs(np.abs(q[:, 1]) - H / 2 + 0.03) < 0.005) & ((np.abs(np.abs(q[:, 0]) - L / 2 + 0.02) < 0.005) | (np.abs(np.abs(q[:, 2]) - P / 2 + 0.02) < 0.005))
            col[clou] = K['clou']
            return col
        return peindre

    xg, xd = -(JOUR + L) / 2, (JOUR + L) / 2
    I = np.eye(3)
    o.forme(Bo('gauche', None, V(xg, H / 2, 0), V(L / 2, H / 2, P / 2), paint=caisse(V(xg, H / 2, 0), I), proxy='meuble', partie='meuble'))
    o.forme(Bo('droite', None, V(xd, H / 2, 0), V(L / 2, H / 2, P / 2), paint=caisse(V(xd, H / 2, 0), I), proxy='meuble', partie='meuble'))
    # La caisse du haut, un peu tournée, posée sur celle de gauche (un rien enfoncée : elle pèse).
    c, R = V(xg + 0.02, 1.5 * H - 0.002, -0.01), Ry(0.18)
    o.forme(Bo('haut', None, c, V(L / 2, H / 2, P / 2), R=R, paint=caisse(c, R), proxy='meuble', partie='meuble'))
    # Le jour entre les deux caisses : une lettre y entre debout, par devant.
    o.prise('entre', 'fente', centre=[0, 0.15, P / 2], entree=[0, 0, -1], largeur=JOUR, hauteur=0.22)
    o.appui('dessus', hauteur=H, largeur=L, profondeur=P, centre=(xd, 0))
    o.appui('haut', hauteur=2 * H, largeur=L * 0.8, profondeur=P * 0.8, centre=(xg + 0.02, -0.01))
    return o

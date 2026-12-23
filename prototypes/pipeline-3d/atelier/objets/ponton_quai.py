# Le quai de pierre d'où part le ponton (lieu port.ponton, lot RP) : un môle pavé au bord de la mer, son mur
# de pierres qui descend jusqu'au sable (mouillé et vert d'algues sous la laisse de haute mer : la marée se lit
# sur le mur), un escalier de pierre qui descend à la plage le long du mur, et au fond trois maisons du port.
# À gauche (z > Z1), le bord recule de RECUL : c'est la place du quai de bois du port (l'objet quai_bout, posé par
# scene/ponton.decor.json à sa vraie place sur l'île), et le pavé continue derrière lui.
# Origine : le bord du mur, là où commence le ponton (x = X0 du lieu), au niveau du dessus ; le quai va vers -x.
# Aucun texte.
import numpy as np

from fabrique.base import Bo, V
from fabrique.matieres import hexton, k_nappe, ton
from fabrique.ouvrage import Objet
from objets._ponton import COULEURS_MOUILLE, EAU_HAUTE, PIED, mouille
from objets._quai import maison

PROF = 5.8                 # le quai va de x = 0 à x = -PROF (repère de l'objet)
Z0, Z1 = -6.5, 4.2         # ses bords ; au-delà de Z1, le quai de bois
Z2, RECUL = 8.4, 1.97      # le pavé derrière le quai de bois : jusqu'à z = Z2, le bord reculé (x = -RECUL)
ESC = (1.55, 3.55)         # l'escalier, le long du mur côté spectateur (z de 1,55 à 3,55)


def decrire():
    o = Objet('ponton_quai', 'Le quai du ponton', image=1024, mode='assemble', lisse=False)
    o.decor()
    # Charte des matières (README § 9) : les mêmes pavés et les mêmes pierres que la rive du quai (quai_rive.py).
    K = o.couleurs(marche=hexton('pierre', 2.1),
                   mur1='#F3E3C3', mur2='#BFD8E0', mur3='#E6B8B0', toit='#C0533A', toit2='#943C2A', vitre='#5E8FB0',
                   porte='#3E7DB8', porte2='#5E8F45', porte3='#C0533A', cadre='#F4F0E6', **COULEURS_MOUILLE)

    def bloc(P):
        dessus = P[:, 1] > -0.002
        # le pavé, rangs le long du bord de l'eau (ici l'axe z)
        u, v = P[:, 2] / 0.16, P[:, 0] / 0.12
        decale = np.floor(v) % 2 * 0.5
        k = k_nappe(P, 2.0, 2.85, 1.8) - np.where((np.floor(u + decale) + np.floor(v)) % 3 == 0, 0.25, 0.0)
        k = k - ((((u + decale) % 1) < 0.08) | ((v % 1) < 0.1)) * 0.8
        col = ton('pave', k)
        # le mur, côté mer : les pierres taillées du quai, en assises décalées, et la marée écrite dessus
        face = ~dessus
        a, b = (P[:, 1] - EAU_HAUTE) / 0.16, (P[:, 2] + P[:, 0]) / 0.32
        kf = k_nappe(P, 1.6, 2.3, 0.9, 1.0) - ((((b + np.floor(a) % 2 * 0.5) % 1) < 0.04) | ((a % 1) < 0.08)) * 0.8
        col[face] = mouille(ton('pierre', kf)[face], P[face], K)
        return col
    o.forme(Bo('quai', None, V(-PROF / 2, (PIED) / 2, (Z0 + Z1) / 2), V(PROF / 2, -PIED / 2, (Z1 - Z0) / 2), paint=bloc))
    o.forme(Bo('quai_derriere', None, V(-(PROF + RECUL) / 2, PIED / 2, (Z1 + Z2) / 2), V((PROF - RECUL) / 2, -PIED / 2, (Z2 - Z1) / 2), paint=bloc))
    # L'escalier de pierre, collé au mur, qui descend vers le spectateur jusqu'au sable.
    n = 8
    def marche(P):
        return mouille(np.tile(K['marche'], (len(P), 1)), P, K)
    for k in range(n):
        y = -0.14 * (k + 1)
        z = ESC[0] + (ESC[1] - ESC[0]) * (k + 0.5) / n
        o.forme(Bo(f'marche{k}', None, V(0.21, (y + PIED) / 2, z), V(0.21, (y - PIED) / 2, (ESC[1] - ESC[0]) / n / 2 + 0.003), paint=marche))
    # Au fond du quai, trois maisons du port, façades vers la mer (+x).
    for i, (z, lz, h, mur, toit, porte) in enumerate(((-4.6, 1.0, 1.7, 'mur1', 'toit', 'porte'), (-2.3, 0.85, 2.1, 'mur2', 'toit2', 'porte2'), (0.6, 1.1, 1.6, 'mur3', 'toit', 'porte3'))):
        maison(o, i, (-PROF + 0.9, 0.0, z), lz, 0.7, h, K[mur], K[toit], np.pi / 2, vitre=K['vitre'], porte=K[porte], cadre=K['cadre'], enterre=0.05, fenetre=0.09)
    return o

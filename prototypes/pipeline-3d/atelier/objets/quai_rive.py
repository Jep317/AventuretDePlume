# Décor du quai : la rive du port, à droite du quai (vers la poste). Le pavé continue le quai jusqu'au
# village ; au fond, au bord de l'eau, trois maisons du port (façades à portes et fenêtres, sans
# enseigne ni texte), une jardinière, un escalier qui descend à l'eau. Origine au bord droit du quai
# (x = 2,6 du quai), au niveau du dessus du quai ; la rive va vers +x.
import numpy as np

from fabrique.base import Bo, Cy, E, V
from fabrique.matieres import hexton, k_nappe, ton
from fabrique.ouvrage import Objet
from objets._quai import maison
from objets.quai import BORD, DEVANT, EAU

LONG = 7.0


def decrire():
    o = Objet('quai_rive', 'La rive du port', image=1024, mode='assemble', lisse=False)
    o.decor()
    # Charte des matières (README § 9, lot V) : pavés et pierres de l'île (k_nappe), joints moins d'un ton.
    K = o.couleurs(pierre=hexton('pave', 1.9), mur1='#F3E3C3', mur2='#BFD8E0',
                   mur3='#E6B8B0', toit='#C0533A', toit2='#943C2A', vitre='#5E8FB0', porte='#3E7DB8', porte2='#5E8F45',
                   porte3='#C0533A', cadre='#F4F0E6', terre='#C8693F', feuille=hexton('feuillage', 1.4), fleur='#E0414B', marche=hexton('pierre', 2.1))

    def pave(P):
        dessus = P[:, 1] > -0.002
        u, v = P[:, 0] / 0.16, P[:, 2] / 0.12
        decale = np.floor(v) % 2 * 0.5
        k = k_nappe(P, 2.0, 2.85, 1.8) - np.where((np.floor(u + decale) + np.floor(v)) % 3 == 0, 0.25, 0.0)
        k = k - (dessus & ((((u + decale) % 1) < 0.08) | ((v % 1) < 0.1))) * 0.8
        face = P[:, 2] < BORD + 0.002
        uu, vv = P[:, 0] / 0.32, (P[:, 1] - EAU) / 0.16
        kf = k_nappe(P, 1.6, 2.3, 0.9, 1.0) - ((((uu + np.floor(vv) % 2 * 0.5) % 1 < 0.04) | ((vv % 1) < 0.08))) * 0.8
        return np.where(face[:, None], ton('pierre', kf), ton('pave', k))
    o.forme(Bo('pave', None, V(LONG / 2, -0.3, (BORD + DEVANT) / 2), V(LONG / 2, 0.3, (DEVANT - BORD) / 2), paint=pave))
    # Le quai pavé se prolonge en arrière, le long de l'eau, pour porter les maisons.
    o.forme(Bo('arriere', None, V(LONG / 2 + 0.7, -0.3, BORD - 0.9), V(LONG / 2 - 0.7, 0.3, 0.9), paint=pave))
    o.forme(Bo('arriere_face', None, V(1.4, -0.3, BORD - 0.9), V(0.002, 0.3, 0.9), couleur=K['pierre']))
    # Les maisons du port, tournées vers le quai.
    for n, (x, lx, h, mur, toit, porte) in enumerate(((2.2, 0.45, 1.25, 'mur1', 'toit', 'porte'), (3.25, 0.5, 1.55, 'mur2', 'toit2', 'porte2'), (4.4, 0.55, 1.3, 'mur3', 'toit', 'porte3'))):
        maison(o, n, (x, 0.0, BORD - 1.0), lx, 0.55, h, K[mur], K[toit], 0.0, vitre=K['vitre'], porte=K[porte], cadre=K['cadre'], enterre=0.05, fenetre=0.09)
        o.forme(Bo(f'seuil{n}', None, V(x, 0.015, BORD - 1.0 + 0.6), V(0.18, 0.015, 0.06), couleur=K['marche']))
    # Une jardinière fleurie au pied de la maison du milieu.
    o.forme(Bo('jardiniere', None, V(3.8, 0.07, BORD - 0.35), V(0.18, 0.07, 0.07), couleur=K['terre']))
    for i in range(5):
        o.forme(E(f'feuille{i}', None, V(3.65 + i * 0.075, 0.16, BORD - 0.35), V(0.05, 0.04, 0.05), couleur=K['feuille'], maille=0.3))
        o.forme(E(f'fleur{i}', None, V(3.67 + i * 0.075, 0.2, BORD - 0.33), V(0.018, 0.015, 0.018), couleur=K['fleur'], maille=0.3))
    # L'escalier qui descend à l'eau, le long du bord du quai.
    for i in range(4):
        o.forme(Bo(f'marche{i}', None, V(0.15 + i * 0.16, -0.04 - i * 0.07, BORD - 0.12), V(0.08, 0.04, 0.12), couleur=K['marche']))
    return o

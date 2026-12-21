# Un tronc pour le radeau des écureuils (défi plan-du-radeau) : écorce grise de saule, bouts sciés clairs avec
# leurs cernes, deux moignons de branches coupées. Les quatre troncs du radeau sont CE tronc, identiques.
# Repère : x la longueur, origine au milieu, en bas (posé). Prises « porter.* » comme une planche (lot PE) :
# les deux ailes passent sous le tronc, près du bord avant (+z), à 15 cm du milieu.
import numpy as np

from objets._berge import TRONC_L, TRONC_R
from fabrique.base import C, Cy, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('berge_tronc', 'Un tronc du radeau', image=256, mode='assemble', lisse=False)
    K = o.couleurs(ecorce='#7C7468', ecorce2='#635C52', coupe='#E2C99A', cerne='#B8925E', coeur='#9A7448', mousse='#7E9A4A')
    L, r = TRONC_L / 2, TRONC_R

    def bois(P):
        x, y, z = P[:, 0], P[:, 1] - r, P[:, 2]
        col = np.tile(K['ecorce'], (len(P), 1))
        a = np.arctan2(y, z)
        col[np.sin(a * 9 + np.sin(x * 7) * 1.5) > 0.55] = K['ecorce2']                  # les crevasses de l'écorce
        col[(y > r * 0.6) & (np.sin(x * 5 + 1) > 0.6)] = K['mousse']                    # un peu de mousse dessus
        bout = np.abs(x) > L - 0.004
        rr = np.hypot(y, z)
        col[bout] = K['coupe']
        col[bout & (np.abs(np.sin(rr * 120)) > 0.85)] = K['cerne']
        col[bout & (rr < r * 0.18)] = K['coeur']
        return col
    o.forme(Cy('tronc', None, V(-L, r, 0), V(L, r, 0), r, paint=bois, cotes=12, proxy='objet', partie='objet'))
    for i, (x, a) in enumerate(((-0.3, 1.0), (0.24, 2.4))):
        p = V(x, r + np.sin(a) * r * 0.9, np.cos(a) * r * 0.9)
        o.forme(C(f'moignon{i}', None, p, p + V(0.02, np.sin(a) * 0.04, np.cos(a) * 0.04), 0.018, couleur=K['ecorce2'], maille=0.3))
    for nom_, s in (('porter.L', 1), ('porter.R', -1)):
        o.prise(nom_, 'porter', centre=[s * 0.15, 0.0, r - 0.02], normale=[0, 1, 0], largeur=2 * r)
    o.info['pose'] = dict(hauteur=0.0)
    return o

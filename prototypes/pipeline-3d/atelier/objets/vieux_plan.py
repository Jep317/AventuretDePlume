# Le vieux plan du moulin (donné par Augustin, défi vieux-plan) : une grande feuille jaunie, roulée aux deux
# bouts, que l'on déroule à plat. En haut, un dessin à l'encre brune, sans aucun mot : la rivière, le
# barrage, et sur son côté la passe où l'eau continue de couler vers la roue du moulin. En bas, une étiquette
# vierge (« texte ») où le jeu écrit le texte du défi, lu dans les fiches. Posé à plat : x la largeur, z la
# hauteur (le haut du dessin vers -z), y l'épaisseur ; origine au milieu, en bas.
import numpy as np

from fabrique.base import Bo, Cy, V
from fabrique.ouvrage import Objet

LX, LZ = 0.3, 0.21          # demi-largeur, demi-hauteur de la partie déroulée
E = 0.002
ROULEAU = 0.022


def decrire():
    o = Objet('vieux_plan', 'Le vieux plan du moulin', image=1024, mode='assemble', lisse=False)
    K = o.couleurs(papier='#EBD9AE', vieux='#D9C08C', encre='#6A4424', eau='#6E98B0', dos='#CBB27E')
    zt = -0.02                               # le dessin au-dessus de zt (vers -z), le texte dessous

    def papier(P):
        x, z = P[:, 0], P[:, 2]
        dessus = P[:, 1] > E * 0.5
        col = np.where(dessus[:, None], K['papier'], K['dos'])
        col[dessus & (np.sin(x * 31 + z * 17) + np.sin(z * 23 - x * 7) > 1.3)] = K['vieux']     # taches de vieux papier
        d = dessus & (z < zt)
        u, v = x, z - (zt - LZ) / 2 - zt / 2      # repère du dessin
        # la rivière : une bande bleue qui descend (de -z vers +z), avec un trait d'encre de chaque côté
        riv = np.abs(u + 0.03 * np.sin(v * 12)) < 0.07
        col[d & riv] = K['eau']
        col[d & (np.abs(np.abs(u + 0.03 * np.sin(v * 12)) - 0.07) < 0.004)] = K['encre']
        # le barrage : un trait épais en travers, sauf sur la gauche où s'ouvre la passe
        bar = (np.abs(v + 0.02) < 0.012) & (np.abs(u) < 0.11)
        passe = (u > -0.07) & (u < -0.03)
        col[d & bar & ~passe] = K['encre']
        # une flèche qui passe par la passe
        col[d & (np.abs(u + 0.05) < 0.004) & (v > -0.07) & (v < 0.05)] = K['encre']
        col[d & (np.abs(np.abs(u + 0.05) - (0.05 - v) * 0.6) < 0.004) & (v > 0.025) & (v < 0.05)] = K['encre']
        # la roue du moulin, en bas à droite du dessin : un cercle et ses rayons
        cu, cv = u - 0.18, v - 0.06
        r = np.hypot(cu, cv)
        col[d & (np.abs(r - 0.045) < 0.004)] = K['encre']
        a = np.arctan2(cv, cu)
        col[d & (r < 0.045) & (np.abs(((a / (2 * np.pi) * 8) % 1) - 0.5) > 0.44)] = K['encre']
        # un cadre d'encre tout autour
        col[dessus & ((np.abs(x) > LX - 0.012) & (np.abs(x) < LX - 0.007) | (np.abs(z) > LZ - 0.012) & (np.abs(z) < LZ - 0.007))] = K['encre']
        return col
    o.forme(Bo('feuille', None, V(0, E / 2, 0), V(LX, E / 2, LZ), paint=papier, proxy='objet', partie='objet'))
    for s in (-1, 1):
        o.forme(Cy(f'rouleau{s}', None, V(s * (LX + ROULEAU * 0.6), ROULEAU, -LZ), V(s * (LX + ROULEAU * 0.6), ROULEAU, LZ),
                   ROULEAU, couleur=K['vieux'], cotes=12))
    o.etiquette('texte', [0, E + 0.0004, (zt + LZ) / 2], 2 * (LX - 0.03), (LZ - zt) - 0.03, normale=[0, 1, 0], haut=[0, 0, -1])
    o.info['pose'] = dict(hauteur=0.0)
    return o

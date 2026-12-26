# La planche mobile du plancher de la poste (lot ED1, chapitre « Qui écrit en violet ? ») : un carré de cinq bouts de
# planches, cloués ensemble par-dessous, qui ferme le trou caché sous le vieux meuble (poste.py, TRAPPE). Fermée, elle a la
# même peinture que le plancher autour et ses bords tombent sur les joints : on ne la remarque qu'en regardant bien.
# Origine sur sa charnière, contre le mur (le bord qui ne bouge pas) ; elle s'étend vers +x ; pour l'ouvrir, la page la
# tourne autour de z (0 : fermée ; environ 1,75 : debout, appuyée au mur). Un verrou de corde par-dessous.
import numpy as np

from fabrique.base import Bo, C, V
from fabrique.ouvrage import Objet
from objets.poste import TRAPPE, peindre_plancher

X0, X1, Z0, Z1 = TRAPPE
LX, LZ = X1 - X0, Z1 - Z0


def decrire():
    # une petite image : aussi floue que le grand plancher, sinon la planche se devine sous le meuble
    o = Objet('poste_planche', 'La planche qui se soulève (poste)', image=128, mode='assemble', lisse=False)
    K = o.couleurs(planche='#C49264', rainure='#9E7046', coupe='#7A5233', dessous='#8A6040', corde='#C9B080', violet='#7E4FB3')
    o.decor()

    def dessus(P):
        col = peindre_plancher(P + V(X0, 0, (Z0 + Z1) / 2), K)
        col[P[:, 1] < -0.004] = K['dessous']
        # la coupe : un trait de scie, à peine plus sombre qu'un joint
        col[(P[:, 0] > LX - 0.004) | (P[:, 0] < 0.004) | (np.abs(P[:, 2]) > LZ / 2 - 0.004)] = K['coupe']
        return col
    o.forme(Bo('planche', None, V(LX / 2, -0.005, 0), V(LX / 2 - 0.001, 0.005, LZ / 2 - 0.001), paint=dessus))
    for i, x in enumerate((0.08, LX - 0.08)):
        o.forme(Bo(f'traverse{i}', None, V(x, -0.019, 0), V(0.02, 0.008, LZ / 2 - 0.05), couleur=K['coupe']))
    # la boucle de corde par où on la tire d'en dessous, tachée de violet
    o.forme(C('corde0', None, V(LX - 0.08, -0.03, -0.05), V(LX - 0.1, -0.075, 0.0), 0.006, couleur=K['corde'], maille=0.4))
    o.forme(C('corde1', None, V(LX - 0.1, -0.075, 0.0), V(LX - 0.08, -0.03, 0.05), 0.006, couleur=K['violet'], maille=0.4))
    # Ce qu'on touche, un peu plus haut que le plancher.
    o.zone('planche', [LX / 2, 0.02, 0], [LX / 2, 0.04, LZ / 2])
    return o

# Le râtelier où attendent les planches : deux montants à chaque bout, des traverses où reposent les
# bouts des planches, un étage par planche. Entre deux étages, 5 cm d'air : les mains passent sous la
# planche du dessus pour la soulever (prises « porter » de la planche, à 17 cm du milieu, loin des traverses).
# Chaque étage est un appui nommé « etage.N » (0 en bas). Origine au sol, au milieu ; l'avant est +z.
# Générique : une pile de choses longues qu'on prend une à une (planches, plus tard troncs ou fagots).
from fabrique.base import Bo, V
from fabrique.ouvrage import Objet

N, PAS, BAS = 5, 0.06, 0.22       # étages, écart d'un étage à l'autre, dessus de la traverse du bas : taillé pour Plume
                                  # (épaule à 0,48 m) : l'étage du haut à 0,46 m, celui du bas à 0,22 m (accroupie, elle y passe encore les mains)
X0, X1 = 0.245, 0.275             # les traverses portent les bouts des planches entre |x| = X0 et X1 : rien à moins de
                                  # 7 cm des prises (|x| = 0,17), où passent les mains
PROF = 0.16


def decrire():
    return ratelier('pile_planches', 'Râtelier à planches')


def ratelier(id, nom, X0=X0, X1=X1, decale=0.0):
    """Le râtelier, pour des planches de longueur 2 × X1 (2e usage, 21/12 : celles du vrai pont). `decale` : chaque
    étage avance de tant vers l'avant par rapport à celui du dessus (en gradins) : on voit le bord avant de chaque
    planche, et ce qui y est écrit (le prénom à la craie)."""
    o = Objet(id, nom, image=256, mode='assemble', lisse=False)
    K = o.couleurs(bois='#7B5434', clair='#9A6C45')
    xm, lx = (X0 + X1) / 2, (X1 - X0) / 2
    haut = BAS + (N - 1) * PAS + 0.06
    for i, s in enumerate((-1, 1)):
        for j, sz in enumerate((-1,)):          # les montants derrière seulement : devant, les mains passent
            o.forme(Bo(f'montant{i}{j}', None, V(s * (X1 + 0.03), haut / 2, sz * (PROF / 2 - 0.015)), V(0.018, haut / 2, 0.015), couleur=K['bois'], proxy='meuble', partie='meuble'))
        for k in range(N):
            y = BAS + k * PAS
            d = decale * (N - 1 - k)
            o.forme(Bo(f'traverse{i}{k}', None, V(s * (xm + 0.012), y - 0.012, d / 2), V(lx + 0.012, 0.012, PROF / 2 + d / 2), couleur=K['clair'], proxy='meuble', partie='meuble'))
    for k in range(N):
        o.appui(f'etage.{k}', hauteur=BAS + k * PAS, largeur=2 * X1, profondeur=PROF, centre=(0, decale * (N - 1 - k)))
    return o

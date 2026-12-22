# Une branche morte plantée dans le lac, qui sort de l'eau (le perchoir du martin-pêcheur, lot F3). Origine au
# niveau de l'eau (le barrage la fait suivre l'eau, comme les roseaux) ; le perchoir est l'accroche « perchoir ».
from fabrique.base import C, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('hutte_branche_eau', 'Une branche morte dans l\'eau', image=64, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(bois='#7A6650', sec='#9A8668')
    o.forme(C('pied', None, V(0, -0.2, 0), V(0.08, 0.45, -0.02), 0.035, 0.025, couleur=K['bois'], maille=0.4))
    o.forme(C('bras', None, V(0.08, 0.45, -0.02), V(-0.12, 0.52, 0.0), 0.022, 0.015, couleur=K['sec'], maille=0.3))
    o.forme(C('brindille', None, V(0.06, 0.35, -0.02), V(0.2, 0.42, 0.03), 0.012, 0.006, couleur=K['sec'], maille=0.3))
    o.accroche('perchoir', [-0.04, 0.53, 0.0], normale=(0, 1, 0), haut=(0, 0, -1))
    return o

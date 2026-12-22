# Des rides sur l'eau (trois anneaux très pâles) : le flotteur qui porte le canard du lac (lot F3) ; le barrage le
# fait suivre l'eau (id « flotte.* »), le canard y est accroché (« dessus »). Origine au niveau de l'eau.
from fabrique.base import T, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('hutte_rides', 'Des rides sur l\'eau', image=32, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(ride='#CFE6EE')
    for i, r in enumerate((0.22, 0.32, 0.43)):
        o.forme(T(f'ride{i}', None, V(0, 0.002, 0), r, 0.005, couleur=K['ride'], maille=0.3))
    o.accroche('dessus', [0, 0, 0], normale=(0, 1, 0), haut=(0, 0, -1))
    return o

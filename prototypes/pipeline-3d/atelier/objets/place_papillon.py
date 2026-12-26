# Place vivante : un papillon jaune qui volette autour des fleurs. La page le fait tourner en rond et
# battre des ailes (en aplatissant l'objet). Origine au centre du corps ; il vole vers +x.
from fabrique.base import C, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('place_papillon', 'Papillon', image=64, mode='assemble', lisse=True)
    K = o.couleurs(aile='#F4C542', bord='#E07A4A', corps='#3B3A48')
    o.forme(C('corps', None, V(-0.02, 0, 0), V(0.02, 0, 0), 0.005, couleur=K['corps']))
    for s in (-1, 1):
        o.forme(E(f'haut{s}', None, V(0.008, 0.002, 0.028 * s), V(0.02, 0.003, 0.026), couleur=K['aile'], maille=0.3))
        o.forme(E(f'bas{s}', None, V(-0.012, 0.001, 0.02 * s), V(0.014, 0.003, 0.017), couleur=K['bord'], maille=0.3))
    return o

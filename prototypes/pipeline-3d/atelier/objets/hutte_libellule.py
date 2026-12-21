# Une libellule bleue qui file au ras de l'eau (la page la fait voler et vibrer des ailes en aplatissant
# l'objet, comme les papillons de la place). Origine au centre du corps ; elle vole vers +x.
from fabrique.base import C, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('hutte_libellule', 'Une libellule', image=64, mode='assemble', lisse=True)
    K = o.couleurs(corps='#2E7FC8', tete='#1E4E8A', aile='#D8EEF6')
    o.forme(C('corps', None, V(-0.07, 0, 0), V(0.02, 0, 0), 0.006, 0.004, couleur=K['corps'], maille=0.3))
    o.forme(E('tete', None, V(0.03, 0, 0), V(0.01, 0.009, 0.012), couleur=K['tete'], maille=0.3))
    for s in (-1, 1):
        for k, dx in enumerate((0.012, -0.006)):
            o.forme(E(f'aile{s}{k}', None, V(dx, 0.004, 0.04 * s), V(0.01, 0.002, 0.038), couleur=K['aile'], maille=0.25))
    return o

# Farce de la rivière (lot F3) : un jeune saule pleureur au bord de l'eau, son rideau de rameaux à part
# (berge_saulet_rideau, accroche « rideau » en haut du tronc) : au repos il ondule doucement, touché il se balance.
# Origine au pied du tronc.
from fabrique.base import C, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('berge_saulet', 'Un jeune saule', image=128, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(tronc='#6B5A44', f1='#8DB05A', f2='#A6C46E')
    o.forme(C('tronc', None, V(0, -0.15, 0), V(0.12, 1.5, 0), 0.11, 0.07, couleur=K['tronc'], maille=0.5))
    o.forme(E('houppier', None, V(0.12, 1.62, 0), V(0.55, 0.3, 0.5), couleur=K['f1'], maille=0.5))
    o.forme(E('touffe', None, V(0.3, 1.75, 0.15), V(0.3, 0.2, 0.3), couleur=K['f2'], maille=0.4))
    o.accroche('rideau', [0.12, 1.6, 0], normale=(0, 1, 0), haut=(0, 0, -1))
    return o

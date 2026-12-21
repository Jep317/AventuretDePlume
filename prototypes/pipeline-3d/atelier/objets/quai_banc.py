# Décor du quai : un banc de bois à dossier, face au spectateur (+z). Origine au sol, au milieu.
from fabrique.base import Bo, V, Rx
from fabrique.ouvrage import Objet
from objets._quai import lattes

L = 0.28                            # demi-longueur


def decrire():
    o = Objet('quai_banc', 'Banc', image=256, mode='assemble', lisse=False)
    K = o.couleurs(bois='#B5824E', joint='#7A5230', fonte='#2F5A4C')
    p = lattes(K['bois'], K['joint'], 2, 0.035, part=0.12, origine=-0.07)
    o.forme(Bo('assise', None, V(0, 0.17, 0), V(L, 0.012, 0.07), paint=p))
    pd = lattes(K['bois'], K['joint'], 1, 0.04, part=0.14, origine=0.2)
    o.forme(Bo('dossier', None, V(0, 0.29, -0.075), V(L, 0.07, 0.01), R=Rx(-0.18), paint=pd))
    for i, s in enumerate((-1, 1)):
        x = s * (L - 0.04)
        o.forme(Bo(f'pied{i}', None, V(x, 0.08, 0.04), V(0.012, 0.08, 0.012), couleur=K['fonte']))
        o.forme(Bo(f'pied_ar{i}', None, V(x, 0.16, -0.06), V(0.012, 0.16, 0.012), couleur=K['fonte']))
        o.forme(Bo(f'accoudoir{i}', None, V(x, 0.24, -0.005), V(0.014, 0.01, 0.075), couleur=K['fonte']))
    return o

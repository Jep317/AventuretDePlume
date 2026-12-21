# Décor lointain : une mouette qui plane, vue de loin (un corps et deux ailes en V). La page la fait
# tourner dans le ciel. Origine au centre du corps ; elle vole vers +x.
from fabrique.base import Bo, C, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('quai_mouette_loin', 'Mouette au loin', image=64, mode='assemble', lisse=False)
    K = o.couleurs(blanc='#FFFFFF', gris='#B9C2CC', bec='#F2B13A', bout='#3D4148')
    o.forme(E('corps', None, V(0, 0, 0), V(0.14, 0.045, 0.045), couleur=K['blanc'], maille=0.35))
    o.forme(E('tete', None, V(0.13, 0.02, 0), V(0.04, 0.035, 0.035), couleur=K['blanc'], maille=0.3))
    o.forme(Bo('bec', None, V(0.18, 0.015, 0), V(0.025, 0.006, 0.006), couleur=K['bec']))
    # Les ailes en V, un peu relevées, le bout noir.
    for i, s in enumerate((1, -1)):
        epaule, coude, bout = V(0.0, 0.02, s * 0.03), V(-0.02, 0.1, s * 0.25), V(-0.06, 0.13, s * 0.42)
        o.forme(C(f'aile{i}', None, epaule, coude, 0.05, 0.04, plat=0.2, face=V(0, 1, 0), couleur=K['gris'], maille=0.35))
        o.forme(C(f'bout{i}', None, coude, bout, 0.04, 0.015, plat=0.2, face=V(0, 1, 0), couleur=K['bout'], maille=0.35))
    return o

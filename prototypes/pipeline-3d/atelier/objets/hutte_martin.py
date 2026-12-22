# Farce de la hutte (lot F3) : un martin-pêcheur bleu et orange perché sur une branche morte au-dessus de l'eau ;
# quand on le touche, il plonge (plouf) et revient. Origine sous ses pattes ; il regarde +z.
from fabrique.base import C, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('hutte_martin', 'Un martin-pêcheur', image=128, mode='assemble', lisse=True)
    K = o.couleurs(dos='#1E8AC8', clair='#5CC8E8', ventre='#E8823A', gorge='#F6EEDC', bec='#2A2A30', patte='#D85A3A', oeil='#1E1E24')
    o.forme(E('corps', None, V(0, 0.06, 0), V(0.035, 0.045, 0.04), couleur=K['dos'], maille=0.5))
    o.forme(E('ventre', None, V(0, 0.05, 0.015), V(0.03, 0.038, 0.03), couleur=K['ventre'], maille=0.4))
    o.forme(E('tete', None, V(0, 0.11, 0.015), V(0.03, 0.028, 0.032), couleur=K['dos'], maille=0.4))
    o.forme(E('raie', None, V(0, 0.125, 0.0), V(0.02, 0.012, 0.028), couleur=K['clair'], maille=0.3))
    o.forme(C('bec', None, V(0, 0.108, 0.04), V(0, 0.1, 0.1), 0.008, 0.002, couleur=K['bec'], maille=0.3))
    o.forme(C('queue', None, V(0, 0.05, -0.03), V(0, 0.035, -0.075), 0.015, 0.008, couleur=K['clair'], maille=0.3))
    for s in (-1, 1):
        o.forme(E(f'joue{s}', None, V(0.024 * s, 0.105, 0.025), V(0.01, 0.009, 0.012), couleur=K['ventre'], maille=0.3))
        o.forme(E(f'gorge{s}', None, V(0.018 * s, 0.09, 0.03), V(0.008, 0.008, 0.008), couleur=K['gorge'], maille=0.3))
        o.forme(E(f'oeil{s}', None, V(0.026 * s, 0.115, 0.03), V(0.005, 0.006, 0.005), couleur=K['oeil'], maille=0.3))
        o.forme(C(f'patte{s}', None, V(0.01 * s, 0.025, 0), V(0.01 * s, 0.0, 0.005), 0.004, couleur=K['patte'], maille=0.3))
    return o

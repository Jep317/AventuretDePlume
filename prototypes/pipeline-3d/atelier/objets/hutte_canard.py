# Farce de la hutte (lot F3) : un colvert sur le lac ; quand on le touche, il plonge la tête sous l'eau, le
# derrière en l'air, gigote et se redresse. Origine au niveau de l'eau, sous lui ; il regarde +z.
from fabrique.base import C, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('hutte_canard', 'Un canard colvert', image=128, mode='assemble', lisse=True)
    K = o.couleurs(corps='#B8B0A0', dos='#7A6A58', tete='#2E7A4A', collier='#F6F2E8', poitrine='#7A4A36', bec='#E8C040', queue='#2A2A30', oeil='#1E1E24', miroir='#3A5AB0', patte='#E8903A')
    o.forme(E('corps', None, V(0, 0.05, 0), V(0.1, 0.075, 0.17), couleur=K['corps'], maille=0.5))
    o.forme(E('dos', None, V(0, 0.085, -0.02), V(0.08, 0.04, 0.13), couleur=K['dos'], maille=0.4))
    o.forme(E('poitrine', None, V(0, 0.07, 0.11), V(0.075, 0.06, 0.06), couleur=K['poitrine'], maille=0.4))
    o.forme(C('cou', None, V(0, 0.1, 0.13), V(0, 0.17, 0.15), 0.035, couleur=K['tete'], maille=0.3))
    o.forme(E('collier', None, V(0, 0.115, 0.135), V(0.037, 0.008, 0.037), couleur=K['collier'], maille=0.3))
    o.forme(E('tete', None, V(0, 0.2, 0.16), V(0.045, 0.045, 0.06), couleur=K['tete'], maille=0.4))
    o.forme(E('bec', None, V(0, 0.19, 0.225), V(0.022, 0.011, 0.04), couleur=K['bec'], maille=0.3))
    o.forme(C('queue', None, V(0, 0.07, -0.15), V(0, 0.12, -0.21), 0.03, 0.008, couleur=K['queue'], maille=0.3))
    for s in (-1, 1):
        o.forme(E(f'oeil{s}', None, V(0.038 * s, 0.21, 0.18), V(0.007, 0.008, 0.007), couleur=K['oeil'], maille=0.3))
        o.forme(E(f'miroir{s}', None, V(0.085 * s, 0.07, -0.04), V(0.008, 0.016, 0.035), couleur=K['miroir'], maille=0.3))
        # Les pattes, sous l'eau au repos : elles pédalent en l'air quand il plonge.
        o.forme(E(f'patte{s}', None, V(0.04 * s, -0.03, -0.06), V(0.025, 0.006, 0.035), couleur=K['patte'], maille=0.3))
    return o

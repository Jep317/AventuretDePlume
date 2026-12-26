# Place vivante : un moineau qui picore les miettes sur les pavés (comme les petites bêtes d'un décor de
# jeu d'enfant). Un objet entier, que la page fait sautiller, picorer, et s'envoler quand on le touche.
# Origine au sol, sous les pattes ; il regarde +x.
from fabrique.base import C, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('place_moineau', 'Moineau', image=128, mode='assemble', lisse=True)
    K = o.couleurs(dos='#8A6440', ventre='#E8D9C0', tete='#6E4E34', joue='#F2EBDD', bec='#3B3A48', patte='#C99466', oeil='#1E1E24', aile='#5E4228')
    o.forme(E('corps', None, V(0, 0.075, 0), V(0.07, 0.05, 0.045), couleur=K['dos'], maille=0.5))
    o.forme(E('ventre', None, V(0.01, 0.065, 0), V(0.055, 0.04, 0.04), couleur=K['ventre'], maille=0.5))
    o.forme(E('tete', None, V(0.065, 0.115, 0), V(0.035, 0.033, 0.032), couleur=K['tete'], maille=0.5))
    for s in (-1, 1):
        o.forme(E(f'joue{s}', None, V(0.075, 0.108, 0.022 * s), V(0.016, 0.014, 0.012), couleur=K['joue'], maille=0.3))
        o.forme(E(f'oeil{s}', None, V(0.085, 0.122, 0.022 * s), V(0.006, 0.006, 0.005), couleur=K['oeil'], maille=0.3))
        o.forme(C(f'patte{s}', None, V(0.0, 0.035, 0.015 * s), V(0.005, 0.0, 0.015 * s), 0.004, couleur=K['patte']))
    o.forme(C('bec', None, V(0.095, 0.112, 0), V(0.118, 0.108, 0), 0.008, 0.002, couleur=K['bec']))
    o.forme(C('queue', None, V(-0.06, 0.08, 0), V(-0.12, 0.1, 0), 0.02, 0.012, couleur=K['aile'], plat=0.3, face=V(0, 1, 0)))
    # Les ailes sont à part (place_moineau_aile, accroches « aile.g » et « aile.d ») : repliées au sol, elles
    # s'ouvrent et battent quand il s'envole.
    for nom, s in (('aile.g', 1), ('aile.d', -1)):
        o.accroche(nom, [0.0, 0.095, 0.03 * s], normale=(0, 1, 0), haut=(0, 0, -1))
    return o

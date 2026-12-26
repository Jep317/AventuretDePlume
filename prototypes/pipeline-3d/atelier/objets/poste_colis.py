# Une pile de colis au premier plan, à droite, et une liasse de lettres ficelée posée devant.
# Origine au sol, au milieu de la pile.
from fabrique.base import Bo, V, Ry
from fabrique.ouvrage import Objet
from objets._poste import colis


def decrire():
    o = Objet('poste_colis', 'Pile de colis', image=256, mode='assemble', lisse=False)
    K = o.couleurs(lettre='#FBF6E8', lettre2='#F3D9A0', ficelle='#C8573F')
    colis(o, 'bas', V(0, 0.09, 0), V(0.16, 0.09, 0.13), Ry(0.05), proxy='meuble')
    colis(o, 'milieu', V(0.02, 0.18 + 0.065, -0.01), V(0.12, 0.065, 0.1), Ry(-0.3), papier='#D8B27E', timbre='#3F7A9A', proxy='meuble')
    colis(o, 'haut', V(-0.01, 0.31 + 0.04, 0.0), V(0.07, 0.04, 0.06), Ry(0.4), papier='#BF9560')
    colis(o, 'cote', V(0.25, 0.06, 0.08), V(0.08, 0.06, 0.08), Ry(-0.6), papier='#D8B27E')
    for i in range(4):
        o.forme(Bo(f'liasse{i}', None, V(-0.05, 0.006 + i * 0.009, 0.24), V(0.07, 0.004, 0.045), R=Ry(0.1 * (i % 2) - 0.2), couleur=K['lettre'] if i % 2 else K['lettre2']))
    o.forme(Bo('ficelle', None, V(-0.05, 0.02, 0.24), V(0.006, 0.022, 0.047), R=Ry(-0.15), couleur=K['ficelle']))
    return o

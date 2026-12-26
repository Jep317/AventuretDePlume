# Décor de la rue de Mirabou, après la tempête : le matériel de Lili (jeu annexe 4, « Mirabou en couleurs ») : un petit
# escabeau, quatre pots ouverts, un gros pinceau posé en travers. Origine au sol, au milieu ; l'avant est en +z.
from fabrique.base import Bo, C, Cy, E, V
from fabrique.matieres import bois, planche
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('rue_pots_peinture', 'Les pots de peinture de Lili', image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(fer='#B9BEC4', bleu='#4C93C9', rouge='#CF463E', jaune='#F3CB52', vert='#74A850', manche='#B5824E', virole='#8A8F96', poil='#F3E6C8')
    for s in (-1, 1):
        o.forme(C(f'montant{s}', None, V(s * 0.17 - 0.12, 0, -0.02), V(s * 0.13 - 0.12, 0.52, -0.2), 0.016, paint=bois(), maille=0.4))
        o.forme(C(f'jambe{s}', None, V(s * 0.17 - 0.12, 0, -0.42), V(s * 0.13 - 0.12, 0.52, -0.22), 0.014, paint=bois(), maille=0.4))
    for k in range(3):
        y = 0.15 + k * 0.17
        o.forme(Bo(f'marche{k}', None, V(-0.12, y, -0.02 - 0.18 * y / 0.52), V(0.17 - 0.03 * k / 3, 0.012, 0.05), paint=planche()))
    for i, (x, y, z, c) in enumerate(((-0.12, 0.502, -0.16, 'jaune'), (0.2, 0, -0.1, 'bleu'), (0.36, 0, 0.08, 'rouge'), (0.12, 0, 0.14, 'vert'))):
        o.forme(Cy(f'pot{i}', None, V(x, y, z), V(x, y + 0.13, z), 0.066, 0.074, couleur=K['fer'], cotes=14))
        o.forme(Cy(f'peinture{i}', None, V(x, y + 0.125, z), V(x, y + 0.134, z), 0.066, couleur=K[c], cotes=14))
        o.forme(E(f'coulure{i}', None, V(x + 0.03, y + 0.1, z + 0.063), V(0.016, 0.035, 0.012), couleur=K[c], maille=0.3))
    o.forme(C('manche', None, V(0.3, 0.15, -0.16), V(0.2, 0.155, -0.02), 0.011, couleur=K['manche'], maille=0.35))
    o.forme(C('virole', None, V(0.2, 0.155, -0.02), V(0.185, 0.156, 0.0), 0.017, couleur=K['virole'], maille=0.35))
    o.forme(E('poils', None, V(0.17, 0.155, 0.02), V(0.024, 0.014, 0.034), couleur=K['poil'], maille=0.3))
    return o

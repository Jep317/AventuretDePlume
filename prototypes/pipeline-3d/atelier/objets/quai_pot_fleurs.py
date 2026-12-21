# Décor du quai : deux pots de terre cuite fleuris (géraniums). Origine au sol, sous le grand pot.
from fabrique.base import Cy, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('quai_pot_fleurs', 'Pots de fleurs', image=256, mode='assemble', lisse=False)
    K = o.couleurs(terre='#C8693F', bord='#A9542F', feuille='#4F8A3C', feuille2='#6AA64A', rouge='#E0414B', rose='#F08AB0', jaune='#F4C542')
    fleurs = (('rouge', 'rose'), ('jaune', 'rouge'))
    for i, (x, z, r, h) in enumerate(((0, 0, 0.08, 0.13), (0.15, 0.05, 0.06, 0.09))):
        o.forme(Cy(f'pot{i}', None, V(x, 0, z), V(x, h, z), r * 0.75, r, couleur=K['terre'], cotes=14))
        o.forme(Cy(f'bord{i}', None, V(x, h - 0.02, z), V(x, h + 0.005, z), r + 0.01, couleur=K['bord'], cotes=14))
        for j, (dx, dz, s) in enumerate(((0, 0, 1.0), (-0.4, 0.3, 0.7), (0.45, 0.2, 0.75), (0.1, -0.45, 0.7))):
            o.forme(E(f'feuilles{i}{j}', None, V(x + dx * r, h + 0.03 * s + 0.01, z + dz * r), V(r * 0.7 * s, r * 0.55 * s, r * 0.7 * s), couleur=K['feuille' if j % 2 == 0 else 'feuille2'], maille=0.35))
        for j, (dx, dz, dy) in enumerate(((0.2, 0.5, 0.06), (-0.5, 0.2, 0.05), (0.5, -0.2, 0.05), (-0.1, -0.4, 0.07), (0.0, 0.1, 0.08))):
            o.forme(E(f'fleur{i}{j}', None, V(x + dx * r, h + dy * r / 0.08, z + dz * r), V(0.017, 0.014, 0.017), couleur=K[fleurs[i][j % 2]], maille=0.3))
    return o

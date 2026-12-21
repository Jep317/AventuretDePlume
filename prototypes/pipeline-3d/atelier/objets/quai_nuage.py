# Décor lointain : un nuage blanc et rond, le dessous plat. Origine au centre du nuage ; on le place
# haut (`y` dans le fichier de décor) et loin.
from fabrique.base import E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('quai_nuage', 'Nuage', image=64, mode='assemble', lisse=True)
    K = o.couleurs(blanc='#FFFFFF', gris='#E8EEF3')
    for i, (x, y, r) in enumerate(((0, 0.25, 1.0), (-1.1, 0.0, 0.75), (1.1, 0.05, 0.8), (0.4, 0.5, 0.7), (-0.5, 0.45, 0.6), (1.9, -0.15, 0.5), (-1.9, -0.2, 0.45))):
        o.forme(E(f'boule{i}', None, V(x, y, 0), V(r, r * 0.8, r * 0.7), couleur=K['blanc'], maille=0.4))
    o.forme(E('dessous', None, V(0, -0.25, 0), V(2.2, 0.25, 0.7), couleur=K['gris'], maille=0.4))
    return o

# Décor : un sapin (forêts de la rive est, collines, montagne du Grand Sapin). Trois étages de cônes un peu
# décalés, tronc court. Origine au pied du tronc. Peu de triangles : on en met beaucoup.
from fabrique.base import Cy, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('arbre_sapin', 'Un sapin', image=128, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(tronc='#6A4A30', f0='#2F6B3E', f1='#3B7D47', f2='#4A8F52')
    o.forme(Cy('tronc', None, V(0, -0.2, 0), V(0, 0.6, 0), 0.12, 0.09, couleur=K['tronc'], cotes=7))
    for i, (y0, h, r, dx) in enumerate(((0.45, 1.5, 1.0, 0.0), (1.25, 1.3, 0.78, 0.04), (1.95, 1.2, 0.55, -0.03))):
        o.forme(Cy(f'etage{i}', None, V(dx, y0, 0), V(dx, y0 + h, 0), r, 0.02, couleur=K[f'f{i}'], cotes=9))
    return o

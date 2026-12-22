# Le lit du professeur Anatole (lot MO), dans la chambre de la maison basse : bois, matelas, gros oreiller, édredon à
# carreaux. Anatole y est couché sur le dos (place « anatole.lit » : la page le pose couché, la tête sur l'oreiller) ;
# l'édredon (observatoire_edredon, à part : on le cache quand le lit est vide) le couvre jusqu'aux épaules.
# Origine : au sol, au milieu ; la tête du lit à l'est (+x), le long du mur du fond.
from fabrique.base import Bo, E, V
from fabrique.matieres import planche
from fabrique.ouvrage import Objet

L, LA = 0.62, 0.36         # demi-longueur, demi-largeur
MATELAS = 0.38             # le dessus du matelas


def decrire():
    o = Objet('observatoire_lit', 'Le lit du professeur', image=256, mode='assemble', lisse=False)
    K = o.couleurs(drap='#F3EFE6', oreiller='#F8F5EE')
    b = planche((1, 0, 0))
    o.forme(Bo('cadre', None, V(0, 0.2, 0), V(L, 0.06, LA), paint=b))
    for s in (-1, 1):
        o.forme(Bo(f'pied{s}', None, V(s * (L - 0.03), 0.1, 0), V(0.03, 0.1, LA - 0.02), paint=b))
    o.forme(Bo('tete', None, V(L + 0.02, 0.45, 0), V(0.03, 0.3, LA + 0.02), paint=b))
    o.forme(Bo('bout', None, V(-L - 0.02, 0.33, 0), V(0.03, 0.17, LA + 0.02), paint=b))
    o.forme(Bo('matelas', None, V(0, 0.31, 0), V(L - 0.02, 0.07, LA - 0.02), couleur=K['drap']))
    o.forme(E('oreiller', None, V(L - 0.16, MATELAS + 0.05, 0), V(0.13, 0.06, LA * 0.75), couleur=K['oreiller'], maille=0.4))
    o.place('anatole.lit', [L - 0.12, 0.0], lacet=0.0, y=MATELAS)
    return o

# Le chantier du barrage d'après le plan de Firmin (lot T2 du pont, voie B) : les quatre emplacements où l'on pose
# « grosse poutre en bas, fagots dessus, boue entre, pierres devant », sans rien qui les montre d'avance.
# Un emplacement (prise genre « place », comme au pont) : `centre` = où se pose la chose (le dessous de la poutre, du
# rang de fagots…), `long` = le sens de sa longueur. Ce qu'on TOUCHE pour choisir n'est pas la place elle-même (elles
# sont l'une sur l'autre) : c'est un piquet planté devant le barrage, côté aval, avec une plaquette de bois vierge
# (étiquette du même nom que la place : le jeu y écrit, ou la laisse vierge) ; sa zone a le même nom (poser.ts).
# Les piquets sont dans l'ordre du plan, de la rive ouest (où l'on joue) vers l'est. Origine : celle du barrage.
from fabrique.base import Bo, Cy, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet
from objets._hutte import AVAL, FOND, PLACES_CHANTIER

PIQUETS_X = (-1.95, -0.75, 0.45, 1.65)      # un piquet par place, de l'ouest vers l'est
PIQUET_Z = 1.05                             # devant le barrage, côté aval (l'eau y est basse)
PLAQUE_Y = AVAL + 0.42                      # la plaquette, bien au-dessus de l'eau d'aval
PLAQUE = (0.34, 0.15)                       # largeur, hauteur de la plaquette


def decrire():
    o = Objet('barrage_chantier', 'Le chantier du barrage (emplacements et piquets)', image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(piquet=hexton('bois', 1.2), tete=hexton('planche', 2.6), bois='#C8A56E', bord='#8A6A42', ficelle='#D8C49A')
    w, h = PLAQUE

    def plaquette(y0):
        def f(P):
            import numpy as np
            col = np.tile(K['bois'], (len(P), 1))
            col[(np.abs(P[:, 1] - y0) > h / 2 - 0.012)] = K['bord']
            return col
        return f
    for (nom, centre, long_), x in zip(PLACES_CHANTIER, PIQUETS_X):
        o.prise(f'place.{nom}', 'place', centre=list(centre), long=list(long_), largeur=0.3)
        a, b = V(x, FOND + 0.1, PIQUET_Z), V(x, PLAQUE_Y + h / 2 + 0.06, PIQUET_Z)
        o.forme(Cy(f'piquet.{nom}', None, a, b, 0.03, couleur=K['piquet'], cotes=8))
        o.forme(Cy(f'piquet.{nom}_t', None, b, b + V(0, 0.012, 0), 0.03, 0.02, couleur=K['tete'], cotes=8))
        o.forme(Bo(f'plaque.{nom}', None, V(x, PLAQUE_Y, PIQUET_Z + 0.04), V(w / 2, h / 2, 0.008), paint=plaquette(PLAQUE_Y)))
        o.etiquette(f'place.{nom}', [x, PLAQUE_Y, PIQUET_Z + 0.0485], w - 0.03, h - 0.03)
        o.zone(f'place.{nom}', [x, PLAQUE_Y - 0.1, PIQUET_Z + 0.04], [w / 2 + 0.03, h / 2 + 0.16, 0.06])
    return o

# Le relief de l'île vu de loin, commun à tous les lieux du dehors (règle de Jérémie, 21/12 : « on est sur une île :
# des reliefs, des montagnes, des choses visibles en arrière-plan », pas de grandes plaines plates) :
# une chaîne de montagnes aux pentes boisées et aux sommets de roche, des collines devant, des rochers, une cascade
# qui descend d'un flanc. Fait pour être vu de 25 à 60 m (le brouillard de la page l'adoucit) : environ 60 m de large,
# jusqu'à 16 m de haut. Origine au milieu du bas, il regarde +z. Peu de formes, grandes : léger. Aucun texte.
import numpy as np

from fabrique.base import Bo, Cy, E, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('ile_reliefs', 'Le relief de l\'île au loin', image=1024, mode='assemble', lisse=False)
    o.decor()
    # Charte des matières (README § 9, lot V) : pierre, sapin, herbe, eau, neige de la palette.
    K = o.couleurs(roche=hexton('pierre', 1.6), roche2=hexton('pierre', 2.1), roche3=hexton('pierre', 1.3), foret=hexton('sapin', 1.8), foret2=hexton('sapin', 1.4), pente=hexton('herbe', 1.3),
                   colline=hexton('herbe', 2.0), colline2=hexton('herbe', 1.7), pre=hexton('herbe', 2.6), eau=hexton('eau', 3.0), ecume=hexton('neige', 3.0), neige=hexton('neige', 2.8))
    m = dict(maille=0.35)
    g = np.random.default_rng(11)
    # Les montagnes : un cône de roche (le sommet), posé sur une large base boisée.
    monts = ((-20, -6, 15, 9), (-9, -10, 18, 11), (4, -8, 14, 9), (16, -11, 17, 10), (27, -5, 11, 7), (-30, -2, 10, 7))
    for i, (x, z, h, r) in enumerate(monts):
        o.forme(E(f'base{i}', None, V(x, 0, z), V(r * 1.25, h * 0.45, r * 0.8), couleur=K['foret' if i % 2 else 'foret2'], **m))
        o.forme(Cy(f'mont{i}', None, V(x, h * 0.25, z), V(x + g.uniform(-0.8, 0.8), h, z - 0.6), r * 0.62, 0.35, couleur=K[('roche', 'roche2', 'roche3')[i % 3]], cotes=7, **m))
        o.forme(Cy(f'pente{i}', None, V(x, h * 0.1, z + 0.3), V(x, h * 0.62, z + 0.1), r * 0.85, r * 0.42, couleur=K['pente'], cotes=7, **m))
        if h >= 17:
            o.forme(Cy(f'neige{i}', None, V(x, h * 0.86, z - 0.4), V(x, h + 0.15, z - 0.6), r * 0.2, 0.36, couleur=K['neige'], cotes=7, **m))
    # La cascade : un ruban d'eau sur le flanc du mont du milieu, et son bassin.
    o.forme(Bo('cascade', None, V(-6.6, 4.6, -3.6), V(0.45, 4.2, 0.12), couleur=K['eau'], **m))
    o.forme(Bo('ecume', None, V(-6.6, 0.6, -3.3), V(0.9, 0.35, 0.3), couleur=K['ecume'], **m))
    # Les collines devant, à des hauteurs différentes ; des bosquets dessus.
    for i, x in enumerate(np.arange(-28, 29, 7.0)):
        h = g.uniform(2.6, 5.0)
        o.forme(E(f'colline{i}', None, V(x + g.uniform(-1, 1), 0, 2.5 + g.uniform(-1, 1)), V(g.uniform(4.5, 6.0), h, 3.2), couleur=K['colline' if i % 2 else 'colline2'], **m))
        for k in range(2):                                  # la place des arbres du dessus (gardée pour ne pas changer le reste) :
            g.uniform(-2.5, 2.5), g.uniform(-0.5, 1.0)      # ils sont plantés par la page (PLANTES, src/arbres.ts)
    # Des rochers au pied des collines.
    for i in range(6):
        x = -25 + i * 10 + g.uniform(-2, 2)
        o.forme(E(f'rocher{i}', None, V(x, 0, 5.2), V(1.4, 1.1, 1.0), couleur=K['roche2'], maille=0.3))
    return o

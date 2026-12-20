# Petits outils communs aux pièces portées (le « _ » le tient hors de la liste des pièces).
#
# Une pièce se taille sur le personnage : ces outils lisent SES formes (p.parts) pour trouver sa
# surface, au lieu de recopier des nombres. Rien ici ne connaît un personnage par son nom.
import numpy as np

from fabrique.base import unit


def peau(p, os_=None, genres=('corps', 'membre'), sauf=()):
    """La distance à la surface du personnage (union de ses volumes) : une fonction P (n×3) -> n.
    os_ : ne garder que les formes portées par ces os ; sauf : formes à laisser de côté."""
    parts = [q for q in p.parts() if q.proxy in genres and (os_ is None or q.os in os_) and q.nom not in sauf]
    if not parts:
        raise ValueError(f'aucune forme de {p.id} pour les os {os_}')
    return lambda P: np.min(np.stack([q.sdf(np.atleast_2d(P)) for q in parts], axis=1), axis=1)


def sortir(dist, depart, direction, marge, pas=0.0015, loin=1.5):
    """Part de `depart` (dedans) et avance dans `direction` jusqu'à être à `marge` de la surface."""
    d = unit(direction)
    t = 0.0
    while t < loin:
        P = depart + t * d
        if dist(P)[0] >= marge:
            return P
        t += pas
    raise ValueError('sortir : la surface n\'a pas été trouvée')


def poser(dist, point, direction, marge):
    """Pose `point` sur la surface, à `marge`, en le poussant dans `direction` s'il est dedans,
    ou en le ramenant s'il est trop loin dehors."""
    d = unit(direction)
    if dist(point)[0] < marge:
        return sortir(dist, point, d, marge)
    t = 0.0
    while dist(point - (t + 0.0015) * d)[0] >= marge and t < 1.0:
        t += 0.0015
    return point - t * d


def repere(z, y):
    """Un repère (colonnes x, y, z) dont l'axe z est donné et l'axe y au plus près de `y`."""
    z = unit(z)
    y = unit(np.asarray(y, float) - z * float(np.dot(y, z)))
    return np.stack([np.cross(y, z), y, z], axis=1)

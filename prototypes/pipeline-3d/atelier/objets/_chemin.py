# Le chemin de poutres sur le barrage fini (22/12, idée de Jérémie : « passer sur le barrage construit plutôt que sur la
# passerelle qui se construit magiquement »). Les poutres de la dispute (_poutres.py : même bois, mêmes ferrures),
# couchées deux par deux sur la tête des pieux, d'une berge à l'autre. Le « _ » : pas un objet.
#   barrage_chemin_moitie : deux poutres côte à côte liées de liane, ce que les castors poussent et hissent ;
#   barrage_chemin        : les deux moitiés bout à bout (l'histoire l'appelle toujours « la passerelle » des castors).
import numpy as np

from fabrique.base import T, V, Rz
from objets._poutres import DEMI, couleurs, poutre

LONG = 3.28                 # une moitié (les poutres de la dispute font 3,15 m)
X0 = -3.0                   # le bout ouest du chemin, sur l'ancrage du barrage (repère du barrage)
HAUT_PIEUX = 0.13           # le dessous des poutres : juste au-dessus de la tête des pieux (hutte_barrage.py)
ECART = 0.13 + 0.01         # chaque poutre est couchée à plat (26 cm de large, 22 cm de haut) : 54 cm pour marcher
CENTRES = (X0 + LONG / 2, X0 + LONG * 1.5)


def moitie(o, nom, x, y, K):
    """Deux poutres le long de x, centrées en x, le dessous à la hauteur y."""
    for k, z in enumerate((-ECART, ECART)):
        s = 1 if k else -1      # tête-bêche : un bout éclaté de chaque côté
        poutre(o, f'{nom}{k}', V(x - s * LONG / 2, y + DEMI[0], z), V(x + s * LONG / 2, y + DEMI[0], z), K, roule=np.pi / 2)
    for i, dx in enumerate((-LONG / 2 + 0.45, LONG / 2 - 0.45)):
        for j, z in enumerate((-ECART, ECART)):
            o.forme(T(f'{nom}lien{i}{j}', None, V(x + dx, y + DEMI[0], z), 0.155, 0.016, R=Rz(np.pi / 2), couleur=K['liane'], maille=0.25))


def teintes(o):
    K = couleurs(o)
    K.update(o.couleurs(liane='#6E8A3E'))
    return K

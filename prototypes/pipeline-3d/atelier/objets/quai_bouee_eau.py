# Décor du quai : une bouée qui flotte, rouge et blanche, avec sa perche et son fanion. Repère des
# choses sur l'eau (comme la barque) : origine à la hauteur du quai, la bouée à moitié dans l'eau.
from fabrique.base import Bo, Cy, E, V
from fabrique.ouvrage import Objet
from objets._quai import bandes
from objets.quai import EAU


def decrire():
    o = Objet('quai_bouee_eau', 'Bouée sur l\'eau', image=128, mode='assemble', lisse=False)
    K = o.couleurs(rouge='#D9443A', blanc='#F4F0E6', perche='#55585F', fanion='#F2C443')
    o.forme(E('bouee', None, V(0, EAU + 0.02, 0), V(0.09, 0.08, 0.09), paint=bandes([K['blanc'], K['rouge']], 1, 0.04, origine=EAU), maille=0.5))
    o.forme(Cy('perche', None, V(0, EAU + 0.08, 0), V(0, EAU + 0.3, 0), 0.008, couleur=K['perche'], cotes=6))
    o.forme(Bo('fanion', None, V(0.035, EAU + 0.27, 0), V(0.035, 0.022, 0.003), couleur=K['fanion']))
    return o

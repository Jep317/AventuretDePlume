# L'aiguille du baromètre de la station du professeur (lot RE) : accrochée au centre du cadran (halte_station,
# accroche « axe »). Fabriquée pointée vers -z (le haut du cadran une fois accrochée) ; la page la tourne autour
# de son y (la normale du cadran) : angle = celui du mot (halte_station.MOTS) moins 90°.
from fabrique.base import Bo, Cy, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('halte_aiguille', "L'aiguille du baromètre", image=128, mode='assemble', lisse=False)
    K = o.couleurs(noir='#22252A', laiton='#C9A040')
    o.forme(Bo('lame', None, V(0, 0.003, -0.055), V(0.007, 0.002, 0.07), couleur=K['noir']))
    o.forme(E('pointe', None, V(0, 0.003, -0.125), V(0.012, 0.002, 0.018), couleur=K['noir'], maille=0.3))
    o.forme(Bo('queue', None, V(0, 0.003, 0.03), V(0.012, 0.002, 0.02), couleur=K['noir']))
    o.forme(Cy('moyeu', None, V(0, 0, 0), V(0, 0.008, 0), 0.014, couleur=K['laiton'], cotes=12))
    return o

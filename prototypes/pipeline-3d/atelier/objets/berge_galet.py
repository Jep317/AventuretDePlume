# Farce de la rivière (lot F3) : un galet plat et lisse sur la grève ; quand on le touche, il file sur l'eau en
# ricochets, coule, puis revient à sa place. Origine sous le galet.
from fabrique.base import E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('berge_galet', 'Un galet plat', image=64, mode='assemble', lisse=True)
    K = o.couleurs(pierre='#A8A49A', veine='#D6D2C6')
    o.forme(E('galet', None, V(0, 0.016, 0), V(0.06, 0.016, 0.045), couleur=K['pierre'], maille=0.4))
    o.forme(E('veine', None, V(0.005, 0.029, 0.0), V(0.045, 0.004, 0.006), couleur=K['veine'], maille=0.3))
    return o

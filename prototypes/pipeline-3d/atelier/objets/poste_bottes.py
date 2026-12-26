# Une paire de bottes de pluie jaunes, sous la patère. Origine au sol, entre les deux bottes ; les
# pointes vers +z.
from fabrique.base import C, E, V, Ry
from fabrique.ouvrage import Objet
from objets._poste import grossir


def decrire():
    o = Objet('poste_bottes', 'Bottes jaunes', image=256, mode='assemble', lisse=True)
    K = o.couleurs(jaune='#E8B830', fonce='#B98A20', semelle='#6E4A2E')
    for i, (x, a) in enumerate(((-0.055, 0.15), (0.06, -0.25))):
        R = Ry(a)
        o.forme(C(f'tige{i}', None, V(x, 0.05, 0), V(x, 0.2, 0), 0.04, 0.043, couleur=K['jaune'], proxy='meuble', partie='meuble'))
        o.forme(C(f'revers{i}', None, V(x, 0.2, 0), V(x, 0.215, 0), 0.046, couleur=K['fonce']))
        o.forme(E(f'pied{i}', None, V(x, 0.035, 0) + R @ V(0, 0, 0.04), V(0.042, 0.033, 0.075), R=R, couleur=K['jaune']))
        o.forme(E(f'semelle{i}', None, V(x, 0.008, 0) + R @ V(0, 0, 0.035), V(0.044, 0.008, 0.08), R=R, couleur=K['semelle']))
    grossir(o)
    return o

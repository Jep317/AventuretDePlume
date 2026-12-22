# Wagon « Miroirs » : un grand miroir ovale au cadre doré (la page y met un vrai reflet clair), un petit à côté.
from fabrique.base import E, V
from objets._train import objet


def decrire():
    o = objet('train_miroirs', 'Les miroirs')
    K = o.couleurs(or_='#E2B53E', verre='#CFEAF2', reflet='#F7FDFF', pied='#8A5A35')
    for i, (x, y, z, r, h) in enumerate(((-0.12, 0.5, 0.0, 0.24, 0.42), (0.27, 0.3, 0.12, 0.13, 0.22))):
        o.forme(E(f'cadre{i}', None, V(x, y, z), V(r + 0.045, h + 0.045, 0.03), couleur=K['or_'], maille=0.6))
        o.forme(E(f'verre{i}', None, V(x, y, z + 0.014), V(r, h, 0.025), couleur=K['verre'], maille=0.6))
        for k, d in enumerate((-0.07, 0.03)):
            o.forme(E(f'eclat{i}{k}', None, V(x + d * r * 4, y + h * 0.25 - d, z + 0.036), V(0.02, h * 0.3, 0.004), couleur=K['reflet'], maille=0.5))
        o.forme(E(f'pied{i}', None, V(x, 0.05, z), V(r * 0.8, 0.05, 0.1), couleur=K['pied'], maille=0.5))
    return o

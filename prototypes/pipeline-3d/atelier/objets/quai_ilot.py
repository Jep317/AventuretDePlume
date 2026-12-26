# Décor lointain : un îlot rocheux, son herbe et deux pins. Repère des choses sur l'eau (origine à la
# hauteur du quai, le pied dans l'eau). Fait pour être vu de 15 à 40 m.
from fabrique.base import Cy, E, V
from fabrique.ouvrage import Objet
from objets.quai import EAU


def decrire():
    o = Objet('quai_ilot', 'Îlot', image=256, mode='assemble', lisse=False)
    K = o.couleurs(roche='#8F8C86', roche2='#B3ADA2', herbe='#7FAF5A', herbe2='#5E8F45', tronc='#6E4B2F', pin='#3E7A4A', sable='#E8D6A8')
    o.forme(E('sable', None, V(0, EAU, 0.2), V(2.4, 0.12, 1.6), couleur=K['sable'], maille=0.35))
    for i, (x, z, r, h) in enumerate(((0, 0, 1.8, 0.9), (1.3, 0.3, 1.0, 0.6), (-1.2, -0.2, 1.1, 0.7))):
        o.forme(E(f'roche{i}', None, V(x, EAU, z), V(r, h, r * 0.8), couleur=K['roche' if i % 2 == 0 else 'roche2'], maille=0.35))
    o.forme(E('herbe', None, V(-0.1, EAU + 0.55, -0.1), V(1.5, 0.4, 1.1), couleur=K['herbe'], maille=0.35))
    o.forme(E('herbe2', None, V(0.9, EAU + 0.4, 0.1), V(0.8, 0.3, 0.6), couleur=K['herbe2'], maille=0.35))
    for i, (x, z, h) in enumerate(((-0.4, -0.2, 1.3), (0.3, 0.1, 1.0))):
        y = EAU + 0.85
        o.forme(Cy(f'tronc{i}', None, V(x, y, z), V(x, y + h * 0.4, z), 0.06, couleur=K['tronc'], cotes=6))
        o.forme(Cy(f'pin{i}', None, V(x, y + h * 0.25, z), V(x, y + h, z), 0.35 * h, 0.02, couleur=K['pin'], cotes=8))
        o.forme(Cy(f'pin_haut{i}', None, V(x, y + h * 0.6, z), V(x, y + h * 1.25, z), 0.25 * h, 0.01, couleur=K['pin'], cotes=8))
    return o

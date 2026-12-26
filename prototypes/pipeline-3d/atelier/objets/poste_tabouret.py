# Le petit tabouret rembourré où Barnabé pose sa patte plâtrée : un pouf rond sur trois pieds. Origine au sol,
# au milieu. Son appui est le dessus du coussin (Tableau.piedsPoses y pose le talon).
from fabrique.base import C, Cy, E, V
from fabrique.ouvrage import Objet
from objets._poste import grossir

H = 0.15                  # le dessus du coussin


def decrire():
    o = Objet('poste_tabouret', 'Tabouret', image=256, mode='assemble', lisse=True)
    K = o.couleurs(bois='#8A5A36', tissu='#3F7A8C', clair='#5B97A8', bouton='#E3C27A')
    import math
    for i in range(3):
        a = i * 2 * math.pi / 3 + 0.4
        x, z = 0.09 * math.cos(a), 0.09 * math.sin(a)
        o.forme(C(f'pied{i}', None, V(x * 1.25, 0.012, z * 1.25), V(x, 0.075, z), 0.016, 0.02, couleur=K['bois'], proxy='meuble', partie='meuble'))
    o.forme(Cy('assise', None, V(0, 0.07, 0), V(0, 0.1, 0), 0.13, couleur=K['bois']))
    o.forme(E('assise_volume', None, V(0, 0.085, 0), V(0.13, 0.016, 0.13), couleur=K['bois'], proxy='meuble', partie='meuble'))
    o.forme(E('coussin', None, V(0, 0.118, 0), V(0.13, 0.03, 0.13), couleur=K['tissu'], proxy='meuble', partie='meuble'))
    o.forme(E('bouton', None, V(0, 0.147, 0), V(0.016, 0.006, 0.016), couleur=K['bouton']))
    o.appui('dessus', hauteur=H, largeur=0.2, profondeur=0.2)
    grossir(o)
    return o

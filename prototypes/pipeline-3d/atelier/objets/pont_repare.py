# Le milieu du pont une fois réparé (lot PC) : la voie remise en place sur les cinq planches et les garde-corps
# neufs (bois clair). Les planches elles-mêmes sont des pont_planche posées une à une (état planches-1 à 5).
# Repère du pont (pont.py) : se pose au même endroit que lui.
from fabrique.base import Bo, V
from fabrique.ouvrage import Objet
from objets.pont import DESSUS, PILE_X, RAIL_H, RAIL_Z, garde_corps


def decrire():
    o = Objet('pont_repare', 'Le milieu du pont réparé', image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(rail='#6A6F76', patin='#3E4146', eclisse='#2F3236', garde='#D2AA74')
    for z in (-RAIL_Z, RAIL_Z):
        o.forme(Bo(f'rail{z}', None, V(0, DESSUS + RAIL_H / 2, z), V(PILE_X + 0.02, RAIL_H / 2, 0.022), couleur=K['rail']))
        o.forme(Bo(f'patin{z}', None, V(0, DESSUS + 0.008, z), V(PILE_X + 0.02, 0.008, 0.04), couleur=K['patin']))
        for x in (-PILE_X, PILE_X):                      # les éclisses : où la voie neuve rejoint l'ancienne
            o.forme(Bo(f'eclisse{z}{x}', None, V(x, DESSUS + RAIL_H * 0.45, z), V(0.07, RAIL_H * 0.32, 0.03), couleur=K['eclisse']))
    garde_corps(o, 'garde', -PILE_X + 0.02, PILE_X - 0.02, K, K['garde'])
    return o

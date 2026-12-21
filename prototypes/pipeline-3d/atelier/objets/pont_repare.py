# Le milieu du pont une fois réparé (lot PC) : le tablier de la voie et ses rails remis en place, les barrières
# neuves (bois clair) : garde-corps amont, petite barrière entre la voie et le passage, garde-corps aval.
# Les planches du passage sont des pont_planche posées une à une (états planches-1 à 5).
# Repère du pont (pont.py) : se pose au même endroit que lui.
from fabrique.base import Bo, V
from fabrique.ouvrage import Objet
from objets.pont import BARRIERE_H, DESSUS, GARDE_H, PASSE0, PASSE1, PASSE_H, PILE_X, RAIL_H, RAIL_Z, VOIE0, VOIE_Z, barriere, voie


def decrire():
    o = Objet('pont_repare', 'Le milieu du pont réparé', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(bois='#C9A06C', joint_bois='#8A6844', rail='#6A6F76', patin='#3E4146', eclisse='#2F3236', garde='#D2AA74')
    voie(o, 'voie', -PILE_X + 0.02, PILE_X - 0.02, K)
    for z in (VOIE_Z - RAIL_Z, VOIE_Z + RAIL_Z):
        for x in (-PILE_X, PILE_X):                      # les éclisses : où la voie neuve rejoint l'ancienne
            o.forme(Bo(f'eclisse{z}{x}', None, V(x, DESSUS + RAIL_H * 0.45, z), V(0.07, RAIL_H * 0.32, 0.03), couleur=K['eclisse']))
    barriere(o, 'garde_amont', -PILE_X + 0.02, PILE_X - 0.02, VOIE0 + 0.04, DESSUS, GARDE_H, K['garde'])
    barriere(o, 'barriere', -PILE_X + 0.02, PILE_X - 0.02, PASSE0 + 0.04, PASSE_H, BARRIERE_H, K['garde'], pas=0.8, epais=0.03)
    barriere(o, 'garde_aval', -PILE_X + 0.02, PILE_X - 0.02, PASSE1 - 0.04, PASSE_H, GARDE_H, K['garde'])
    return o

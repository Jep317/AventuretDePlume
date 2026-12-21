# Décor de la place : une maison du village sans rôle (pour fermer la place entre deux lieux).
# Origine au pied du milieu du mur ; elle regarde +z. Pas de zone : on ne la touche pas.
from fabrique.ouvrage import Objet
from objets._village import facade


def decrire():
    o = Objet('place_maison', 'Maison de la place', image=512, mode='assemble', lisse=False)
    o.decor()
    facade(o, 0, 0.0, lx=0.95, lz=0.8, h=2.7, mur='#BFD8E0', toit='#943C2A', porte='#5E8F45', volet='#E2B04A',
           porte_x=0.3, fenetres=((-0.45, 0), (-0.45, 1), (0.35, 1)), fleurs=('#F08AB0',))
    return o

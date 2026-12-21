# Décor de la place : la façade de la boulangerie de Rosalie, vue de la place. Grande vitrine sous un
# store rayé, enseigne à pictogramme de pain (aucun texte). La boulangerie elle-même (dedans, la
# fenêtre à la lettre) est un autre lieu (lot I). Origine au pied du milieu du mur ; elle regarde +z.
from fabrique.ouvrage import Objet
from objets._village import facade


def decrire():
    o = Objet('place_boulangerie', 'Façade de la boulangerie', image=1024, mode='assemble', lisse=False)
    o.decor()
    i = facade(o, 0, 0.0, lx=1.25, lz=0.8, h=2.9, mur='#F6E7B4', toit='#C0533A', porte='#B5562F', volet='#B5562F',
               porte_x=0.72, vitrine=(-0.38, 0.6), store=('#F3E6C8', '#D9483B'), fenetres=((-0.45, 1), (0.6, 1)),
               enseigne=(1, 'pain', '#B5562F', '#F6E7B4'), fleurs=('#F4C542',))
    o.zone('porte', i['porte']['centre'], i['porte']['demi'])
    o.place('seuil', i['porte']['seuil'][[0, 2]], 0.0)
    o.appui('vitrine', hauteur=float(i['vitrine']['appui'][1]), largeur=1.2, profondeur=0.18, centre=(float(i['vitrine']['appui'][0]), float(i['vitrine']['appui'][2])))
    return o

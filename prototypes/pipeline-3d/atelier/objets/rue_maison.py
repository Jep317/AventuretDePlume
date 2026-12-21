# Décor de la rue de Mirabou : les maisons des habitants (Mila, Lucien, Hector, Milo, Lucie, et la
# sixième). Trois façons de maison, chacune un objet (rue_maison_a, _b, _c) avec ses couleurs peintes ;
# le placement les alterne. Chaque maison déclare sa porte (zone), le seuil (place de l'habitant devant sa porte) et une
# fenêtre du rez (place de l'habitant à sa fenêtre). Origine au pied du milieu du mur ; elle regarde +z.
from fabrique.ouvrage import Objet
from objets._village import facade

FACONS = {
    'a': dict(lx=1.0, h=2.75, mur='#F3E3C3', toit='#C0533A', porte='#3E7DB8', volet='#3E7DB8', porte_x=-0.35, fenetres=((0.4, 0), (-0.35, 1), (0.4, 1)), fleurs=('#E0414B',)),
    'b': dict(lx=0.95, h=2.6, mur='#BFD8E0', toit='#943C2A', porte='#E2B04A', volet='#E07A4A', porte_x=0.3, fenetres=((-0.4, 0), (-0.4, 1), (0.3, 1)), fleurs=('#F4C542', '#F08AB0'), lucarne=True),
    'c': dict(lx=1.05, h=3.3, mur='#E6B8B0', toit='#8C4A3A', porte='#5E8F45', volet='#5E8F45', porte_x=-0.3, fenetres=((0.45, 0), (-0.3, 1), (0.45, 1), (0.05, 2)), fleurs=('#F08AB0',)),
}


def faire(f):
    o = Objet(f'rue_maison_{f}', f'Maison de la rue ({f})', image=1024, mode='assemble', lisse=False)
    o.decor()
    i = facade(o, 0, 0.0, lz=0.8, **FACONS[f])
    o.zone('porte', i['porte']['centre'], i['porte']['demi'])
    o.place('seuil', i['porte']['seuil'][[0, 2]], 0.0)
    fen = next(x for x in i['fenetres'] if x['etage'] == 0)
    # À la fenêtre : l'habitant est dedans, juste derrière la vitre, on voit le haut de son corps.
    o.place('fenetre', [float(fen['centre'][0]), -0.25], 0.0, y=0.35)
    return o

# Décor de la place : la façade de l'auberge (où Plume dort à la fin du prologue). Deux étages, un
# balcon fleuri, une lucarne, une enseigne pendue à pictogramme de lit (le nom AUBERGE s'écrit sur le bandeau, par le jeu), un banc et des
# tonneaux sont posés à côté par le placement. Origine au pied du milieu du mur ; elle regarde +z.
from fabrique.ouvrage import Objet
from objets._village import bandeau, facade


def decrire():
    o = Objet('place_auberge', "Façade de l'auberge", image=1024, mode='assemble', lisse=False)
    o.decor()
    i = facade(o, 0, 0.0, lx=1.45, lz=0.9, h=3.15, mur='#E6B8B0', toit='#8C4A3A', toit2='#6B3428', porte='#7A4A2A', volet='#2F6B5A',
               porte_x=0.0, fenetres=((-0.9, 0), (0.9, 0), (0.0, 1), (-0.9, 1), (0.9, 1)), balcon=True, lucarne=True,
               enseigne=(1, 'lit', '#2F6B5A', '#F3E6C8'), fleurs=('#E0414B', '#F08AB0'),
               volet_mobile=(4, 1))
    # Le volet droit de la fenêtre de droite, à l'étage, est à part (place_volet, accroche « volet ») : une farce le
    # ferme d'un coup et le rouvre (lot F2, scene/place.decor.json).
    o.accroche('volet', i['volet'], normale=(0, 1, 0), haut=(0, 0, -1))
    # La devanture : un bandeau vert où le jeu écrit AUBERGE (l'enfant le lit).
    bandeau(o, 0, 2.5, '#2F6B5A')
    o.zone('porte', i['porte']['centre'], i['porte']['demi'])
    o.place('seuil', i['porte']['seuil'][[0, 2]], 0.0)
    return o

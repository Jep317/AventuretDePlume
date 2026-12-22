# Décor de la place : la façade de la poste, vue de la place (lieu village.place). Bleu de la poste,
# enseigne pendue à pictogramme d'enveloppe (le nom POSTE s'écrit sur le bandeau, par le jeu), deux fenêtres, une boîte à lettres murale.
# Origine au pied du milieu du mur de devant ; la façade regarde +z. La porte est une zone qu'on touche
# (entrer dans la poste) ; le seuil est la place où l'on s'arrête devant.
from fabrique.base import Bo, V
from fabrique.ouvrage import Objet
from objets._village import bandeau, facade


def decrire():
    o = Objet('place_poste', 'Façade de la poste', image=1024, mode='assemble', lisse=False)
    o.decor()
    i = facade(o, 0, 0.0, lx=1.3, lz=0.8, h=3.0, mur='#F3E3C3', porte='#3E7DB8', volet='#3E7DB8', porte_x=-0.25, porte_double=True,
               fenetres=((0.75, 0), (-0.25, 1), (0.75, 1)), enseigne=(-1, 'enveloppe', '#3E7DB8', '#FBF6EC'), fleurs=('#F4C542',))
    # La boîte aux lettres murale de la poste, à gauche de la double porte (sous la fenêtre, elle cognait la jardinière ;
    # poussée au bord du mur pour laisser le battant gauche se rabattre).
    o.forme(Bo('boite_murale', None, V(-1.12, 0.62, 0.07), V(0.15, 0.2, 0.07), couleur='#3E7DB8'))
    o.forme(Bo('boite_fente', None, V(-1.12, 0.72, 0.142), V(0.09, 0.008, 0.002), couleur='#1E2430'))
    # La devanture : un grand bandeau bleu où le jeu écrit POSTE (l'enfant le lit).
    bandeau(o, 0, 2.3, '#3E7DB8')
    o.zone('porte', i['porte']['centre'], i['porte']['demi'])
    o.place('seuil', i['porte']['seuil'][[0, 2]], 0.0)
    return o

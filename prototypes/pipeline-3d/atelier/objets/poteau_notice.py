# Un poteau de bois avec une notice punaisée (papier) : l'écrit du décor qu'on lit de près (lot PE, lire de
# près ; au pont : la notice d'Augustin). Rien n'est écrit : étiquette vierge « notice » sur le papier, le jeu
# y pose le texte des fiches (version P1, P3 ou P5) en imprimerie. Une seconde étiquette « planchette » sur le
# bois lui-même (texte peint ou gravé dans le bois). Origine au pied ; la notice regarde +z.
from fabrique.base import Bo, Cy, E, V
from fabrique.ouvrage import Objet

H = 0.95


def decrire():
    o = Objet('poteau_notice', 'Poteau à notice', image=256, mode='assemble', lisse=False)
    K = o.couleurs(bois='#7A5232', planche='#A87A4C', papier='#F6EFDC', punaise='#C9463A')
    o.forme(Cy('poteau', None, V(0, 0, 0), V(0, H, 0), 0.035, couleur=K['bois'], cotes=10))
    o.forme(Bo('planche', None, V(0, 0.62, 0.045), V(0.2, 0.17, 0.012), couleur=K['planche']))
    o.forme(Bo('papier', None, V(0, 0.66, 0.0585), V(0.15, 0.11, 0.0015), couleur=K['papier']))
    for i, (x, y) in enumerate(((-0.13, 0.755), (0.13, 0.755))):
        o.forme(E(f'punaise{i}', None, V(x, y, 0.062), V(0.008, 0.008, 0.005), couleur=K['punaise'], maille=0.3))
    o.forme(Bo('chapeau', None, V(0, H + 0.015, 0), V(0.05, 0.015, 0.05), couleur=K['bois']))
    o.etiquette('notice', [0, 0.655, 0.0605], 0.27, 0.19)
    o.etiquette('planchette', [0, 0.5, 0.0575], 0.34, 0.06)
    o.zone('notice', [0, 0.62, 0.06], [0.21, 0.18, 0.05])
    return o

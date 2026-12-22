# L'ardoise de l'auberge, sur son chevalet (jeu annexe 28, lot JA1) : un cadre de bois, l'ardoise vierge (étiquette
# « menu » : le jeu y écrit à la craie ce que l'enfant a inventé), une craie sur la tablette. Origine au sol ; face à +z.
from fabrique.base import Bo, C, Cy, V, Rx
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('auberge_ardoise', "L'ardoise de l'auberge", image=256, mode='assemble', lisse=False)
    K = o.couleurs(bois='#A06A3A', fonce='#7A4E2C', ardoise='#33413E', craie='#F4F1EA')
    P = 0.16                                                      # l'ardoise penche en arrière
    R = Rx(-P)
    c = V(0, 0.66, 0.0)
    ici = lambda x, y, z: c + V(x, y, z) @ R.T
    o.forme(Bo('ardoise', None, c, V(0.4, 0.34, 0.012), R=R, couleur=K['ardoise']))
    for i, (x, y, lx, ly) in enumerate(((0, 0.36, 0.44, 0.03), (0, -0.36, 0.44, 0.03), (-0.42, 0, 0.03, 0.36), (0.42, 0, 0.03, 0.36))):
        o.forme(Bo(f'cadre{i}', None, ici(x, y, 0.004), V(lx, ly, 0.022), R=R, couleur=K['bois']))
    for i, s in enumerate((-1, 1)):
        o.forme(Cy(f'avant{i}', None, V(s * 0.4, 0, 0.14), ici(s * 0.37, 0.0, -0.03), 0.02, couleur=K['fonce'], cotes=8))
    o.forme(Cy('arriere', None, V(0, 0, -0.42), ici(0, 0.3, -0.035), 0.02, couleur=K['fonce'], cotes=8))
    o.forme(C('craie', None, ici(0.12, -0.325, 0.036), ici(0.2, -0.325, 0.036), 0.009, couleur=K['craie'], maille=0.4))
    n, h = V(0, 0, 1) @ R.T, V(0, 1, 0) @ R.T
    o.etiquette('menu', ici(0, 0, 0.0145), 0.74, 0.6, normale=n, haut=h)
    o.zone('ardoise', c, (0.45, 0.42, 0.12))
    return o

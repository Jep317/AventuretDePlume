# Décor de la place : le banc près de la fontaine, sous lequel une lettre est cachée (fiches : objet
# « banc », états lettre-cachee / sans-lettre ; « regarder dessous, derrière, devant »). Assise haute et
# pieds en fonte à jour : on voit bien dessous. Origine au sol, au milieu ; il regarde +z.
# Appuis : « dessus » (l'assise) et « dessous » (le sol sous l'assise, où la lettre est posée).
from fabrique.base import Bo, Rx, V
from fabrique.ouvrage import Objet
from objets._quai import lattes

L = 0.55                          # demi-longueur
ASSISE = 0.3


def decrire():
    o = Objet('place_banc', 'Banc de la place', image=256, mode='assemble', lisse=False)
    K = o.couleurs(bois='#5E8F45', joint='#3F6630', fonte='#2B2F36')
    p = lattes(K['bois'], K['joint'], 2, 0.045, part=0.14, origine=-0.09)
    o.forme(Bo('assise', None, V(0, ASSISE, 0), V(L, 0.016, 0.1), paint=p))
    pd = lattes(K['bois'], K['joint'], 1, 0.05, part=0.16, origine=ASSISE)
    o.forme(Bo('dossier', None, V(0, ASSISE + 0.17, -0.11), V(L, 0.1, 0.012), R=Rx(-0.15), paint=pd))
    for i, s in enumerate((-1, 1)):
        x = s * (L - 0.07)
        o.forme(Bo(f'pied{i}', None, V(x, ASSISE / 2, 0.07), V(0.016, ASSISE / 2, 0.016), couleur=K['fonte']))
        o.forme(Bo(f'pied_ar{i}', None, V(x, (ASSISE + 0.28) / 2, -0.09), V(0.016, (ASSISE + 0.28) / 2, 0.016), couleur=K['fonte']))
        o.forme(Bo(f'traverse{i}', None, V(x, 0.07, -0.01), V(0.012, 0.012, 0.09), couleur=K['fonte']))
        o.forme(Bo(f'accoudoir{i}', None, V(x, ASSISE + 0.12, -0.0), V(0.018, 0.012, 0.11), couleur=K['fonte']))
    # Le chat roux dort sur l'assise, à gauche (accroche « chat » : posé sans geste, il suit le banc).
    o.accroche('chat', [-0.42, ASSISE + 0.016, -0.03], normale=(0, 1, 0), haut=(0, 0, -1))
    o.appui('dessus', hauteur=ASSISE + 0.016, largeur=2 * L - 0.1, profondeur=0.18)
    o.appui('dessous', hauteur=0.0, largeur=2 * L - 0.25, profondeur=0.12, centre=(0.12, 0.0))
    return o

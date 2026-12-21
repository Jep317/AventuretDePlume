# Les étagères murales de la poste, à gauche du casier : deux planches sur équerres, avec des colis,
# une balance à plateaux, des livres et des encriers. Origine au sol, contre le mur (z = 0) ; tout
# avance vers +z. Accrochées au mur : la hauteur est dans l'objet, on le pose au pied du mur.
import math

import numpy as np

from fabrique.base import Bo, C, E, T, V, Ry, Rz
from fabrique.ouvrage import Objet
from objets._poste import colis, grossir

L, P = 0.32, 0.15          # demi-largeur, profondeur d'une planche
H1, H2 = 1.0, 1.32         # hauteur des deux planches


def decrire():
    o = Objet('poste_etageres', 'Étagères de la poste', image=512, mode='assemble', lisse=False)
    K = o.couleurs(bois='#A8704A', fonce='#5A3B25', laiton='#C9A040', encre='#2E3A66', encre2='#6B2E5A',
                   bouchon='#B88A55', l1='#C8573F', l2='#3F7A9A', l3='#E0B040', l4='#5E8E48', l5='#8A5AA0', page='#F3E6C8')
    for i, h in enumerate((H1, H2)):
        o.forme(Bo(f'planche{i}', None, V(0, h, P / 2), V(L, 0.012, P / 2), couleur=K['bois'], proxy='meuble', partie='meuble'))
        for j, x in enumerate((-L + 0.06, L - 0.06)):
            o.forme(Bo(f'equerre{i}{j}', None, V(x, h - 0.05, 0.05), V(0.008, 0.04, 0.05), couleur=K['fonce']))
    # En haut : deux colis empilés, la balance.
    colis(o, 'colis0', V(-0.2, H2 + 0.012 + 0.05, 0.075), V(0.085, 0.05, 0.06), Ry(0.1))
    colis(o, 'colis1', V(-0.19, H2 + 0.012 + 0.1 + 0.035, 0.07), V(0.06, 0.035, 0.045), Ry(-0.25), papier='#D8B27E')
    bx = 0.12
    o.forme(Bo('balance_socle', None, V(bx, H2 + 0.02, 0.075), V(0.07, 0.008, 0.04), couleur=K['fonce']))
    o.forme(C('balance_pied', None, V(bx, H2 + 0.025, 0.075), V(bx, H2 + 0.13, 0.075), 0.007, couleur=K['laiton']))
    o.forme(C('balance_fleau', None, V(bx - 0.1, H2 + 0.135, 0.075), V(bx + 0.1, H2 + 0.125, 0.075), 0.005, couleur=K['laiton']))
    for j, (dx, dy) in enumerate(((-0.1, 0.135), (0.1, 0.125))):
        o.forme(C(f'balance_fil{j}', None, V(bx + dx, H2 + dy, 0.075), V(bx + dx, H2 + dy - 0.06, 0.075), 0.002, couleur=K['laiton']))
        o.forme(E(f'balance_plateau{j}', None, V(bx + dx, H2 + dy - 0.065, 0.075), V(0.045, 0.008, 0.045), couleur=K['laiton']))
    # En bas : des livres debout, un couché, deux encriers.
    x = -0.28
    for j, (lv, hv, c) in enumerate(((0.018, 0.1, 'l1'), (0.022, 0.115, 'l2'), (0.015, 0.09, 'l3'), (0.02, 0.105, 'l4'), (0.017, 0.095, 'l5'))):
        x += lv + 0.002
        o.forme(Bo(f'livre{j}', None, V(x, H1 + 0.012 + hv / 2, 0.065), V(lv, hv / 2, 0.05), couleur=K[c]))
        x += lv
    o.forme(Bo('livre_penche', None, V(x + 0.045, H1 + 0.012 + 0.045, 0.065), V(0.016, 0.05, 0.05), R=Rz(-0.5), couleur=K['l2']))
    o.forme(Bo('livre_couche', None, V(0.05, H1 + 0.012 + 0.014, 0.07), V(0.07, 0.014, 0.05), couleur=K['l1']))
    for j, (ex, c) in enumerate(((0.17, 'encre'), (0.25, 'encre2'))):
        o.forme(E(f'encrier{j}', None, V(ex, H1 + 0.012 + 0.025, 0.07), V(0.028, 0.026, 0.028), couleur=K[c]))
        o.forme(C(f'bouchon{j}', None, V(ex, H1 + 0.06, 0.07), V(ex, H1 + 0.075, 0.07), 0.011, couleur=K['bouchon']))
    grossir(o)
    return o

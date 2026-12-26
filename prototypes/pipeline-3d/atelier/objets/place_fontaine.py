# Décor de la place : la fontaine ronde au milieu du carrefour. Un bassin de pierre à margelle (on peut
# s'y asseoir), l'eau, une colonne à vasque d'où l'eau retombe (filets d'eau figés, peints clairs).
# Origine au sol, au centre. Le jeu peut la toucher (fiches : objet « fontaine », village.place).
import numpy as np

from fabrique.base import Bo, Cy, E, T, V
from fabrique.ouvrage import Objet

R, H = 0.72, 0.34                     # rayon et hauteur du bassin
FOND = 0.12                           # le dessus du fond du bassin (l'eau est au-dessus)


def decrire():
    o = Objet('place_fontaine', 'Fontaine', image=512, mode='assemble', lisse=False)
    K = o.couleurs(pierre='#C9C1B0', joint='#9A9283', marge='#D8D0BF', eau='#5FA8CF', clair='#CDEBF7', mousse='#7FA05A')

    def pierres(P):
        col = np.tile(K['pierre'], (len(P), 1))
        a = np.arctan2(P[:, 2], P[:, 0])
        rang = np.floor(P[:, 1] / 0.11)
        col[((a / (2 * np.pi) * 22 + rang * 0.5) % 1) < 0.05] = K['joint']
        col[(P[:, 1] / 0.11) % 1 < 0.08] = K['joint']
        col[P[:, 1] < 0.03] = K['mousse']
        return col
    # Le bassin est creux : un fond de pierre bas, un mur fait de blocs en couronne, la margelle dessus.
    # L'eau est un objet à part (place_fontaine_eau, accroche « eau »), que la page anime.
    o.forme(Cy('fond', None, V(0, 0, 0), V(0, FOND, 0), R - 0.02, paint=pierres, cotes=28))
    n = 28
    for i in range(n):
        a = 2 * np.pi * i / n
        c, s_ = np.cos(a), np.sin(a)
        Ry_ = np.array([[c, 0, -s_], [0, 1, 0], [s_, 0, c]])
        o.forme(Bo(f'mur{i}', None, V((R - 0.045) * c, H / 2, (R - 0.045) * s_), V(0.045, H / 2, (R - 0.045) * np.pi / n + 0.004), R=Ry_, paint=pierres))
    o.forme(T('margelle', None, V(0, H, 0), R - 0.045, 0.06, couleur=K['marge'], maille=0.7))
    o.accroche('eau', [0, H - 0.07, 0], normale=(0, 1, 0), haut=(0, 0, -1))
    o.accroche('jets', [0, 1.015, 0], normale=(0, 1, 0), haut=(0, 0, -1))
    # La colonne, la vasque, le pommeau.
    o.forme(Cy('colonne', None, V(0, H - 0.08, 0), V(0, 0.95, 0), 0.1, 0.075, couleur=K['marge'], cotes=14))
    o.forme(Cy('bague', None, V(0, 0.55, 0), V(0, 0.6, 0), 0.12, couleur=K['pierre'], cotes=14))
    o.forme(Cy('vasque', None, V(0, 0.92, 0), V(0, 1.02, 0), 0.08, 0.3, couleur=K['marge'], cotes=20))
    o.forme(Cy('vasque_eau', None, V(0, 1.0, 0), V(0, 1.025, 0), 0.27, couleur=K['eau'], cotes=20))
    o.forme(E('pommeau', None, V(0, 1.1, 0), V(0.07, 0.1, 0.07), couleur=K['marge'], maille=0.4))
    o.appui('margelle', hauteur=H + 0.06, largeur=0.3, profondeur=0.1, centre=(0, R - 0.03))
    return o

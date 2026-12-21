# Décor de la place : la fontaine ronde au milieu du carrefour. Un bassin de pierre à margelle (on peut
# s'y asseoir), l'eau, une colonne à vasque d'où l'eau retombe (filets d'eau figés, peints clairs).
# Origine au sol, au centre. Le jeu peut la toucher (fiches : objet « fontaine », village.place).
import numpy as np

from fabrique.base import Cy, E, T, V
from fabrique.ouvrage import Objet

R, H = 0.72, 0.34                     # rayon et hauteur du bassin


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
    o.forme(Cy('bassin', None, V(0, 0, 0), V(0, H, 0), R, couleur=K['pierre'], paint=pierres, cotes=28))
    o.forme(T('margelle', None, V(0, H, 0), R - 0.03, 0.055, couleur=K['marge'], maille=0.7))
    def eau(P):
        r = np.hypot(P[:, 0], P[:, 2])
        col = np.tile(K['eau'], (len(P), 1))
        col[(np.sin(r * 40) > 0.75)] = K['clair']
        return col
    o.forme(Cy('eau', None, V(0, H - 0.08, 0), V(0, H - 0.05, 0), R - 0.06, paint=eau, cotes=28))
    # La colonne, la vasque, le pommeau.
    o.forme(Cy('colonne', None, V(0, H - 0.08, 0), V(0, 0.95, 0), 0.1, 0.075, couleur=K['marge'], cotes=14))
    o.forme(Cy('bague', None, V(0, 0.55, 0), V(0, 0.6, 0), 0.12, couleur=K['pierre'], cotes=14))
    o.forme(Cy('vasque', None, V(0, 0.92, 0), V(0, 1.02, 0), 0.08, 0.3, couleur=K['marge'], cotes=20))
    o.forme(Cy('vasque_eau', None, V(0, 1.0, 0), V(0, 1.025, 0), 0.27, couleur=K['eau'], cotes=20))
    o.forme(E('pommeau', None, V(0, 1.1, 0), V(0.07, 0.1, 0.07), couleur=K['marge'], maille=0.4))
    # Les filets d'eau qui retombent de la vasque dans le bassin.
    for i in range(6):
        a = i * np.pi / 3 + 0.3
        c, s = np.cos(a), np.sin(a)
        o.forme(Cy(f'filet{i}', None, V(0.29 * c, 0.99, 0.29 * s), V(0.42 * c, H - 0.06, 0.42 * s), 0.022, 0.03, couleur=K['clair'], cotes=8))
    o.appui('margelle', hauteur=H + 0.055, largeur=0.3, profondeur=0.1, centre=(0, R - 0.03))
    return o

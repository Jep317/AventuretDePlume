# Décor de la rive ouest (lot PC) : Mirabou vu depuis le pont du moulin, au bout du chemin des piétons
# (Jérémie, 21/12 13 h 50 : « au bout du chemin, on voit un peu l'endroit d'où l'on vient ? »). Les maisons du
# village sur leur butte, façades vers la rivière (+x), et la gare au bord de la voie, avec sa tour à horloge
# (le cadran est peint sans chiffres ; décidé le 21/12 : on voit les toits et la tour de la gare au bout de la rue).
# Vu de 25 à 60 m : maisons simples de _quai.maison. Origine au milieu du village, au sol de la butte.
import numpy as np

from fabrique.base import Bo, Cy, E, V, Rx
from fabrique.ouvrage import Objet
from objets._quai import maison

# Les maisons : (x, z, demi-largeur, demi-profondeur, hauteur des murs, mur, toit), x vers la rivière.
MAISONS = [
    (2.5, 3.0, 1.4, 1.1, 2.4, '#F3E3C3', '#C0533A'), (1.0, 6.2, 1.2, 1.0, 2.1, '#EBD7B5', '#A94A33'),
    (3.2, 9.0, 1.5, 1.2, 2.6, '#F1E6D0', '#C0533A'), (-1.8, 4.6, 1.6, 1.2, 3.2, '#E8D2A8', '#8E5A3C'),
    (-2.6, 8.4, 1.3, 1.1, 2.4, '#F5EAD8', '#B5502F'), (-0.4, 11.6, 1.4, 1.1, 2.2, '#EFD9B8', '#C0533A'),
    (-5.2, 2.0, 1.5, 1.2, 2.8, '#F3E3C3', '#A94A33'), (-5.8, 6.4, 1.6, 1.3, 3.4, '#E6D4B4', '#8E5A3C'),
    (-6.4, 10.8, 1.4, 1.1, 2.5, '#F1E6D0', '#B5502F'), (2.0, 13.8, 1.2, 1.0, 2.0, '#EBD7B5', '#C0533A'),
]
GARE = (1.0, -3.6)                  # le pied de la gare, au nord de la voie (voie en z = -0,45 - origine)


def dessiner_gare(o, K):
    # La gare : un long bâtiment le long de la voie, et sa tour à horloge.
    gx, gz = GARE
    maison(o, 'gare', (gx, 0.0, gz), 2.6, 1.3, 2.8, '#EAD9B6', '#7A4A35', lacet=np.pi, fenetre=0.15)
    tx, tz = gx + 1.8, gz - 1.0
    o.forme(Bo('tour', None, V(tx, 2.8, tz), V(0.75, 2.8, 0.75), couleur=K['pierre']))
    o.forme(Bo('tour_corniche', None, V(tx, 5.65, tz), V(0.85, 0.08, 0.85), couleur=K['pierre'] * 0.9))
    o.forme(Bo('tour_toit', None, V(tx, 6.3, tz), V(0.62, 0.62, 0.62), R=Rx(np.pi / 4) @ np.array([[np.cos(np.pi / 4), 0, np.sin(np.pi / 4)], [0, 1, 0], [-np.sin(np.pi / 4), 0, np.cos(np.pi / 4)]]), couleur=K['ardoise']))
    o.forme(Cy('fleche', None, V(tx, 6.9, tz), V(tx, 7.6, tz), 0.04, 0.0, couleur=K['aiguille'], cotes=6))

    def cadran(P):
        col = np.tile(K['cadran'], (len(P), 1))
        u, v = P[:, 1] - 4.7, P[:, 2] - tz
        a = np.arctan2(v, u)
        col[(np.hypot(u, v) > 0.42)] = K['aiguille']
        col[(np.abs(v) < 0.035) & (u > 0) & (u < 0.3)] = K['aiguille']             # la petite aiguille
        col[(np.abs(u) < 0.03) & (v > 0) & (v < 0.36)] = K['aiguille']             # la grande
        col[(np.hypot(u, v) > 0.33) & (np.hypot(u, v) < 0.4) & ((a * 6 / np.pi) % 1 < 0.15)] = K['aiguille']
        return col
    for s in (-1, 1):                                                                # vers la rivière (+x) et vers l'ouest
        o.forme(E(f'cadran{s}', None, V(tx + s * 0.76, 4.7, tz), V(0.03, 0.46, 0.46), paint=cadran, maille=0.6))
    # Le quai de la gare, le long de la voie, et un banc.
    o.forme(Bo('quai', None, V(gx, 0.15, gz + 1.95), V(3.4, 0.15, 0.55), couleur=K['quai']))
    o.forme(Bo('banc', None, V(gx - 1.0, 0.45, gz + 1.65), V(0.5, 0.04, 0.15), couleur=K['bois']))


def decrire(gare=True):
    """`gare=False` (train_village) : les maisons seules, façades vers la voie, quand la page du petit train montre la vraie gare de près."""
    nom, titre = ('riviere_village', 'Mirabou vu du pont') if gare else ('train_village', 'Mirabou, sans sa gare')
    o = Objet(nom, titre, image=1024, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(pierre='#CFC5B2', toit='#8E5A3C', ardoise='#5E6670', cadran='#FBF6EC', aiguille='#2A2C30',
                   quai='#B9AE9A', bois='#7A5232', vert='#4F8A3C')
    for i, (x, z, lx, lz, h, mur, toit) in enumerate(MAISONS):
        maison(o, i, (x, 0.0, z), lx, lz, h, mur, toit, lacet=np.pi / 2 if gare else np.pi + 0.12 * (i % 3 - 1), fenetre=0.16)
    if gare:
        dessiner_gare(o, K)
    # Quelques arbres ronds entre les maisons.
    for k, (x, z) in enumerate(((-3.6, 0.5), (0.2, 8.6), (-4.0, 12.8), (4.5, 5.6))):
        o.forme(Cy(f'tronc{k}', None, V(x, 0, z), V(x, 1.1, z), 0.1, couleur=K['bois'], cotes=6))
        o.forme(E(f'feuilles{k}', None, V(x, 1.6, z), V(0.75, 0.7, 0.75), couleur=K['vert'], maille=0.4))
    return o

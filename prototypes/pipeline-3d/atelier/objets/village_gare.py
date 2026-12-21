# Décor du village : la gare, vue de loin au-dessus des toits de la rue de Mirabou (la rue y mène, au-delà
# du virage du fond ; on n'y va pas dans le prologue). Une longue halle basse au toit d'ardoise et sa tour
# à horloge (cadran sans chiffres peints, juste les traits des heures et deux aiguilles).
# Origine au pied du milieu de la façade de la halle ; elle regarde +z ; la tour est à x = -1,6.
import numpy as np

from fabrique.base import Bo, C, Cy, E, V
from fabrique.ouvrage import Objet
from objets._village import enduit, facade, tuiles

TOUR = (-1.6, -0.9)          # x, z du pied de la tour
TH = 5.2                     # hauteur des murs de la tour


def decrire():
    o = Objet('village_gare', 'Gare (vue de loin)', image=1024, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(mur='#E9D6B0', pierre='#B5AC9C', joint='#8F887B', ardoise='#5B6573', ardoise2='#47505C',
                   cadran='#F6F1E4', aiguille='#2B2F36', fer='#3D4148', or_='#D9B44A')
    facade(o, 0, 0.0, lx=2.2, lz=0.9, h=2.6, mur='#E9D6B0', toit='#5B6573', toit2='#47505C', porte='#7A4A2A',
           volet='#3E6E8E', porte_x=0.4, fenetres=((-1.0, 0), (1.4, 0)), cheminee=False, fleurs=('#E0414B',))
    tx, tz = TOUR
    o.forme(Bo('tour', None, V(tx, TH / 2, tz), V(0.6, TH / 2, 0.6), paint=enduit(K['mur'], K['pierre'], K['joint'], 0.6)))
    # Le haut de la tour : une corniche, puis un toit pointu d'ardoise et sa flèche.
    o.forme(Bo('corniche', None, V(tx, TH + 0.06, tz), V(0.7, 0.06, 0.7), couleur=K['pierre']))
    o.forme(C('toit_tour', None, V(tx, TH + 0.1, tz), V(tx, TH + 1.7, tz), 0.82, 0.02, paint=tuiles(K['ardoise'], K['ardoise2'])))
    o.forme(C('fleche', None, V(tx, TH + 1.6, tz), V(tx, TH + 2.1, tz), 0.012, couleur=K['fer']))
    o.forme(E('boule', None, V(tx, TH + 1.75, tz), V(0.05, 0.05, 0.05), couleur=K['or_'], maille=0.3))
    # Le cadran, sur la face qui regarde la rue (+z), et ses aiguilles (bientôt midi).
    cy, cz = TH - 0.9, tz + 0.6
    o.forme(Cy('cadran_bord', None, V(tx, cy, cz), V(tx, cy, cz + 0.03), 0.42, couleur=K['fer']))

    def cadran(P):
        col = np.tile(K['cadran'], (len(P), 1))
        a = np.arctan2(P[:, 1] - cy, P[:, 0] - tx)
        r = np.hypot(P[:, 1] - cy, P[:, 0] - tx)
        trait = (np.abs(((a / (2 * np.pi / 12)) + 0.5) % 1 - 0.5) < 0.06) & (r > 0.27) & (r < 0.34)
        col[trait] = K['aiguille']
        return col
    o.forme(Cy('cadran', None, V(tx, cy, cz + 0.03), V(tx, cy, cz + 0.045), 0.37, paint=cadran))
    for i, (ang, lg) in enumerate(((np.pi / 2 + 0.1, 0.26), (np.pi / 2 + 0.9, 0.18))):
        c, s = np.cos(ang), np.sin(ang)
        R = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
        o.forme(Bo(f'aiguille{i}', None, V(tx + c * lg / 2, cy + s * lg / 2, cz + 0.055), V(lg / 2, 0.012, 0.006), R=R, couleur=K['aiguille']))
    # La halle des quais, derrière : un long toit de verre et de fer.
    o.forme(Bo('halle', None, V(0.6, 2.2, -2.9), V(2.6, 0.05, 1.1), R=np.array([[1, 0, 0], [0, np.cos(0.25), -np.sin(0.25)], [0, np.sin(0.25), np.cos(0.25)]]), couleur=K['ardoise2']))
    return o

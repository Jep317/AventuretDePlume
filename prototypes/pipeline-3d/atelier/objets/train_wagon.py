# Un wagon du petit train : caisse de bois, une grande ouverture du côté du quai (+z) que ferme un volet roulant (train_volet),
# un banc dedans, et sur le bord du toit une planche où le jeu écrit un mot (étiquette « plaque »). Tous les wagons sont
# pareils : seul le mot les distingue (on lit, on ne devine pas). Origine au milieu, au niveau du dessus des rails.
# Places : « siege » (Plume regarde dehors), « charge » (ce que le wagon transporte).
import numpy as np

from fabrique.base import Bo, Cy, V
from fabrique.ouvrage import Objet
from objets.pont import RAIL_Z
from objets.petit_train import couleurs, roue

L, Z = 0.85, 0.44                   # demi-longueur, demi-largeur
SOL, HAUT = 0.40, 1.52              # le plancher, le bas du toit
OUV, SEUIL, LINTEAU = 0.46, 0.44, 1.42


def lames(claire, fonce, axe=0, pas=0.13):
    def peindre(P):
        col = np.tile(claire, (len(P), 1))
        col[((P[:, axe] / pas) % 1) < 0.1] = fonce
        return col
    return peindre


def decrire():
    o = Objet('train_wagon', 'Un wagon du petit train', image=1024, mode='assemble', lisse=False)
    o.decor()
    K = couleurs(o)
    C = o.couleurs(caisse='#C9583F', caisse_f='#A9452F', creme='#F6E9CF', creme_f='#DCC79F', dedans='#D9B27C', dedans_f='#B98A55', planche='#FBF3DF')
    zr = RAIL_Z + 0.03
    o.forme(Bo('chassis', None, V(0, 0.28, 0), V(L, 0.06, 0.42), couleur=K['chassis']))
    for s in (-1, 1):
        o.forme(Bo(f'attelage{s}', None, V(s * (L + 0.08), 0.3, 0), V(0.1, 0.03, 0.03), couleur=K['chassis']))
        for z in (-zr, zr):
            roue(o, f'r{s}{z}', s * 0.5, z, 0.17, K)
    o.forme(Bo('plancher', None, V(0, SOL - 0.03, 0), V(L, 0.03, Z), paint=lames(C['dedans'], C['dedans_f'], 2)))

    def mur(P):                      # le bas rouge, le haut crème, un filet doré entre les deux
        col = lames(C['caisse'], C['caisse_f'])(P)
        h = P[:, 1] > 0.86
        col[h] = lames(C['creme'], C['creme_f'])(P)[h]
        col[np.abs(P[:, 1] - 0.86) < 0.022] = K['filet']
        return col
    my, dy = (SOL + HAUT) / 2, (HAUT - SOL) / 2
    o.forme(Bo('fond', None, V(0, my, -Z + 0.02), V(L, dy, 0.02), paint=mur))
    for s in (-1, 1):
        o.forme(Bo(f'bout{s}', None, V(s * (L - 0.02), my, 0), V(0.02, dy, Z), paint=mur))
        o.forme(Bo(f'flanc{s}', None, V(s * (OUV + L) / 2, my, Z - 0.02), V((L - OUV) / 2, dy, 0.02), paint=mur))
        o.forme(Bo(f'montant{s}', None, V(s * (OUV + 0.02), my, Z), V(0.025, dy, 0.03), couleur=K['filet']))
    o.forme(Bo('linteau', None, V(0, (LINTEAU + HAUT) / 2, Z - 0.02), V(OUV, (HAUT - LINTEAU) / 2, 0.02), couleur=C['creme']))
    o.forme(Bo('marche', None, V(0, 0.27, Z + 0.06), V(0.3, 0.02, 0.07), couleur=K['banc']))
    o.forme(Bo('banc', None, V(0, 0.56, -0.345), V(0.6, 0.025, 0.07), couleur=K['banc']))
    o.forme(Bo('toit', None, V(0, HAUT + 0.03, 0), V(L + 0.06, 0.035, Z + 0.08), couleur=K['chaudiere']))
    o.forme(Bo('toit_haut', None, V(0, HAUT + 0.09, 0), V(L - 0.1, 0.03, 0.26), couleur=K['chaudiere'] * 0.9))
    # la planche du mot, debout au bord du toit
    o.forme(Bo('cadre', None, V(0, 1.77, Z + 0.02), V(0.80, 0.19, 0.014), couleur=K['banc']))
    o.forme(Bo('planche', None, V(0, 1.77, Z + 0.03), V(0.77, 0.16, 0.014), couleur=C['planche']))
    for s in (-1, 1):
        o.forme(Cy(f'pied{s}', None, V(s * 0.6, HAUT, Z), V(s * 0.6, 1.72, Z), 0.018, couleur=K['laiton'], cotes=8))
    o.etiquette('plaque', [0, 1.77, Z + 0.046], 1.5, 0.29)
    o.zone('wagon', [0, 1.1, Z], [L, 0.85, 0.12])
    o.place('siege', (0, 0.06), 0.0, y=SOL)
    o.place('charge', (0, 0.0), 0.0, y=SOL)
    return o

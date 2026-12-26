# Un wagon du petit train : caisse de bois, une grande ouverture du côté du quai (+z) que ferme un volet roulant (train_volet),
# un banc dedans, et sur le bord du toit une planche où le jeu écrit un mot (étiquette « plaque »). Tous les wagons sont
# pareils : seul le mot les distingue (on lit, on ne devine pas). Origine au milieu, au niveau du dessus des rails.
# Places : « siege » (Plume regarde dehors), « charge » (ce que le wagon transporte).
import numpy as np

from fabrique.base import Bo, Cy, V
from fabrique.ouvrage import Objet
from objets.petit_train import couleurs, fenetre, lanterne, roulant, toit_bombe

L, Z = 0.85, 0.44                   # demi-longueur, demi-largeur
SOL, HAUT = 0.40, 1.52              # le plancher, le bas du toit
OUV, SEUIL, LINTEAU = 0.46, 0.44, 1.42
FILET = 0.86                        # la hauteur du filet doré : rouge dessous, crème dessus


def lames(claire, fonce, axe=0, pas=0.13):
    def peindre(P):
        col = np.tile(claire, (len(P), 1))
        col[((P[:, axe] / pas) % 1) < 0.1] = fonce
        return col
    return peindre


def wagon(o, K, x=0.0, n=''):
    """Un wagon, son milieu en `x` ; `n` commence le nom de ses formes (petit_train.py en accroche trois)."""
    def ici(peindre):
        return lambda P: peindre(P - V(x, 0, 0))
    C = o.couleurs(dedans='#D9B27C', dedans_f='#B98A55', planche='#FBF3DF')
    roulant(o, K, x, L, n)
    o.forme(Bo(f'{n}plancher', None, V(x, SOL - 0.015, 0), V(L, 0.015, Z), paint=ici(lames(C['dedans'], C['dedans_f'], 2))))

    def mur(axe, fenetres):
        """Rouge en bas (un panneau bordé d'or sous chaque fenêtre), crème en haut ; le dedans du wagon reste en bois clair."""
        def peindre(P):
            col = lames(K['caisse'], K['caisse_f'], axe)(P)
            h = P[:, 1] > FILET
            col[h] = lames(K['creme'], K['creme_f'], axe)(P)[h]
            for c, l in fenetres:
                cadre = np.maximum(np.abs(P[:, axe] - c) - l - 0.03, np.abs(P[:, 1] - 0.64) - 0.13)
                col[cadre < 0] = K['caisse']
                col[np.abs(cadre) < 0.008] = K['filet']
                col = fenetre(P, col, c, 1.18, l, 0.17, K, axe)
            col[np.abs(P[:, 1] - FILET) < 0.022] = K['filet']
            autre = P[:, 2] if axe == 0 else P[:, 0]
            dedans = np.abs(autre) < (Z if axe == 0 else L) - 0.03
            col[dedans] = lames(C['dedans'], C['dedans_f'], axe)(P)[dedans]
            return col
        return peindre
    my, dy = (SOL + HAUT) / 2, (HAUT - SOL) / 2
    m = (OUV + L) / 2 + 0.012
    o.forme(Bo(f'{n}fond', None, V(x, my, -Z + 0.02), V(L, dy, 0.02), paint=ici(mur(0, [(-0.5, 0.17), (0.0, 0.17), (0.5, 0.17)]))))
    for s in (-1, 1):
        o.forme(Bo(f'{n}bout{s}', None, V(x + s * (L - 0.02), my, 0), V(0.02, dy, Z), paint=ici(mur(2, [(0.0, 0.2)]))))
        o.forme(Bo(f'{n}flanc{s}', None, V(x + s * (OUV + L) / 2, my, Z - 0.02), V((L - OUV) / 2, dy, 0.02), paint=ici(mur(0, [(s * m, 0.105)]))))
        o.forme(Bo(f'{n}montant{s}', None, V(x + s * (OUV + 0.02), my, Z), V(0.022, dy, 0.03), couleur=K['filet']))
        for z in (-Z, Z):
            o.forme(Cy(f'{n}angle{s}{z}', None, V(x + s * L, SOL, z), V(x + s * L, HAUT, z), 0.02, couleur=K['caisse_f'], cotes=10, doux=True))
        lanterne(o, f'{n}{s}', (x + s * (L - 0.02), 1.3, Z + 0.075), K, 0.036)
        o.forme(Cy(f'{n}lant_bras{s}', None, V(x + s * (L - 0.02), 1.37, Z), V(x + s * (L - 0.02), 1.37, Z + 0.08), 0.008, couleur=K['laiton_f'], cotes=8))
        o.forme(Cy(f'{n}poignee{s}', None, V(x + s * (OUV + 0.045), 0.62, Z + 0.035), V(x + s * (OUV + 0.045), 1.02, Z + 0.035), 0.011, couleur=K['laiton'], cotes=8, doux=True))
    o.forme(Bo(f'{n}linteau', None, V(x, (LINTEAU + HAUT) / 2, Z - 0.02), V(OUV, (HAUT - LINTEAU) / 2, 0.02), couleur=K['creme']))
    o.forme(Bo(f'{n}marche', None, V(x, 0.27, Z + 0.06), V(0.3, 0.018, 0.07), couleur=K['banc']))
    for s in (-1, 1):
        o.forme(Bo(f'{n}marche_p{s}', None, V(x + s * 0.27, 0.32, Z + 0.0), V(0.012, 0.06, 0.012), couleur=K['chassis']))
    o.forme(Bo(f'{n}banc', None, V(x, 0.56, -0.345), V(0.6, 0.025, 0.07), couleur=K['banc']))
    toit_bombe(o, f'{n}toit', x, L + 0.06, Z + 0.08, HAUT, 0.17, K['chaudiere'], K['chaudiere_f'], 0.26)
    # la planche du mot, debout au bord du toit
    o.forme(Bo(f'{n}cadre', None, V(x, 1.77, Z + 0.02), V(0.80, 0.19, 0.014), couleur=K['banc']))
    o.forme(Bo(f'{n}planche', None, V(x, 1.77, Z + 0.03), V(0.77, 0.16, 0.014), couleur=C['planche']))
    for s in (-1, 1):
        o.forme(Cy(f'{n}pied{s}', None, V(x + s * 0.6, HAUT, Z), V(x + s * 0.6, 1.72, Z), 0.018, couleur=K['laiton'], cotes=8))


def decrire():
    o = Objet('train_wagon', 'Un wagon du petit train', image=1024, mode='assemble', lisse=False)
    o.decor()
    wagon(o, couleurs(o))
    o.etiquette('plaque', [0, 1.77, Z + 0.046], 1.5, 0.29)
    o.zone('wagon', [0, 1.1, Z], [L, 0.85, 0.12])
    o.place('siege', (0, 0.06), 0.0, y=SOL)
    o.place('charge', (0, 0.0), 0.0, y=SOL)
    return o

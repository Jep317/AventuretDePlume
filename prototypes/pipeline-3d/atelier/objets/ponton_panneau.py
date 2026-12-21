# Le panneau des marées du ponton (lot RP ; défi panneau-des-marees) : un tableau d'affichage sur deux poteaux,
# sous un petit toit, à l'entrée du ponton. Rien n'est écrit : l'étiquette vierge « tableau » (le papier punaisé)
# reçoit le texte des fiches (version P1, P3 ou P5), en imprimerie. En haut, une planchette peinte de deux
# vagues (une haute, une basse) : un dessin, pas un mot. Origine au pied, le tableau regarde +z.
import numpy as np

from fabrique.base import Bo, Cy, E, V
from fabrique.ouvrage import Objet

H = 1.12                  # le haut des poteaux
CY = 0.74                 # le milieu du papier
L, HP = 0.29, 0.19        # demi-largeur et demi-hauteur du papier


def decrire():
    o = Objet('ponton_panneau', 'Panneau des marées', image=512, mode='assemble', lisse=False)
    K = o.couleurs(bois='#6E4B2F', cadre='#2F6B5E', fond='#3C8476', papier='#F6EFDC', punaise='#C9463A',
                   toit='#C0533A', haute='#2F78B8', basse='#8BC3E0', sable='#E3CF98', planchette='#F1E4C6')
    for i, x in enumerate((-L - 0.07, L + 0.07)):
        o.forme(Cy(f'poteau{i}', None, V(x, 0, -0.02), V(x, H, -0.02), 0.03, couleur=K['bois'], cotes=8))
    o.forme(Bo('cadre', None, V(0, CY, 0.0), V(L + 0.06, HP + 0.06, 0.018), couleur=K['cadre']))
    o.forme(Bo('fond', None, V(0, CY, 0.019), V(L + 0.035, HP + 0.035, 0.002), couleur=K['fond']))
    o.forme(Bo('papier', None, V(0, CY, 0.022), V(L, HP, 0.0015), couleur=K['papier']))
    for i, (x, y) in enumerate(((-L + 0.02, CY + HP - 0.02), (L - 0.02, CY + HP - 0.02), (-L + 0.02, CY - HP + 0.02), (L - 0.02, CY - HP + 0.02))):
        o.forme(E(f'punaise{i}', None, V(x, y, 0.025), V(0.008, 0.008, 0.005), couleur=K['punaise'], maille=0.3))

    # La planchette du haut : deux vagues peintes, la marée haute (bleu foncé, haut) et la basse (bleu clair, bas).
    def vagues(P):
        col = np.tile(K['planchette'], (len(P), 1))
        devant = P[:, 2] > 0.012
        x, y = P[:, 0], P[:, 1] - (CY + HP + 0.13)
        for cx, niveau, c in ((-0.12, 0.02, 'haute'), (0.12, -0.02, 'basse')):
            u = x - cx
            onde = niveau + 0.012 * np.sin(u * 60)
            dans = devant & (np.abs(u) < 0.09) & (y < onde) & (y > -0.045)
            col[dans] = K[c]
            col[devant & (np.abs(u) < 0.09) & (y <= -0.045)] = K['sable']
        return col
    o.forme(Bo('planchette', None, V(0, CY + HP + 0.13, 0.0), V(L + 0.03, 0.055, 0.014), paint=vagues))
    # Le petit toit à deux pentes.
    d = 0.11
    for i, s in enumerate((1, -1)):
        R = np.array([[1, 0, 0], [0, np.cos(s * 0.55), -np.sin(s * 0.55)], [0, np.sin(s * 0.55), np.cos(s * 0.55)]])
        o.forme(Bo(f'toit{i}', None, V(0, H + 0.03, s * 0.045), V(L + 0.14, 0.012, d * 0.75), R=R, couleur=K['toit']))
    o.etiquette('tableau', [0, CY, 0.0237], 2 * L - 0.03, 2 * HP - 0.03)
    o.zone('tableau', [0, CY, 0.03], [L + 0.06, HP + 0.06, 0.05])
    return o

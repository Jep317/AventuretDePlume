# Mesures et peintures communes au ponton du port (lieu port.ponton) et à la crique de la plage est
# (foret.plage-est) : lot RP de la rive est, 21/12. Le préfixe « _ » : ce n'est pas un objet.
# Repère du ponton : y = 0 le dessus des planches (comme le quai), x vers la droite (le large), z vers le
# spectateur. Le quai de pierre est à gauche (x < X0), le ponton part vers le large ; le bateau des loutres
# est amarré côté spectateur (z > 0). La marée monte et descend (src/eau.ts, Maree) : haute, l'eau est au niveau
# de celle du quai (le bateau s'y pose tel quel) ; basse, elle est 1 m plus bas et le bateau est posé.
import numpy as np

from objets.quai import EAU

EAU_HAUTE = EAU              # -0,32 : la mer à marée haute (le bateau flotte, comme au quai)
EAU_BASSE = EAU - 1.03       # -1,35 : la mer à marée basse (le bateau est posé sur le sable)
X0, X1 = -1.2, 5.6           # le ponton, du quai de pierre à son bout
LARGE = 0.7                  # sa demi-largeur (z de -0,7 à 0,7)
PIED = -2.3                  # le bas des pieux et des murs (enfoncés dans le sable)


def mouille(sec, P, K, haut=EAU_HAUTE):
    """Ce qui trempe à marée haute et sèche à marée basse (pieux, échelle, mur du quai) : plus sombre et mouillé
    sous la laisse de haute mer, une bande d'algues vertes juste dessous, des bernacles plus bas.
    `sec` : la couleur au sec (une ligne par point) ; K : les couleurs du ponton (mouille, algue, bernacle)."""
    col = np.array(sec, float, copy=True)
    y = P[:, 1]
    dessous = y < haut + 0.04
    col[dessous] = col[dessous] * 0.55 + K['mouille'] * 0.45
    algue = (y < haut + 0.02) & (y > haut - 0.24 + 0.04 * np.sin(P[:, 0] * 23 + P[:, 2] * 17))
    col[algue] = K['algue'] * (0.85 + 0.3 * ((np.sin(P[algue, 0] * 61) * np.sin(P[algue, 2] * 53 + P[algue, 1] * 40)) > 0)[:, None])
    bern = (y < haut - 0.42) & ((np.sin(P[:, 0] * 97 + P[:, 1] * 71) * np.sin(P[:, 2] * 89 - P[:, 1] * 113)) > 0.82)
    col[bern] = K['bernacle']
    return col


COULEURS_MOUILLE = dict(mouille='#3E3A30', algue='#56603A', bernacle='#D6D0C0')

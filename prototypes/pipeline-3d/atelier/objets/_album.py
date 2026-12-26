# Le vieil album du Capitaine (chapitre du mystère, lot ED3 ; jeu annexe 17, lot JA9) : ouvert ou fermé, le même livre,
# penché sur un petit lutrin de bois flotté pour qu'on voie les pages de loin. Repère du LIVRE : x vers la droite, y sort
# de la page, z descend la page ; `page(x, y, z)` le ramène dans l'objet. Le lecteur est du côté +z.
# Rien n'est écrit ici : le texte, la légende et la photo sont des étiquettes vierges, les pages se tournent dans le jeu.
import numpy as np

from fabrique.base import Bo, C, V, Rx
from fabrique.ouvrage import Objet

LX, LZ = 0.25, 0.15                   # une page : largeur, demi-hauteur
PENCHE = 0.82                         # le livre penché vers le lecteur (47° : assez pour se lire bien en face, src/lire.ts)
R = Rx(PENCHE)
BASE = V(0, 0.14, 0.0)               # le milieu du dos du livre
COUL = dict(cuir='#6E2F2A', cuir2='#4F1F1C', or_='#C79A45', papier='#F0E2C0', papier2='#DDC898', tranche='#E8D7AE', carton='#8B7355',
            photo='#C9A878', photo2='#8A6642', photo3='#5E4229', blanc='#FBF3DF', bois='#B79A78', bois2='#8D7356', ruban='#2F6FA0')


def page(x, y, z):
    return BASE + R @ V(x, y, z)


def livre(ident, nom):
    o = Objet(ident, nom, image=1024, mode='assemble', lisse=False)
    return o, o.couleurs(**COUL)


def lutrin(o, K):
    """Deux pieds, un dossier, un rebord qui retient le livre : du bois flotté."""
    def bois(P):
        col = np.tile(K['bois'], (len(P), 1))
        col[np.sin(P[:, 0] * 90 + np.sin(P[:, 2] * 50 + P[:, 1] * 30) * 2) > 0.86] = K['bois2']
        return col
    o.forme(Bo('dossier', None, page(0, -0.022, 0), V(0.15, 0.008, LZ * 0.86), R=R, paint=bois, proxy='meuble', partie='meuble'))
    o.forme(Bo('rebord', None, page(0, -0.006, LZ + 0.012), V(0.17, 0.02, 0.009), R=R, paint=bois))
    for i, s in enumerate((-1, 1)):
        haut = page(s * 0.11, -0.03, -LZ * 0.7)
        o.forme(C(f'pied{i}', None, V(s * 0.11, 0.011, haut[2] - 0.03), haut, 0.011, paint=bois))
        o.forme(C(f'semelle{i}', None, V(s * 0.11, 0.011, haut[2] - 0.03), V(s * 0.11, 0.011, page(0, 0, LZ)[2]), 0.011, paint=bois))


def vieux(K, x0, x1):
    """Le vieux papier d'une page : bord jauni, quelques taches de sel, l'ombre du pli."""
    def f(P):
        q = (P - BASE) @ R
        col = np.tile(K['papier'], (len(P), 1))
        bord = np.minimum(np.minimum(q[:, 0] - x0, x1 - q[:, 0]), LZ - np.abs(q[:, 2]))
        k = np.clip(1 - bord / 0.022, 0, 1)[:, None] * 0.75
        col = col * (1 - k) + K['papier2'] * k
        for cx, cz, r in ((0.05, -0.1, 0.012), (-0.17, 0.115, 0.016), (0.18, 0.09, 0.01)):
            d = np.hypot(q[:, 0] - cx, q[:, 2] - cz)
            col[np.abs(d - r) < 0.0016] = K['papier2']
        return col
    return f

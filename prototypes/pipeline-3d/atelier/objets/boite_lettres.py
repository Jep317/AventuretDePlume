# Une boîte aux lettres sur son poteau : un meuble où l'on glisse une lettre par la fente, et dont on
# ouvre la porte par sa poignée. Origine au sol ; la fente et la porte regardent +z.
import numpy as np

from fabrique.base import Bo, C, E, V
from fabrique.ouvrage import Objet

# Hauteur de la fente : à portée du plus petit personnage qui s'en sert. À 0,78 m elle était hors de
# portée de Plume (épaule à 0,48 m) ; à 0,62 m elle était à hauteur de sa grosse tête, et son bras la
# traversait pour y arriver. 0,52 m : juste au-dessus de son épaule.
FENTE = 0.52


def decrire():
    return faire('boite_lettres', 'Boîte aux lettres', FENTE)


def faire(ident, nom, fente, drapeau=True, image=256):
    """La même boîte à une autre hauteur de fente (comme `table.faire` pour la table basse). `drapeau=False` :
    sans drapeau peint ; la boîte déclare l'accroche « drapeau » où le jeu pend un drapeau qui se lève (rue_boite)."""
    FENTE = fente
    o = Objet(ident, nom, image=image, mode='assemble', lisse=False)
    K = o.couleurs(boite='#3E7CB1', bord='#2F6290', fente='#1E2430', poteau='#7A5A3A', drapeau='#D9483B', metal='#C9C3B4')
    lx, ly, lz = 0.17, 0.13, 0.12                      # demi-côtés de la boîte
    cy = FENTE - 0.02                                  # la fente est en haut de la face avant
    bas = cy - ly

    def boite(P):
        col = np.tile(K['boite'], (len(P), 1))
        avant = P[:, 2] > lz - 0.001
        col[avant & (np.abs(P[:, 1] - FENTE) < 0.007) & (np.abs(P[:, 0]) < 0.1)] = K['fente']          # la fente
        cadre = avant & (P[:, 1] < FENTE - 0.03) & ((np.abs(np.abs(P[:, 0]) - 0.13) < 0.004) | (np.abs(P[:, 1] - (bas + 0.025)) < 0.004) | (np.abs(P[:, 1] - (FENTE - 0.03)) < 0.004))
        col[cadre & (np.abs(P[:, 0]) < 0.134)] = K['bord']                                             # le contour de la porte
        return col
    o.forme(Bo('poteau', None, V(0, bas / 2, 0), V(0.035, bas / 2, 0.035), couleur=K['poteau'], proxy='meuble', partie='meuble'))
    o.forme(Bo('boite', None, V(0, cy, 0), V(lx, ly, lz), paint=boite, proxy='meuble', partie='meuble'))
    o.forme(E('toit', None, V(0, cy + ly, 0), V(lx * 1.04, 0.05, lz * 1.08), couleur=K['bord'], proxy='meuble', partie='meuble'))
    o.forme(C('poignee', None, V(-0.02, bas + 0.07, lz + 0.012), V(0.02, bas + 0.07, lz + 0.012), 0.008, couleur=K['metal']))
    if drapeau:
        o.forme(Bo('mat', None, V(lx + 0.008, cy + 0.02, -0.03), V(0.006, 0.09, 0.006), couleur=K['metal']))
        o.forme(Bo('drapeau', None, V(lx + 0.008, cy + 0.08, -0.07), V(0.004, 0.03, 0.04), couleur=K['drapeau']))
    else:
        o.forme(E('pivot', None, V(lx + 0.006, cy, 0.0), V(0.012, 0.012, 0.012), couleur=K['metal'], maille=0.3))
        o.accroche('drapeau', [lx + 0.016, cy, 0.0], normale=(0, 1, 0), haut=(0, 0, -1))
    # Les prises : la fente (on y glisse une lettre tenue en pince : point d'entrée, direction pour
    # entrer, largeur et hauteur de l'ouverture) et la poignée de la porte (prise en pince).
    o.prise('fente', 'fente', centre=[0, FENTE, lz], entree=[0, 0, -1], largeur=0.2, hauteur=0.014)
    o.prise('poignee', 'pince', centre=[0, bas + 0.07, lz + 0.012], axe=[0, 1, 0], epaisseur=0.016, profondeur=0.012, approche=[0, 0, 1])
    o.appui('dessus', hauteur=cy + ly + 0.05, largeur=0.2, profondeur=0.14)     # le haut du toit, un peu bombé : de quoi y poser un colis léger
    return o

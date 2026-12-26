# Le tableau d'enquête de la poste (lot MQ, chapitre « Là-haut », 22/12) : ce que le panneau et les papiers partagent.
# Le panneau est au mur de gauche de la poste, à côté du grand plan du quartier général (qg_plan), vers l'avant de la
# pièce ; le vieux meuble est juste à côté. Repère du panneau : x vers la droite, y vers le haut, la face regarde +z.
# Les papiers sont fabriqués COUCHÉS (la face regarde +y, le haut du texte vers -z, origine au milieu du dos), comme la
# lettre violette : posés à plat (par terre, sur la tablette) ou épinglés (accroche du panneau), c'est le même objet.
import numpy as np

from fabrique.base import Bo, E, V
from fabrique.ouvrage import Objet

LARGE, BAS, HAUT = 0.42, 0.80, 1.46              # demi-largeur, bas et haut du liège
FACE = 0.024                                     # la face du liège
COLONNES = {'qui': -0.28, 'comment': 0.0, 'pourquoi': 0.28}   # les trois cases, de gauche à droite (milieux)
COL = 0.135                                      # demi-largeur d'une case
TITRE_Y = 1.375                                  # l'étiquette du titre de chaque case
PLACES_Y = (1.225, 1.075, 0.925)                 # les papiers épinglés dans une case, de haut en bas
TABLETTE_Y, TABLETTE_P = 0.76, 0.075             # la tablette sous le liège : hauteur du dessus, profondeur
PENCHE = 0.35                                    # les papiers de la tablette s'appuient au liège (penchés de 20°)
TABLETTE_X = (-0.3, -0.1, 0.1, 0.3)              # où reposent les papiers pas encore épinglés


def papier(ident, nom, largeur, hauteur, K, dessin=None, epaisseur=0.0012, marge=0.012, image=256):
    """Un papier couché : une feuille, une étiquette vierge « texte » (le jeu y écrit), un dessin à la peinture (pas un
    mot). K : couleurs (« papier », « dos », « bord », « zone » pour le fond de l'étiquette)."""
    o = Objet(ident, nom, image=image, mode='assemble', lisse=False)
    if image > 256:                           # lu de près : le dos du papier laisse la place à sa face
        o.nettete(lambda C, n: n[:, 1] < 0.5)
    Kc = o.couleurs(**K)
    K.update({k: Kc[k] for k in K})          # le dessin de l'appelant lit les mêmes couleurs
    lx, lz, e = largeur / 2, hauteur / 2, epaisseur / 2

    def peindre(P):
        dessus = P[:, 1] > e * 0.5
        col = np.where(dessus[:, None], K['papier'], K['dos'])
        bord = dessus & ((np.abs(P[:, 0]) > lx - 0.005) | (np.abs(P[:, 2]) > lz - 0.005))
        col[bord] = K['bord']
        if 'zone' in K:
            z = dessus & (np.abs(P[:, 0]) < lx - marge + 0.003) & (np.abs(P[:, 2]) < lz - marge + 0.003) & ~bord
            col[z] = K['zone']
        if dessin is not None:
            dessin(P, col, dessus)
        return col
    o.forme(Bo('feuille', None, V(0, e, 0), V(lx, e, lz), paint=peindre, proxy='objet', partie='objet'))
    o.etiquette('texte', [0, epaisseur + 0.0004, 0], 2 * (lx - marge), 2 * (lz - marge), normale=[0, 1, 0], haut=[0, 0, -1])
    o.info['pose'] = dict(hauteur=0.0)
    return o


def punaise(o, x, z, couleur):
    """Une punaise plantée en haut du papier (couché : vers -z)."""
    o.forme(E('punaise', None, V(x, 0.004, z), V(0.006, 0.004, 0.006), couleur=o.couleurs(punaise=couleur)['punaise'], maille=0.3))

# Un colis : une boîte en carton que l'on porte à deux mains, une paume de chaque côté.
# Origine au milieu du fond ; x la largeur (entre les deux mains), y la hauteur, z la profondeur.
import numpy as np

from fabrique.base import Bo, V
from fabrique.ouvrage import Objet

LARGEUR, HAUTEUR, PROFONDEUR = 0.30, 0.20, 0.22


def decrire():
    o = Objet('colis', 'Colis', image=256, mode='assemble', lisse=False)
    K = o.couleurs(carton='#C79A62', ombre='#B0844F', ruban='#E3D2A8', etiquette='#FBF6EC', encre='#3B3A48')
    lx, h, lz = LARGEUR / 2, HAUTEUR, PROFONDEUR / 2

    def carton(P):
        col = np.tile(K['carton'], (len(P), 1))
        dessus = P[:, 1] > h - 0.001
        col[np.abs(P[:, 0]) < 0.025] = K['ruban']                                    # le ruban adhésif, par-dessus et sur les côtés
        col[dessus & (np.abs(P[:, 2]) < 0.002)] = K['ombre']                         # la fente entre les deux rabats
        face = P[:, 2] > lz - 0.001                                                  # l'étiquette sur la face avant
        et = face & (P[:, 0] > 0.04) & (P[:, 0] < 0.13) & (P[:, 1] > 0.05) & (P[:, 1] < 0.11)
        col[et] = K['etiquette']
        col[et & (np.abs(((P[:, 1] - 0.065) * 1000) % 14 - 7) < 1.5) & (P[:, 0] < 0.115)] = K['encre']   # trois lignes d'adresse
        return col
    o.forme(Bo('boite', None, V(0, h / 2, 0), V(lx, h / 2, lz), paint=carton, proxy='objet', partie='objet'))
    # La prise : deux paumes à plat sur les côtés, à mi-hauteur. Chaque main dit son point de contact
    # et la direction vers laquelle regarde sa paume (vers le colis).
    o.prise('cotes', 'deux-mains', centre=[0, h / 2, 0], ecart=LARGEUR, largeur=LARGEUR, hauteur=HAUTEUR, profondeur=PROFONDEUR,
            mains=dict(L=dict(point=[lx, h / 2, 0], paume=[-1, 0, 0]), R=dict(point=[-lx, h / 2, 0], paume=[1, 0, 0])))
    o.appui('dessus', hauteur=h, largeur=LARGEUR, profondeur=PROFONDEUR)
    o.info['pose'] = dict(hauteur=0.0)
    return o

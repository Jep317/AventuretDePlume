# Le cadre du vieux plan (lot T1, voir _grenier.py) : un cadre de bois à plat, six cases (trois colonnes, deux rangs)
# où l'on pose les morceaux du plan déchiré. Chaque case est un emplacement (prise « place.1 » à « place.6 », de
# gauche à droite, rang du haut puis du bas ; src/poser.ts). Les marges de gauche et de droite portent des
# étiquettes vierges « g.1 », « g.2 », « d.1 », « d.2 » (une moitié de mot à la hauteur de chaque rang : elle se
# recolle avec le bord du morceau voisin). Le haut du plan est vers -z ; on le lit depuis +z.
# Origine : au milieu du dessous, posé sur un appui.
import numpy as np

from fabrique.base import Bo, V
from fabrique.ouvrage import Objet
from objets._grenier import CADRE_H, CASE, COLS, EP, FOND_H, MARGE_X, MARGE_Z, MORCEAU, RANGS, case

ETQ = (0.1, 0.045)


def decrire():
    o = Objet('grenier_cadre', 'Le cadre du vieux plan', image=512, mode='assemble', lisse=False)
    K = o.couleurs(bois='#7A5232', bois2='#946A44', fond='#5E4632', trait='#4A3624')
    lx, lz = COLS * CASE[0] / 2, RANGS * CASE[1] / 2
    X, Z = lx + MARGE_X, lz + MARGE_Z
    # le fond des cases (sombre, avec les traits des cases), puis les quatre bords
    def fond(P):
        col = np.tile(K['fond'], (len(P), 1))
        u, v = (P[:, 0] + lx) / CASE[0], (P[:, 2] + lz) / CASE[1]
        col[(np.abs(u - np.round(u)) * CASE[0] < 0.003) | (np.abs(v - np.round(v)) * CASE[1] < 0.003)] = K['trait']
        return col
    o.forme(Bo('fond', None, V(0, FOND_H / 2, 0), V(lx, FOND_H / 2, lz), paint=fond, proxy='meuble'))
    veine = lambda P: np.where((np.sin(P[:, 0] * 90 + np.sin(P[:, 2] * 20)) > 0.7)[:, None], K['bois2'], K['bois'])
    for s in (-1, 1):
        o.forme(Bo(f'marge_x{s}', None, V(s * (lx + MARGE_X / 2), CADRE_H / 2, 0), V(MARGE_X / 2, CADRE_H / 2, Z), paint=veine, proxy='meuble'))
        o.forme(Bo(f'marge_z{s}', None, V(0, CADRE_H / 2, s * (lz + MARGE_Z / 2)), V(lx, CADRE_H / 2, MARGE_Z / 2), paint=veine, proxy='meuble'))
    for k in range(1, COLS * RANGS + 1):
        x, z = case(k)
        o.prise(f'place.{k}', 'place', centre=[x, FOND_H, z], long=[0, 0, 1], largeur=MORCEAU[0])
    # les moitiés de mots des marges : à la hauteur de chaque rang, contre le bord des cases
    for j in range(RANGS):
        z = case(1 + j * COLS)[1]
        for nom, s in (('g', -1), ('d', 1)):
            o.etiquette(f'{nom}.{j + 1}', [s * (lx + MARGE_X / 2), CADRE_H + 0.0004, z], ETQ[0], ETQ[1], normale=(0, 1, 0), haut=(0, 0, -1))
    o.appui('cases', hauteur=FOND_H, largeur=2 * lx, profondeur=2 * lz)
    o.info['pose'] = dict(hauteur=0.0)
    o.info['morceau'] = dict(largeur=MORCEAU[0], profondeur=MORCEAU[1], epaisseur=EP)
    return o

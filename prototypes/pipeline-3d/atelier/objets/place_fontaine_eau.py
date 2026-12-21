# Place vivante : l'eau de la fontaine (accrochée au bassin, accroche « eau »). Une nappe à vaguelettes et
# reflets (les filets qui tombent de la vasque sont à part : place_fontaine_jets). La page la fait vivre :
# la nappe tourne lentement (les reflets bougent), monte et descend à peine, les filets ondulent, et des
# ronds s'élargissent et s'effacent (place_fontaine_rond). Origine au niveau de l'eau, au centre.
import numpy as np

from fabrique.base import Cy, V
from fabrique.ouvrage import Objet

R = 0.62                    # rayon de la nappe (dans le mur du bassin)


def decrire():
    o = Objet('place_fontaine_eau', 'Eau de la fontaine', image=256, mode='assemble', lisse=True)
    K = o.couleurs(eau='#4F9CC6', clair='#9ED3EC', fonce='#3B82AE', filet='#DDF2FB')

    def nappe(P):
        r = np.hypot(P[:, 0], P[:, 2])
        a = np.arctan2(P[:, 2], P[:, 0])
        col = np.tile(K['eau'], (len(P), 1))
        col[np.sin(r * 38 + np.sin(a * 5) * 1.5) > 0.7] = K['clair']
        col[np.sin(r * 23 - np.cos(a * 3) * 2.0) < -0.85] = K['fonce']
        col[r > R - 0.03] = K['fonce']
        return col
    o.forme(Cy('nappe', None, V(0, -0.012, 0), V(0, 0.0, 0), R, paint=nappe, cotes=36))
    return o

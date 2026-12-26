# La sacoche du facteur tenue à la main (avant d'être portée en bandoulière : la pièce `sacoche` du
# vestiaire). Mêmes couleurs que la pièce. La sangle est repliée sur le rabat et dépasse de chaque
# côté : on la passe d'une main à l'autre en la pinçant par un bout, comme la lettre par ses côtés.
# Origine au milieu de la sangle ; x la largeur, y vers le haut ; le sac pend dessous.
import numpy as np

from fabrique.base import Bo, E, V
from fabrique.ouvrage import Objet

LARGEUR, HAUTEUR, PROFONDEUR = 0.11, 0.10, 0.06      # le sac
DEPASSE, BANDE, EPAISSEUR = 0.03, 0.024, 0.004         # la sangle : ce qui dépasse de chaque côté, sa largeur, son épaisseur
JOUR = 0.14                                           # l'air entre la sangle tenue et le sac : les doigts qui pincent n'entrent pas dans le sac
# Réglés au contrôle (scene/sacoche.json) : sangle plus longue (prises à plus de 13 cm), le bras de Plume
# passe dans sa tête et celui de Barnabé dans son ventre à la remise ; sac plus haut, les doigts y entrent.


def decrire():
    o = Objet('sacoche_main', 'Sacoche (tenue à la main)', image=256, mode='assemble', lisse=False)
    K = o.couleurs(sac='#B7773F', fonce='#8E5A2E', or_='#F6C445')
    lx, h, lz = LARGEUR / 2, HAUTEUR, PROFONDEUR / 2
    e = EPAISSEUR / 2

    def sac(P):
        col = np.tile(K['sac'], (len(P), 1))
        rabat = (P[:, 2] > lz - 0.001) & (P[:, 1] > -JOUR - h * 0.45)          # le rabat sur la face avant
        col[rabat] = K['fonce']
        return col
    o.forme(Bo('sac', None, V(0, -h / 2 - JOUR, 0), V(lx, h / 2, lz), paint=sac, proxy='objet', partie='objet'))
    o.forme(E('fermoir', None, V(0, -JOUR - h * 0.5, lz + 0.003), V(0.014, 0.014, 0.005), couleur=K['or_']))
    o.forme(Bo('sangle', None, V(0, 0, 0), V(lx + DEPASSE, e, BANDE / 2), couleur=K['fonce'], proxy='objet', partie='objet'))
    # la sangle descend de chaque côté jusqu'au sac
    for nom, sx in (('attacheG', 1), ('attacheD', -1)):
        o.forme(Bo(nom, None, V(sx * 0.016, -JOUR / 2, 0), V(0.008, JOUR / 2, BANDE / 2 * 0.8), couleur=K['fonce']))
    # Les deux bouts de la sangle, pris en pince (pouce dessus, doigts dessous), à 2 cm du bout.
    for nom, sx in (('gauche', 1), ('droite', -1)):
        o.prise(nom, 'pince', centre=[sx * (lx + DEPASSE - 0.02), e, 0], axe=[0, 1, 0], epaisseur=EPAISSEUR, profondeur=0.02,
                approche=[sx, 0, 0], largeur=BANDE, hauteur=BANDE)
    o.info['pose'] = dict(hauteur=h + JOUR)
    return o

# L'enveloppe violette du grenier (lot T1) : Lola l'a trouvée coincée dans les poutres ; même encre brillante que
# les lettres mystérieuses (des traits d'encre violet vif : la page y pose une lueur qui bat doucement). Dedans, le
# vieux plan déchiré. Ouverte, le rabat levé. Étiquette vierge « dessus » (ce qui est écrit sur l'enveloppe, s'il
# faut quelque chose : les fiches le disent). Prises en pince par les petits côtés (comme une lettre).
# À plat : x la largeur, z la hauteur (le haut vers -z), y l'épaisseur ; origine au milieu, en bas.
import numpy as np

from fabrique.base import Bo, V, Rx
from fabrique.ouvrage import Objet
from objets.lettre import prises_cotes

LARGEUR, HAUTEUR, EPAISSEUR = 0.18, 0.12, 0.008


def decrire():
    o = Objet('grenier_enveloppe', 'L\'enveloppe violette du grenier', image=256, mode='assemble', lisse=False)
    K = o.couleurs(papier='#8F63C4', clair='#A47BD6', encre='#E2C2FF', pli='#6E4A9C')
    lx, lz, e = LARGEUR / 2, HAUTEUR / 2, EPAISSEUR / 2

    def papier(P):
        col = np.tile(K['papier'], (len(P), 1))
        # les plis en V du dos de l'enveloppe, et des boucles d'encre brillante (sans mot) dans un coin
        col[np.abs(np.abs(P[:, 0]) * (lz / lx) - (P[:, 2] + lz) * 0.9) < 0.002] = K['pli']
        b = (P[:, 0] - 0.04) ** 2 / 0.03 ** 2 + (P[:, 2] - 0.025) ** 2 / 0.012 ** 2
        col[(np.abs(np.sin(P[:, 0] * 260) * 0.008 - (P[:, 2] - 0.025)) < 0.0018) & (b < 1)] = K['encre']
        col[(np.abs(P[:, 2] - 0.045) < 0.0016) & (np.abs(P[:, 0] - 0.035) < 0.03)] = K['encre']
        return col
    o.forme(Bo('enveloppe', None, V(0, e, 0), V(lx, e, lz), paint=papier, proxy='objet', partie='objet'))
    # le rabat ouvert, levé à demi
    a = 0.9
    o.forme(Bo('rabat', None, V(0, 2 * e + np.sin(a) * 0.03, -lz - np.cos(a) * 0.03), V(lx - 0.004, 0.0015, 0.03), R=Rx(a), couleur=K['clair']))
    # le bout du plan qui dépasse (vieux papier)
    o.forme(Bo('plan_dedans', None, V(0.01, 2 * e - 0.001, -lz + 0.012), V(lx - 0.02, 0.0012, 0.02), couleur='#E3CFA3'))
    prises_cotes(o, LARGEUR, HAUTEUR, EPAISSEUR)
    o.etiquette('dessus', [-0.025, 2 * e + 0.0004, 0.01], 0.1, 0.05, normale=(0, 1, 0), haut=(0, 0, -1))
    o.accroche('lueur', (0.04, 2 * e + 0.002, 0.03), normale=(0, 1, 0), haut=(0, 0, -1))
    o.info['pose'] = dict(hauteur=0.0)
    return o

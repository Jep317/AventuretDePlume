# Une lettre dans son enveloppe : un objet plat que l'on prend du bout des doigts (pince).
# Posée à plat : x la largeur, z la hauteur de l'enveloppe, y son épaisseur. Origine au milieu, en bas.
import numpy as np

from fabrique.base import Bo, E, V
from fabrique.ouvrage import Objet

LARGEUR, HAUTEUR, EPAISSEUR = 0.16, 0.11, 0.004


def decrire():
    o = Objet('lettre', 'Lettre', image=256, mode='assemble', lisse=False)
    K = o.couleurs(papier='#F4EBD6', pli='#D9CBAA', cachet='#B8322A', timbre='#6C9BD2')
    lx, lz, e = LARGEUR / 2, HAUTEUR / 2, EPAISSEUR / 2

    def papier(P):
        col = np.tile(K['papier'], (len(P), 1))
        dessus = P[:, 1] > e * 0.5
        # le rabat : les deux plis en V qui partent des coins du haut (côté -z) vers le milieu
        v = np.abs(np.abs(P[:, 0]) / lx * lz * 0.95 - (P[:, 2] + lz)) < 0.0018
        col[dessus & v] = K['pli']
        # le timbre, dans le coin en haut à droite
        t = dessus & (P[:, 0] < -lx + 0.032) & (P[:, 0] > -lx + 0.008) & (P[:, 2] < -lz + 0.03) & (P[:, 2] > -lz + 0.006)
        col[t] = K['timbre']
        return col
    o.forme(Bo('enveloppe', None, V(0, e, 0), V(lx, e, lz), paint=papier, proxy='objet', partie='objet'))
    o.forme(E('cachet', None, V(0, 2 * e, -lz * 0.08), V(0.009, 0.0015, 0.009), couleur=K['cachet']))
    # La prise : une pince (pouce dessus, doigts dessous) au milieu du bord proche (+z), à 1,5 cm du bord.
    # axe : direction dans laquelle les doigts se serrent ; approche : d'où arrive la main.
    o.prise('bord', 'pince', centre=[0, e, lz - 0.015], axe=[0, 1, 0], epaisseur=EPAISSEUR, profondeur=0.015,
            approche=[0, 0, 1], largeur=LARGEUR, hauteur=HAUTEUR)
    prises_cotes(o)
    # Le nom, sous le cachet, écrit par le jeu ; la main qui montre la lettre le laisse libre (src/cache-ecrit.ts).
    o.etiquette('nom', [0, 2 * e + 0.0004, 0.028], 0.11, 0.044, normale=[0, 1, 0], haut=[0, 0, -1])
    o.info['pose'] = dict(hauteur=0.0)
    return o


def prises_cotes(o, largeur=LARGEUR, hauteur=HAUTEUR, epaisseur=EPAISSEUR):
    """Les deux petits côtés d'un objet plat, pris chacun en pince : pour le passer d'une main à l'autre,
    ou le tenir à deux mains pour le lire. Les mains restent loin l'une de l'autre (13 cm entre les deux
    pinces sur une lettre). Commun à la lettre et à la lettre violette."""
    lx, e = largeur / 2, epaisseur / 2
    for nom, sx in (('gauche', 1), ('droite', -1)):
        o.prise(nom, 'pince', centre=[sx * (lx - 0.015), e, 0], axe=[0, 1, 0], epaisseur=epaisseur, profondeur=0.015,
                approche=[sx, 0, 0], largeur=hauteur, hauteur=largeur)

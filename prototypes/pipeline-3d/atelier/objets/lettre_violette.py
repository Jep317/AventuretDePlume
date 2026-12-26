# La lettre violette du prologue : la feuille pliée que Plume sort de sa poche en arrivant au quai et
# qu'elle lit avec l'enfant (défi lettre-violette-1). Mêmes mesures que la lettre (16 × 11 cm) pour que
# les gestes et les plans déjà trouvés pour une lettre resservent.
# Posée à plat : x la largeur, z la hauteur, y l'épaisseur ; origine au milieu, en bas.
# Aucun texte n'est peint : le dessus porte une étiquette vierge (`texte`) où le jeu écrit le texte du
# défi, lu dans les fiches de l'histoire. Le haut du texte est vers -z (le bord loin de qui la tient).
# Deux prises en pince, une à chaque petit côté (`prises_cotes`, commun avec la lettre) : Plume la tient
# à deux mains pour la lire, les pouces sur les marges, hors de l'étiquette.
import numpy as np

from fabrique.base import Bo, E, V
from fabrique.ouvrage import Objet
from objets.lettre import EPAISSEUR, HAUTEUR, LARGEUR, prises_cotes

MARGE_COTE = 0.032      # la marge des pouces (pince à 1,5 cm du bord, 1,5 cm de profondeur)
MARGE = 0.01


def decrire():
    o = Objet('lettre_violette', 'Lettre violette', image=256, mode='assemble', lisse=False)
    K = o.couleurs(papier='#EADFF7', cadre='#7E4FB3', dos='#A07ACF', pli='#7E5BAA', tache='#5E3591')
    lx, lz, e = LARGEUR / 2, HAUTEUR / 2, EPAISSEUR / 2

    def papier(P):
        dessus = P[:, 1] > e * 0.5
        col = np.where(dessus[:, None], K['papier'], K['dos'])
        # un filet violet tout autour du dessus, et le pli au milieu du dos (une feuille pliée en deux)
        bord = dessus & ((np.abs(P[:, 0]) > lx - 0.006) | (np.abs(P[:, 2]) > lz - 0.006))
        col[bord] = K['cadre']
        col[~dessus & (np.abs(P[:, 0]) < 0.0012)] = K['pli']
        # la petite tache d'encre violette, dans un coin de la marge (un indice du prologue : l'encre violette)
        t = dessus & (np.hypot((P[:, 0] + lx - 0.016) / 1.4, P[:, 2] - lz + 0.017) < 0.0055)
        col[t] = K['tache']
        return col
    o.forme(Bo('feuille', None, V(0, e, 0), V(lx, e, lz), paint=papier, proxy='objet', partie='objet'))
    # Une goutte d'encre séchée en relief sur la tache : un rien qui accroche la lumière.
    o.forme(E('goutte', None, V(-lx + 0.016, 2 * e, lz - 0.017), V(0.004, 0.0008, 0.003), couleur=K['tache']))
    prises_cotes(o)
    # Le texte : tout le dessus sauf les marges des pouces (côtés) et le filet (haut et bas).
    o.etiquette('texte', [0, 2 * e + 0.0004, 0], 2 * (lx - MARGE_COTE), 2 * (lz - MARGE), normale=[0, 1, 0], haut=[0, 0, -1])
    o.info['pose'] = dict(hauteur=0.0)
    return o

# La forêt des Murmures (lot MF) : le papier bleu tombé sur le sentier, le poème de Pépin (sans signature, une
# petite note de musique à la place). Une feuille pliée en deux, à demi ouverte, posée par terre. RIEN n'est écrit
# ici : l'étiquette « texte » (sur le dessus, vierge) reçoit le poème des fiches, après relecture (« à écrire »).
# Bleu clair (ce n'est pas le violet des lettres mystérieuses). Origine au sol, au pli.
import numpy as np

from fabrique.base import Bo, E, V, Ry, Rz
from fabrique.ouvrage import Objet

LX, LZ = 0.11, 0.15         # demi-largeur d'une moitié (le long de x), demi-hauteur (le long de z)
OUVERT = 0.12               # le pli se soulève un peu


def decrire():
    o = Objet('murmures_poeme', 'Le papier bleu (le poème)', image=256, mode='assemble', lisse=False)
    K = o.couleurs(papier='#A9CBE8', pli='#93B8DA', encre='#2A3550')
    # deux moitiés : la droite (où le poème est écrit) à plat, la gauche à peine relevée
    o.forme(Bo('droite', None, V(LX, 0.004, 0), V(LX, 0.002, LZ), couleur=K['papier']))
    o.forme(Bo('gauche', None, V(-LX * np.cos(OUVERT), 0.004 + LX * np.sin(OUVERT), 0), V(LX, 0.002, LZ), R=Rz(-OUVERT), couleur=K['pli']))
    # la signature : une petite note de musique dessinée à l'encre en bas à droite (pas un texte : un dessin)
    nx, nz = 2 * LX - 0.035, LZ - 0.03
    o.forme(E('note', None, V(nx, 0.0062, nz), V(0.009, 0.0008, 0.007), couleur=K['encre'], maille=0.3))
    o.forme(Bo('hampe', None, V(nx + 0.008, 0.0062, nz - 0.017), V(0.0016, 0.0006, 0.017), couleur=K['encre']))
    o.forme(Bo('crochet', None, V(nx + 0.014, 0.0062, nz - 0.03), V(0.006, 0.0006, 0.0018), R=Ry(0.5), couleur=K['encre']))
    o.etiquette('texte', (LX - 0.01, 0.0065, -0.012), largeur=2 * LX * 0.78, hauteur=2 * LZ * 0.78, normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('papier', (0, 0.02, 0), (2 * LX, 0.03, LZ))
    return o

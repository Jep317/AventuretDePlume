# La vieille cloche des grottes (lot RG), à gauche de la bouche : un portique de deux poteaux sous un petit toit de
# bardeaux, et à ses pieds une pierre plate où une inscription est gravée (étiquette vierge « inscription » : le jeu y
# grave le texte du défi inscription-de-la-cloche, P1, P3 ou P5). La cloche, son battant et sa corde sont un objet à
# part (grottes_cloche_bronze), accroché sous la traverse (accroche « cloche ») : la page la fait se balancer.
# Origine : au pied, entre les deux poteaux ; la pierre est devant (+z). Prise « corde » (bout de la corde, à la
# hauteur des ailes de Plume) pour le geste « maintenir » ; zone « corde » pour la toucher ; zone « inscription ».
import numpy as np

from fabrique.base import Bo, Cy, E, V, Rx, Rz
from fabrique.ouvrage import Objet
from objets._grottes import roche, roche_douce
from objets._village import planches

HAUT = 1.62                 # le dessous de la traverse
ECART = 0.42                # demi-écart des poteaux
PIERRE = (0.0, 0.36)        # la pierre gravée : son centre au sol (x, z)
FACE = (0.56, 0.36)         # la face gravée (largeur, hauteur)
PENCHE = 0.35               # la face penche en arrière (rad) : on la lit en se penchant


def decrire(doux=False):
    o = Objet('grottes_cloche' + ('_doux' if doux else ''), 'La vieille cloche des grottes', image=512, mode='assemble', lisse=False)
    K = o.couleurs(bois='#6B5236', bois2='#55412B', bardeau='#7E6A55', bardeau2='#665543', fer='#3D4148',
                   pierre='#A39C90', clair='#B5AEA2', sombre='#7E776C', mousse='#6F8B4E')
    # Les deux poteaux, plantés dans deux pierres ; la traverse ; deux jambes de force.
    for s in (-1, 1):
        o.forme(Cy(f'poteau{s}', None, V(s * ECART, 0, 0), V(s * ECART, HAUT + 0.12, 0), 0.045, cotes=8, couleur=K['bois'], proxy='meuble'))
        o.forme(E(f'pied{s}', None, V(s * ECART, 0.03, 0), V(0.12, 0.06, 0.11), couleur=K['sombre'], maille=0.3))
        o.forme(Bo(f'jambe{s}', None, V(s * (ECART - 0.11), HAUT - 0.1, 0), V(0.02, 0.15, 0.025), R=Rz(s * 0.75), couleur=K['bois2']))
    o.forme(Bo('traverse', None, V(0, HAUT + 0.04, 0), V(ECART + 0.1, 0.045, 0.05), couleur=K['bois'], proxy='meuble'))
    # Le petit toit à deux pans (bardeaux), qui garde la cloche de la pluie.
    bard = planches(K['bardeau'], K['bardeau2'], axe=0, pas=0.07, part=0.1)
    for s in (-1, 1):
        o.forme(Bo(f'toit{s}', None, V(0, HAUT + 0.24, s * 0.13), V(ECART + 0.2, 0.015, 0.16), R=Rx(s * 0.75), paint=bard))
    o.forme(Bo('faitage', None, V(0, HAUT + 0.34, 0), V(ECART + 0.2, 0.025, 0.025), couleur=K['bois2']))
    o.accroche('cloche', (0, HAUT, 0), normale=(0, 1, 0), haut=(0, 0, -1))
    # La pierre gravée, posée devant, penchée en arrière.
    R = roche_douce(0.0, 0.4, pied='#968C80', sommet='#ADA498') if doux else roche(K['pierre'], K['clair'], K['sombre'])
    px, pz = PIERRE
    yc = 0.2
    o.forme(Bo('pierre', None, V(px, yc, pz), V(FACE[0] / 2 + 0.05, FACE[1] / 2 + 0.06, 0.07), R=Rx(-PENCHE), paint=R, proxy='meuble'))
    o.forme(E('pierre_dos', None, V(px, 0.08, pz - 0.1), V(FACE[0] / 2 + 0.08, 0.1, 0.12), paint=R, maille=0.3))
    o.forme(E('mousse', None, V(px - 0.25, 0.03, pz + 0.08), V(0.07, 0.03, 0.05), couleur=K['mousse'], maille=0.3))
    n = (0.0, np.sin(PENCHE), np.cos(PENCHE))
    c = (px, yc + n[1] * 0.0705, pz + n[2] * 0.0705)
    o.etiquette('inscription', [round(v, 4) for v in c], FACE[0], FACE[1], normale=[round(v, 4) for v in n], haut=[0, round(np.cos(PENCHE), 4), round(-np.sin(PENCHE), 4)])
    o.zone('inscription', (px, yc, pz), (FACE[0] / 2 + 0.04, FACE[1] / 2 + 0.06, 0.1))
    # Le bout de la corde (la corde elle-même pend de la cloche : grottes_cloche_bronze), à hauteur d'aile.
    o.prise('corde', 'paume', rayon=0.02, centre=[0, 0.5, 0.0])
    o.zone('corde', (0, 0.75, 0), (0.08, 0.35, 0.08))
    o.place('plume', (0.0, 0.32), np.pi)
    return o

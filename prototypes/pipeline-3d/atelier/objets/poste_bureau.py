# Le bureau de la poste : un plateau sur deux caissons à tiroirs ; dessus, l'encrier et sa plume, le
# tampon, la lampe verte, des papiers et une lettre. Origine au sol, au milieu ; le dos du bureau est
# vers -z (contre le mur), on s'y assoit par +z. À la taille de Barnabé (plateau à 0,5 m).
import math

import numpy as np

from fabrique.base import Bo, C, E, V, Rx, Ry, Rz
from fabrique.ouvrage import Objet
from objets._poste import grossir

LX, LZ, H = 0.4, 0.19, 0.5        # demi-largeur, demi-profondeur, hauteur du plateau


def decrire():
    o = Objet('poste_bureau', 'Bureau de la poste', image=512, mode='assemble', lisse=False)
    K = o.couleurs(bois='#B07A4F', fonce='#5A3B25', tiroir='#9E6A42', bouton='#E3C27A', vert='#3F8A5A',
                   laiton='#C9A040', ampoule='#FFF1B0', encre='#2E3A66', plume='#F7F2E6', papier='#FBF6E8',
                   lettre='#F3E6C8', tampon='#C8573F', manche='#7A5233')
    o.forme(Bo('plateau', None, V(0, H - 0.015, 0), V(LX, 0.015, LZ), couleur=K['fonce'], proxy='meuble', partie='meuble'))
    cais = 0.12
    for i, s in enumerate((-1, 1)):
        cx = s * (LX - cais - 0.01)

        def tiroirs(P, cx=cx):
            col = np.tile(K['bois'], (len(P), 1))
            avant = P[:, 2] > LZ - 0.012
            v = (P[:, 1] / (H - 0.03)) * 3
            t = avant & (np.abs(P[:, 0] - cx) < cais - 0.015) & ((v % 1) > 0.08) & ((v % 1) < 0.92)
            col[t] = K['tiroir']
            col[t & (np.abs(P[:, 0] - cx) < 0.018) & (np.abs((v % 1) - 0.5) < 0.08)] = K['bouton']
            return col
        o.forme(Bo(f'caisson{i}', None, V(cx, (H - 0.03) / 2, 0), V(cais, (H - 0.03) / 2, LZ - 0.01), paint=tiroirs, proxy='meuble', partie='meuble'))
    o.forme(Bo('fond', None, V(0, H * 0.55, -LZ + 0.02), V(LX - 0.2, H * 0.3, 0.01), couleur=K['bois']))
    top = H
    # La lampe de bureau, à gauche : pied, bras, abat-jour vert.
    lx = -0.27
    o.forme(E('lampe_pied', None, V(lx, top + 0.012, -0.07), V(0.06, 0.012, 0.06), couleur=K['laiton']))
    o.forme(C('lampe_bras', None, V(lx, top + 0.02, -0.07), V(lx + 0.03, top + 0.2, -0.04), 0.008, couleur=K['laiton']))
    o.forme(E('abat_jour', None, V(lx + 0.06, top + 0.2, -0.02), V(0.085, 0.045, 0.06), R=Rz(-0.35), couleur=K['vert']))
    o.forme(E('ampoule', None, V(lx + 0.07, top + 0.165, -0.02), V(0.025, 0.02, 0.025), couleur=K['ampoule']))
    # L'encrier et sa plume.
    ex = 0.24
    o.forme(E('encrier', None, V(ex, top + 0.025, -0.05), V(0.035, 0.028, 0.035), couleur=K['encre']))
    o.forme(C('col_encrier', None, V(ex, top + 0.045, -0.05), V(ex, top + 0.062, -0.05), 0.014, couleur=K['encre']))
    R = Rz(-0.45) @ Rx(0.1)
    o.forme(E('plume_ecrire', None, V(ex + 0.05, top + 0.15, -0.05), V(0.016, 0.09, 0.004), R=R, couleur=K['plume']))
    o.forme(C('tuyau', None, V(ex + 0.008, top + 0.055, -0.05), V(ex + 0.06, top + 0.17, -0.05), 0.0025, couleur=K['fonce']))
    # Le tampon et son encreur.
    tx = 0.06
    o.forme(Bo('tampon_base', None, V(tx, top + 0.012, 0.02), V(0.03, 0.012, 0.022), couleur=K['tampon']))
    o.forme(C('tampon_manche', None, V(tx, top + 0.024, 0.02), V(tx, top + 0.07, 0.02), 0.009, couleur=K['manche']))
    o.forme(E('tampon_boule', None, V(tx, top + 0.08, 0.02), V(0.018, 0.016, 0.018), couleur=K['manche']))
    o.forme(Bo('encreur', None, V(tx + 0.08, top + 0.008, 0.04), V(0.035, 0.008, 0.025), couleur=K['encre']))
    # Des papiers et une lettre.
    o.forme(Bo('papier0', None, V(-0.06, top + 0.003, 0.05), V(0.075, 0.003, 0.1), R=Ry(0.25), couleur=K['papier']))
    o.forme(Bo('papier1', None, V(-0.04, top + 0.008, 0.06), V(0.07, 0.002, 0.095), R=Ry(-0.12), couleur=K['papier']))
    o.forme(Bo('lettre', None, V(0.2, top + 0.004, 0.1), V(0.06, 0.003, 0.04), R=Ry(0.4), couleur=K['lettre']))
    grossir(o)
    return o

# Place vivante : un moineau qui picore les miettes sur les pavés (comme les petites bêtes d'un décor de
# jeu d'enfant). Un objet entier, que la page fait sautiller, picorer, et s'envoler quand on le touche.
# Origine au sol, sous les pattes ; il regarde +x.
import numpy as np

from fabrique.base import C, E, V
from fabrique.ouvrage import Objet
from objets._petites_betes import doux, fond, meler, net, oeil, patte_oiseau


def plumage(P):
    x, y, z = P[:, 0], P[:, 1], np.abs(P[:, 2])
    col = meler(fond(P, '#94683F'), '#7A5230', doux(-x, 0.03, 0.08))
    # le dos : des mèches sombres dans le sens des plumes
    meche = doux(np.sin(z * 2 * np.pi / 0.014 + 1.2) * np.sin(x * 2 * np.pi / 0.036 + z * 90), 0.25, 0.6)
    col = meler(col, '#5E4228', 0.7 * meche * doux(y, 0.088, 0.1) * (1 - doux(x, 0.03, 0.045)))
    col = meler(col, '#EFE2C8', 1 - doux(y - 0.3 * x, 0.063, 0.073))                      # le ventre
    # la tête : calotte brune, joues claires, bavette sombre
    t = doux(x + 0.45 * (y - 0.1), 0.036, 0.042) * doux(y, 0.094, 0.1)
    tete = meler(fond(P, '#F5ECDA'), '#8A5230', np.maximum(doux(y, 0.127, 0.131), 1 - doux(x, 0.046, 0.052)))
    tete = meler(tete, '#4A3428', (1 - doux(z, 0.008, 0.012)) * (1 - doux(y, 0.11, 0.114)))
    return col * (1 - t[:, None]) + tete * t[:, None]


def decrire():
    o = Objet('place_moineau', 'Moineau', image=256, voxel=0.0019, tris=1200, mode='fondu', lisse=True)
    k = dict(paint=plumage)
    o.forme(E('corps', None, V(0, 0.075, 0), V(0.066, 0.05, 0.047), **k))
    o.forme(E('poitrine', None, V(0.032, 0.08, 0), V(0.042, 0.042, 0.041), **k))
    o.forme(E('tete', None, V(0.063, 0.12, 0), V(0.04, 0.037, 0.038), **k))
    o.forme(C('croupion', None, V(-0.035, 0.08, 0), V(-0.08, 0.09, 0), 0.03, 0.012, **k))
    net(o)
    for s in (-1, 1):
        oeil(o, f'oeil{s}', (0.0835, 0.127, 0.0235 * s), 0.0105, (0.72, 0.08, 0.75 * s))
        patte_oiseau(o, f'patte{s}', (0.0, 0.035, 0.017 * s), (0.005, 0.0, 0.018 * s), '#D08E5E', 0.003, 0.018)
    for s in (-1, 0, 1):
        o.forme(C(f'queue{s}', None, V(-0.066, 0.088, 0.004 * s), V(-0.122, 0.103, 0.013 * s), 0.009, 0.0085, couleur='#5E4228' if s else '#7A5634', plat=0.3, face=V(0.2, 1, 0), maille=0.6), 'net')
    o.forme(C('bec_haut', None, V(0.097, 0.1175, 0), V(0.119, 0.1125, 0), 0.0085, 0.0016, couleur='#4A4754', maille=0.5), 'net')
    o.forme(C('bec_bas', None, V(0.096, 0.111, 0), V(0.113, 0.1095, 0), 0.0065, 0.0014, couleur='#6A6472', maille=0.5), 'net')
    # Les ailes sont à part (place_moineau_aile, accroches « aile.g » et « aile.d ») : repliées au sol, elles
    # s'ouvrent et battent quand il s'envole.
    for nom, s in (('aile.g', 1), ('aile.d', -1)):
        o.accroche(nom, [0.0, 0.095, 0.03 * s], normale=(0, 1, 0), haut=(0, 0, -1))
    return o

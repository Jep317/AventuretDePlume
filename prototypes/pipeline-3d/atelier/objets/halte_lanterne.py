# La Grande Lanterne, au sommet de la montagne du Grand Sapin, remodelée pour être vue DE PRÈS à la longue-vue
# de la halte (lot RE ; avant, au loin : une tour et une boule, riviere-monde.ts). Le but de l'aventure : son
# cristal est FENDU et brille mal. Une butte de rochers, une tour de pierre, une galerie, une cage de fer à huit
# montants sous un toit en dôme, et dedans le grand cristal (double pointe à six faces) traversé d'une fêlure
# sombre ; un éclat tombé sur la galerie. La lueur faible (qui vacille) est posée par la page (accroche
# « cristal » : le centre du cristal). Grande (9 m) : on la regarde à 115 m, à la longue-vue.
# Origine au pied de la tour, au sol du sommet.
import numpy as np

from fabrique.base import Bo, Cy, E, V
from fabrique.ouvrage import Objet

HT = 4.2                     # haut de la tour (la galerie)
CC = HT + 1.45               # centre du cristal


def decrire():
    o = Objet('halte_lanterne', 'La Grande Lanterne (cristal fendu)', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(roche='#8E8A84', roche2='#A39E96', neige='#F3F5F7', pierre='#CFC6B4', joint='#A69C88', fer='#2E3238',
                   toit='#3E5B73', or_='#D9B44A', cristal='#F4E7A2', cristal2='#E8D27A', fele='#5A4A2A', porte='#5E4430')
    for i, (x, z, r, h) in enumerate(((0, 0, 3.2, 1.3), (2.2, 1.2, 1.8, 1.0), (-2.0, 0.9, 1.6, 0.9), (0.6, -2.2, 2.0, 1.1), (-1.6, -1.6, 1.5, 0.8))):
        o.forme(E(f'roche{i}', None, V(x, -0.3, z), V(r, h, r * 0.9), couleur=K['roche' if i % 2 else 'roche2'], maille=0.35))
    o.forme(E('neige', None, V(-0.6, 0.2, -1.4), V(1.6, 0.5, 1.2), couleur=K['neige'], maille=0.3))

    def pierres(P):
        col = np.tile(K['pierre'], (len(P), 1))
        a = np.arctan2(P[:, 2], P[:, 0])
        rang = np.floor(P[:, 1] / 0.45)
        col[((P[:, 1] / 0.45) % 1) < 0.08] = K['joint']
        col[(((a / (2 * np.pi) * 9 + rang * 0.5) % 1) < 0.05)] = K['joint']
        return col
    o.forme(Cy('tour', None, V(0, 0, 0), V(0, HT, 0), 1.55, 1.25, paint=pierres, cotes=18))
    o.forme(Bo('porte', None, V(0, 0.75, 1.5), V(0.35, 0.75, 0.08), couleur=K['porte']))
    o.forme(Cy('galerie', None, V(0, HT, 0), V(0, HT + 0.18, 0), 1.6, couleur=K['fer'], cotes=18))
    o.forme(Cy('socle', None, V(0, HT + 0.18, 0), V(0, HT + 0.5, 0), 0.6, 0.4, couleur=K['or_'], cotes=12))
    for i in range(8):
        a = i * np.pi / 4
        x, z = 1.15 * np.cos(a), 1.15 * np.sin(a)
        o.forme(Cy(f'montant{i}', None, V(x, HT + 0.18, z), V(x, HT + 2.65, z), 0.04, couleur=K['fer'], cotes=6))
    o.forme(Cy('anneau_haut', None, V(0, HT + 2.6, 0), V(0, HT + 2.72, 0), 1.25, couleur=K['fer'], cotes=18))
    o.forme(E('dome', None, V(0, HT + 2.72, 0), V(1.3, 0.9, 1.3), couleur=K['toit'], maille=0.5))
    o.forme(Cy('fleche', None, V(0, HT + 3.55, 0), V(0, HT + 4.3, 0), 0.07, 0.0, couleur=K['or_'], cotes=6))
    o.forme(E('boule', None, V(0, HT + 3.6, 0), V(0.14, 0.14, 0.14), couleur=K['or_'], maille=0.4))

    # le cristal : deux pointes à six faces, une fêlure en zigzag qui le traverse de haut en bas
    def cristal(P):
        col = np.tile(K['cristal'], (len(P), 1))
        a = np.arctan2(P[:, 2], P[:, 0])
        col[((a / (2 * np.pi) * 6) % 1) < 0.5] = K['cristal2']
        y = P[:, 1] - CC
        zig = 0.18 * np.sin(y * 7.0) + 0.08 * np.sin(y * 17.0)
        fele = (np.abs(P[:, 0] - zig) < 0.045) & (P[:, 2] > -0.1)
        col[fele] = K['fele']
        return col
    o.forme(Cy('cristal_haut', None, V(0, CC, 0), V(0, CC + 1.1, 0), 0.82, 0.0, paint=cristal, cotes=6))
    o.forme(Cy('cristal_bas', None, V(0, CC, 0), V(0, CC - 0.95, 0), 0.82, 0.0, paint=cristal, cotes=6))
    o.forme(E('eclat', None, V(0.85, HT + 0.24, 0.6), V(0.18, 0.08, 0.12), couleur=K['cristal2'], maille=0.25))
    o.accroche('cristal', [0, CC, 0], normale=[0, 1, 0], haut=[0, 0, -1])
    return o

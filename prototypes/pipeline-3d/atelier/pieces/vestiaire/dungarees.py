# La salopette : un pantalon de toile qui monte à mi-ventre, deux jambes à revers, une bavette à poche et deux
# bretelles à bouton doré qui passent par-dessus les épaules et se croisent sur le pantalon dans le dos.
import numpy as np

from fabrique.base import SIDES, C, E, T, V, Yu, Zf, frame_y, piqure, trame_sur, unit
from fabrique.ouvrage import Piece
from pieces._outils import peau, sortir
from pieces.vestiaire._jeu import OR, anneau, bretelle, nuance

COULEURS = ['bleu', 'rouge', 'vert', 'rose']


def decrire(p, c):
    a = Piece('dungarees', p, 'corps', 'Salopette', image=512, tris=6000, voxel=0.004)
    e = 0.011
    tronc = p.info['ancres']['tronc']
    g = p.part(tronc['formes'][0])                                 # le ventre
    haut = g.c[1] + 0.1 * g.r[1]                                   # la ceinture
    bavette = haut + 0.58 * g.r[1]
    fond, sombre = nuance(c, 0), nuance(c, -0.18)
    demi = 0.42 * g.r[0]

    def toile(P):
        col = trame_sur(np.tile(fond, (len(P), 1)), P, pas=0.0035, force=0.09, serge=True)
        d = np.abs(P[:, 0]) - 0.0
        bas = P[:, 1] < haut
        col[bas & (d < 0.0016) & (P[:, 2] > 0)] = sombre             # la couture du milieu
        col[piqure(P[:, 1] - (haut - 0.022), P[:, 0] + P[:, 2], 0.0012)] = OR
        poche = (np.abs(P[:, 0]) < 0.55 * demi) & (np.abs(P[:, 1] - (haut + 0.055)) < 0.028) & (P[:, 2] > 0)
        col[poche] = trame_sur(np.tile(sombre, (len(P), 1)), P, pas=0.0035, force=0.09, serge=True)[poche]
        return col
    pantalon = a.forme(E('pantalon', 'hips', g.c, g.r + V(e, 0.7 * e, e), paint=toile, couleur=c, epouse=True, rase=haut))
    h = (1 - ((haut - g.c[1]) / g.r[1]) ** 2) ** 0.5
    anneau(a, 'ceinture', 'hips', V(g.c[0], haut - 0.004, g.c[2]), g.r[0] * h + 0.6 * e, g.r[2] * h + 0.6 * e, 0.95 * e, couleur=sombre)
    # Les jambes : jusque sous le genou, un revers clair.
    for nom, s in SIDES:
        m, j = p.membres[nom], p.part('cuisse' + nom)
        bas = m['kn'] + 0.3 * (m['an'] - m['kn'])
        a.forme(C('cuisse' + nom, 'thigh' + nom, m['hp'], m['kn'], j.ra + e, j.rb + 1.3 * e, paint=toile, couleur=c))
        a.forme(C('genou' + nom, 'shin' + nom, m['kn'], bas, j.rb + 1.3 * e, j.rb + 1.2 * e, paint=toile, couleur=c))
        a.forme(T('revers' + nom, 'shin' + nom, bas, j.rb + 0.9 * e, 0.9 * e, R=frame_y(m['an'] - m['kn'], Zf), couleur=nuance(c, 0.45)))
    # La bavette : des rangs de boudins posés sur le ventre et le buste.
    corps = peau(p, os_=('chest', 'hips'), genres=('corps',))
    rangs = np.linspace(haut - 0.01, bavette, 11)
    pose = lambda x, y: sortir(corps, V(x, y, 0), Zf, 0.007)
    for i, y in enumerate(rangs):
        L = demi * (1 - 0.12 * i / 10)
        pts = [pose(x, y) for x in np.linspace(-L, L, 8)]
        bord = i == len(rangs) - 1
        for k in range(7):
            a.forme(C(f'bavette{i}_{k}', 'chest' if y > p.WAIST[1] else 'hips', pts[k], pts[k + 1], 0.0088 if not bord else 0.0105, paint=None if bord else toile, couleur=sombre if bord else c, epouse=True))
    # Les bretelles.
    for nom, s in SIDES:
        x = s * 0.78 * demi
        pts = [pose(x, bavette - 0.008)] + bretelle(p, 1.25 * x, 0.92, 0.08, 0.009)
        fin = sortir(corps, V(0.8 * x, haut - 0.01, 0), -Zf, 0.007)
        pts += [sortir(corps, pts[-1] * (1 - k) * V(1, 1, 0) + fin * k * V(1, 1, 0), -Zf, 0.009) for k in (0.25, 0.5, 0.75)] + [fin]
        for i in range(len(pts) - 1):
            a.forme(C(f'bretelle{i}{nom}', 'chest', pts[i], pts[i + 1], 0.0165, plat=0.5, face=unit(pts[i] - V(0.6 * x, p.WAIST[1] + 0.03, 0)), couleur=fond, epouse=True))
        a.forme(E('bouton' + nom, 'chest', pts[0] + V(0, 0.004, 0.011), V(0.014, 0.014, 0.007), couleur=OR))
    a.tasser([n for n in tronc['tasse'] if n[5] in '12'], [pantalon])
    a.tasser(['cuisse' + n for n, _ in SIDES], [a.part(q + n) for n, _ in SIDES for q in ('cuisse', 'genou')] + [pantalon])
    return a

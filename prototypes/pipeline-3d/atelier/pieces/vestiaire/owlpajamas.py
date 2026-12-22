# Le pyjama étoilé : une veste boutonnée et son pantalon court, semés d'étoiles et de lunes, un col clair.
import numpy as np

from fabrique.base import SIDES, C, E, T, V, Zf, frame_y, trame_sur
from fabrique.ouvrage import Piece
from pieces.vestiaire._jeu import BLANC, OR, etoile, lune, nuance, tour_tronc, vers

COULEURS = ['ciel', 'rose', 'violet', 'marine']


def decrire(p, c):
    a = Piece('owlpajamas', p, 'corps', 'Pyjama étoilé', image=512, tris=5600, voxel=0.004, plusieurs=True)
    e = 0.011
    tronc, cou = p.info['ancres']['tronc'], p.info['ancres']['cou']
    formes = [p.part(n) for n in tronc['formes']]
    fond, sombre = nuance(c, 0), nuance(c, -0.2)
    semis = []                                                     # (centre, repère, taille, teinte, lune ?)
    for j, y in enumerate((0.24, 0.33, 0.42, 0.505)):
        for i in range(8):
            t = 2 * np.pi * (i + 0.5 + 0.5 * (j % 2)) / 8 + (0.12 if j % 2 else 0)
            if abs(np.sin(t / 2)) < 0.12:
                continue
            d = V(np.sin(t), 0, np.cos(t))
            semis.append((d * (float(tour_tronc(p, t, y)) + e) + V(0, y, 0), vers(d), 0.021 if (i + j) % 3 else 0.026, OR if (i + j) % 2 else BLANC, (i + 2 * j) % 3 == 0))

    def etoffe(P):
        col = trame_sur(np.tile(fond, (len(P), 1)), P, pas=0.0035, force=0.06)
        for m, F, t, teinte, est_lune in semis:
            col[(lune(P, m, F, 0.85 * t, 0.04) if est_lune else etoile(P, m, F, t, fond=0.04))] = teinte
        col[(np.abs(P[:, 0]) < 0.0022) & (P[:, 2] > 0)] = sombre
        return col
    dessus = [a.forme(E('veste' + q.nom, q.os, q.c + V(0, 0.4 * e, 0), q.r + V(e, 0.8 * e, e), paint=etoffe, couleur=c, epouse=True)) for q in formes]
    a.forme(T('col', 'chest', cou['centre'] - V(0, 0.2 * cou['epais'], 0), cou['rayon'] - 0.05 * cou['epais'], 0.55 * cou['epais'], couleur=nuance(c, 0.55)))
    for i, y in enumerate((0.45, 0.37, 0.29)):
        q = V(0.0, y, float(tour_tronc(p, 0.0, y)) + e + 0.003)
        a.forme(E(f'bouton{i}', 'chest', q, V(0.0125, 0.0125, 0.007), couleur=BLANC, epouse=True))
    for nom, s in SIDES:                                           # les jambes, coupées sous le genou comme la salopette
        m, j = p.membres[nom], p.part('cuisse' + nom)
        bas = m['kn'] + 0.3 * (m['an'] - m['kn'])
        a.forme(C('cuisse' + nom, 'thigh' + nom, m['hp'], m['kn'], j.ra + e, j.rb + 1.3 * e, paint=etoffe, couleur=c))
        a.forme(C('genou' + nom, 'shin' + nom, m['kn'], bas, j.rb + 1.3 * e, j.rb + 1.2 * e, paint=etoffe, couleur=c))
        a.forme(T('revers' + nom, 'shin' + nom, bas, j.rb + 0.9 * e, 0.9 * e, R=frame_y(m['an'] - m['kn'], Zf), couleur=nuance(c, 0.55)))
    a.tasser(tronc['tasse'], dessus)
    a.tasser(['cuisse' + n for n, _ in SIDES], [a.part(q + n) for n, _ in SIDES for q in ('cuisse', 'genou')] + dessus)
    return a

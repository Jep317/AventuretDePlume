# Rubis, le petit rouge-gorge du vestiaire (src/components/Robin.tsx), en 3D : dos brun, visage et poitrine
# orange-rouge, bas du ventre crème, petit bec fin et sombre, ailes de plumes, pattes fines, queue en éventail.
import math

import numpy as np

from fabrique.base import SIDES, C, E, Rx, Ry, V, Xl, Yu, Zf, ecailles, unit
from personnages.mascotte import PLUMES, expressions, finir, gabarit, tete, tronc, yeux
from personnages.regards import bec_vrai


def decrire(vrai=True, jeu=None):
    g = gabarit('rubis', 'Rubis', vrai, jeu, body='#9A6B4A', light='#B5845F', dark='#7A5136', deep='#64412B', breast='#F26B4A', breastDark='#D95535', cream='#FFF3E2', beak='#3A2A22', beakLight='#6B5143', leg='#5A3A2A',
                blanc='#FFFDF6', iris='#5A3A26', irisLight='#8A5F42', pupil='#120C08', cheek='#FFA58C', bouche='#8A3B2A')
    p, K, on = g.p, g.K, g.on

    def plumage(c, r):
        dos, gorge = ecailles(c, r, K['body'], K['dark'], K['light'], force=0.4), ecailles(c, r, K['breast'], K['breastDark'], force=0.35)

        def f(P):
            col = dos(P)
            y = P[:, 1] - g.HIPS[1]
            devant = (P[:, 2] > 0.02) & ((P[:, 0] / 0.185) ** 2 + ((y - 0.06) / 0.26) ** 2 < 1.0)
            col[devant] = gorge(P)[devant]
            col[devant & (y < -0.035 + 2.2 * P[:, 0] ** 2)] = K['cream']
            return col
        return f
    tronc(g, plumage(g.BELLYC, g.BELLYR), plumage(g.CHESTC, g.CHESTR))
    # La queue : trois plumes plates en éventail, vers l'arrière et le côté.
    T0 = g.HIPS + V(0, -0.05, -0.15)
    axe = unit(V(0.25, -0.35, -0.9))
    p.os('tail', T0, T0 + axe * 0.15, 'hips')
    for i, a in enumerate((-0.32, 0.0, 0.32)):
        d = Ry(a) @ axe
        p.forme(C(f'queue{i}', 'tail', T0, T0 + d * 0.2, 0.04, 0.03, plat=0.32, face=unit(np.cross(d, Xl)), couleur=K['deep' if i == 1 else 'dark'], proxy='corps', partie='hips'))
    # Les ailes : les lames rangées de Plume.
    for nom, s in SIDES:
        m = g.M[nom]
        d, Zp, sh, el, wr = m['d'], m['Zp'], m['sh'], m['el'], m['wr']

        def aile(P, sh=sh, d=d):
            t = np.clip(((P - sh) @ d) / g.long, 0, 1)[:, None]
            return K['body'] + (K['deep'] - K['body']) * t
        p.forme(C('bras' + nom, 'upperArm' + nom, sh, el, 0.05, 0.046, plat=0.55, face=Zp, paint=aile, proxy='membre'))
        p.forme(C('avantbras' + nom, 'foreArm' + nom, el, wr - 0.02 * d, 0.046, 0.04, plat=0.55, face=Zp, paint=aile, proxy='membre'))
        for j, (os_, o, y, l, w, tilt, key) in enumerate([('upperArm', sh, 0.0, 0.085, 0.03, 0.34, 'body'), ('upperArm', sh, 0.04, 0.085, 0.03, 0.3, 'body'), ('upperArm', sh, 0.08, 0.08, 0.028, 0.26, 'body'),
                                                          ('foreArm', el, -0.03, 0.115, 0.03, 0.46, 'dark'), ('foreArm', el, 0.005, 0.115, 0.03, 0.4, 'deep'),
                                                          ('foreArm', el, 0.04, 0.11, 0.03, 0.34, 'dark'), ('foreArm', el, 0.075, 0.1, 0.028, 0.28, 'deep')]):
            a = o + y * d - Zf * 0.018 - Zp * 0.004 * j
            p.forme(C(f'penne{j}{nom}', os_ + nom, a, a + l * (d * math.cos(tilt) - Zf * math.sin(tilt)), w, w * 0.45, plat=0.3, face=Zp, couleur=K[key]))
        p.main(nom, PLUMES, paume=dict(r=(0.046, 0.036, 0.013), y=0.03, couleur=K['deep']), doigts=dict(plat=0.5), centre=0.05, demi=0.013,
               plumes=dict(fond=K['deep'], bout=K['light'], dessus=K['dark']))
        hp, kn, an = m['hp'], m['kn'], m['an']
        p.forme(C('cuisse' + nom, 'thigh' + nom, hp, kn, 0.056, 0.032, couleur=K['cream'], proxy='membre'))
        p.forme(C('jambe' + nom, 'shin' + nom, kn, an, 0.023, 0.021, couleur=K['leg'], proxy='membre'))
        p.forme(E('pied' + nom, 'foot' + nom, an + V(0, -0.006, 0), V(0.024, 0.02, 0.026), couleur=K['leg'], proxy='corps'))
        for j, a in enumerate((-0.55, 0.0, 0.55)):
            base = an + V(0, -0.013, 0.004)
            p.forme(C(f'orteil{j}{nom}', 'foot' + nom, base, base + 0.085 * (Ry(a) @ Zf), 0.0155, 0.011, couleur=K['leg'], proxy='corps'))
    visage = tete(g, K['body'], K['breast'], K['breastDark'], K['cheek'], fond=ecailles(g.HEADC, g.HEADR, K['body'], K['dark'], K['light'], force=0.4))
    p.forme(E('menton', 'head', on(0, -0.2, 0.86), V(0.1, 0.075, 0.04), R=Rx(0.2), paint=visage), 'tete')
    # Trois petites plumes en épi sur le dessus.
    for i, a in enumerate((-0.35, 0.0, 0.35)):
        b = g.HEADC + V(0.03 * (i - 1), 0.2, -0.01)
        p.forme(C(f'epi{i}', 'head', b, b + unit(V(a, 1, -0.45)) * (0.075 if i == 1 else 0.055), 0.02, 0.005, plat=0.6, face=Zf, couleur=K['dark']), 'tete')
    yeux(g, sourcil=K['dark'], paupiere=K['body'], joue=K['breast'], tour=K['breastDark'])
    # Le bec : fin et pointu ; le bas est la mâchoire.
    BK = on(0, -0.04, 0.99)
    du, db = unit(V(0, -0.62, 0.78)), unit(V(0, -0.5, 0.87))
    p.forme(E('becHaut', 'head', BK + V(0, 0.004, 0.004), V(0.04, 0.024, 0.034), couleur=K['beak']), 'tete')
    p.forme(C('bec', 'head', BK + V(0, 0, 0.012), BK + V(0, 0, 0.012) + du * 0.058, 0.032, 0.005, plat=0.8, face=Zf, couleur=K['beak'], proxy='corps', partie='head'), 'tete')
    if vrai:
        JB = BK + V(0, -0.025, 0.011)
        bec_vrai(p, JB, BK + V(0, -0.014, -0.032), db, (0.031, 0.013, 0.036), Rx(0.3), parle=0.36, langue=0.78, monte=0.008, couleur=K['beakLight'],
                 joue=g.joue, coin=lambda s: BK + V(s * 0.038, 0, 0))
        p.parole['rythme'] = 1.3
        return finir(g)
    JB = BK + V(0, -0.022, 0.012)
    p.machoire(BK + V(0, -0.012, -0.02), JB + db * 0.04, 0.5,
               [C('machoire', 'jaw', JB, JB + db * 0.034, 0.026, 0.007, plat=0.7, face=Zf, couleur=K['beakLight'], proxy='corps', partie='head')], tris=600)
    expressions(g, g.joue)
    p.parole['rythme'] = 1.3
    return finir(g)

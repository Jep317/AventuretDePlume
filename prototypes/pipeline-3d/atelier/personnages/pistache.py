# Pistache, le petit dragon du vestiaire (src/components/Dragon.tsx), en 3D : couleurs et signes du dessin
# (deux cornes crème, crête orange, ailes vert foncé au bout orange, ventre jaune à trois traits, queue à
# pointe orange). Gabarit commun des mascottes : mascotte.py. Look PROPOSÉ, à valider par Jérémie.
import math

import numpy as np

from fabrique.base import SIDES, C, E, Rx, Ry, Rz, V, Xl, Yu, Zf, ecailles, ellipse, euler, unit
from personnages.mascotte import VISIBLE, bouche_vraie, expressions, expressions_vraies, finir, gabarit, os_queue, pattes, tronc, yeux

MAIN = dict(xs=[-0.037, 0, 0.037], y=0.055, len=[0.042, 0.036], r=0.016, open=[0.06, 0.05], closed=[0.85, 0.9], splay=0.16, thumb=dict(x=0.05, y=0.01, z=0.002, len=0.044))


def decrire(vrai=True, jeu=None):
    g = gabarit('pistache', 'Pistache', vrai, jeu, body='#7CC35A', light='#97D476', dark='#5A9E43', face='#C4E8A6', snout='#D8F0C2', nostril='#4E8A3A',
                belly='#FBE29A', bellyLight='#FFF0BE', stripe='#E7B85C', horn='#FFF1CC', hornDark='#E6CF95', spike='#F4956A', spikeDark='#DB7448',
                blanc='#FFFDF6', iris='#C77D1A', irisLight='#EDAE4A', pupil='#22160F', rim='#4E8A3A', cheek='#F7A4A0', bouche='#8A3B2A')
    p, K, on = g.p, g.K, g.on
    p.depliage = 50.0         # à 60, un bout de son bras se recouvre encore

    # Le tronc : vert, à peine écaillé ; le ventre jaune et ses trois traits -----------------
    def peau(c, r):
        fond = ecailles(c, r, K['body'], K['dark'], K['light'], force=0.2)

        def f(P):
            col = fond(P)
            # une seule plaque pour le buste et le ventre : ses bords se suivent d'une forme à l'autre
            dedans = (P[:, 2] > 0.03) & ((P[:, 0] / 0.165) ** 2 + ((P[:, 1] - g.HIPS[1] - 0.05) / 0.245) ** 2 < 1.0)
            haut = np.clip((P[:, 1] - g.HIPS[1] + 0.12) / 0.3, 0, 1)[:, None]
            t = K['belly'] + (K['bellyLight'] - K['belly']) * haut
            for y in (-0.075, -0.005, 0.065):                       # les traits du ventre, en sourire
                trait = np.abs(P[:, 1] - (g.HIPS[1] + y + 0.9 * P[:, 0] ** 2)) < 0.006
                t[trait & (np.abs(P[:, 0]) < 0.115)] = K['stripe']
            col[dedans] = t[dedans]
            return col
        return f
    tronc(g, peau(g.BELLYC, g.BELLYR), peau(g.CHESTC, g.CHESTR))

    # Les cornes et la pointe de la queue : un morceau à part (fondues, elles prenaient des taches vertes).
    p.morceau('cornes', tris=1800, planche=0, plusieurs=True)
    # La queue : épaisse, elle descend derrière puis remonte sur le côté, une pointe orange au bout.
    T0 = g.HIPS + V(0, -0.05, -0.15)
    pts = [T0, T0 + V(0.07, -0.075, -0.075), T0 + V(0.18, -0.075, -0.1), T0 + V(0.25, 0.0, -0.1)]
    os_q = os_queue(g, pts)
    bout = unit(pts[3] - pts[2])
    for i, (ra, rb) in enumerate([(0.08, 0.055), (0.055, 0.042), (0.042, 0.028)]):
        p.forme(C(f'queue{i}', os_q[i], pts[i], pts[i + 1], ra, rb, couleur=K['body'], proxy='corps', partie='hips'))
    p.forme(C('queuePointe', os_q[-1], pts[3] + bout * 0.035, pts[3] + bout * 0.105, 0.055, 0.008, plat=0.64, face=unit(np.cross(bout, Yu)), couleur=K['spike']), 'cornes')

    # Les ailes : un bras vert, une membrane festonnée derrière, une main à trois doigts ------
    for nom, s in SIDES:
        m = g.M[nom]
        d, Zp, sh, el, wr = m['d'], m['Zp'], m['sh'], m['el'], m['wr']

        def bras(P, sh=sh, d=d):
            t = np.clip(((P - sh) @ d) / g.long, 0, 1)[:, None]
            return K['body'] + (K['dark'] - K['body']) * t
        p.forme(C('bras' + nom, 'upperArm' + nom, sh, el, 0.05, 0.046, plat=0.62, face=Zp, paint=bras, proxy='membre'))
        p.forme(C('avantbras' + nom, 'foreArm' + nom, el, wr - 0.02 * d, 0.046, 0.04, plat=0.62, face=Zp, paint=bras, proxy='membre'))
        for j, (os_, o, y, l, w, tilt, key) in enumerate([('upperArm', sh, 0.03, 0.09, 0.044, 0.75, 'dark'), ('upperArm', sh, 0.1, 0.085, 0.042, 0.65, 'dark'),
                                                          ('foreArm', el, 0.0, 0.11, 0.044, 0.7, 'dark'), ('foreArm', el, 0.065, 0.1, 0.038, 0.6, 'spike')] if not g.jeu else []):
            a = o + y * d - Zf * 0.018 - Zp * 0.003 * j
            p.forme(C(f'membrane{j}{nom}', os_ + nom, a, a + l * (d * math.cos(tilt) - Zf * math.sin(tilt)), w, w * 0.4, plat=0.26, face=Zp, **(dict(paint=bras) if key == 'dark' else dict(couleur=K[key]))))
        p.main(nom, MAIN, paume=dict(r=(0.046, 0.038, 0.017), y=0.03, couleur=K['dark']), doigts=dict(couleur=K['dark'], bout=K['horn']), centre=0.05, demi=0.017)
    if g.jeu:
        # Au jeu des exercices, ses ailes sont dans son dos (elles battent, os aile<L|R>) et ses bras restent nus.
        p.morceau('ailes', tris=3600, planche=0, plusieurs=True)
        for nom, s in SIDES:
            a0, R = g.CHESTC + V(s * 0.12, 0.05, -0.15), Ry(-s * 0.3)
            haut = a0 + V(s * 0.22, 0.19, -0.06)
            p.os('aile' + nom, a0, a0 + V(s * 0.17, 0.13, -0.05), 'chest')
            p.forme(C('ailedoigt' + nom, 'aile' + nom, a0, haut, 0.02, 0.014, couleur=K['dark']), 'ailes')
            for i, (dx, dy, r) in enumerate(((0.225, 0.075, 0.052), (0.16, 0.0, 0.056), (0.075, -0.045, 0.052))):     # trois festons
                p.forme(E(f'ailecuir{i}{nom}', 'aile' + nom, a0 + V(s * dx, dy, -0.05), V(r, r * 1.15, 0.011), R=R, couleur=K['spike']), 'ailes')
            p.forme(E('aileplat' + nom, 'aile' + nom, a0 + V(s * 0.125, 0.07, -0.045), V(0.125, 0.085, 0.012), R=R @ Rz(s * 0.45), couleur=K['spike']), 'ailes')
            p.forme(E('ailebout' + nom, 'aile' + nom, haut + V(s * 0.004, 0.006, 0), V(0.018, 0.024, 0.016), couleur=K['horn']), 'ailes')
    pattes(g, cuisse=K['body'], pied=K['dark'], griffe=K['horn'])

    # La tête : le masque clair, le museau rond, les cornes et la crête ------------------------
    T_ = 'tete'

    def joues(P, col):
        for s in (1, -1):
            col[ellipse(P, g.joue(s), euler(0.25, s * 0.76, 0), 0.034, 0.022, 0.03)] = K['cheek']
        return col
    fond = ecailles(g.HEADC, g.HEADR, K['body'], K['dark'], K['light'], force=0.2)

    def paint_masque(P):
        col = np.tile(K['face'], (len(P), 1))
        for nom, s in SIDES:
            q = (P - g.oeil_c[nom]) @ g.oeil_r[nom]
            col[(np.hypot(q[:, 0], q[:, 1]) < VISIBLE + 0.006) & (np.abs(q[:, 2]) < 0.05)] = K['rim']
        return joues(P, col)
    p.forme(E('tete', 'head', g.HEADC, g.HEADR, paint=lambda P: joues(P, fond(P)), proxy='corps'), T_)
    for nom, s in SIDES:
        p.forme(E('masque' + nom, 'head', on(s * 0.4, 0.04, 0.87), V(0.145, 0.148, 0.04), R=euler(-0.06, s * 0.42, 0), paint=paint_masque), T_)
        # Les cornes : trois capsules de plus en plus fines qui se redressent, une bague plus sombre.
        a = on(s * 0.95, 0.88, 0.93)
        b, c, e = a + V(s * 0.035, 0.06, 0.0), a + V(s * 0.04, 0.115, 0.008), a + V(s * 0.022, 0.17, 0.02)
        for j, (u, v, ra, rb, k) in enumerate([(a, b, 0.036, 0.029, 'horn'), (b, c, 0.029, 0.019, 'horn'), (c, e, 0.019, 0.006, 'horn')]):
            p.forme(C(f'corne{j}{nom}', 'head', u, v, ra, rb, couleur=K[k], **(dict(proxy='corps', partie='head') if j < 2 else {})), 'cornes')
        p.forme(E('bague' + nom, 'head', b, V(0.032, 0.007, 0.032), R=euler(0, 0, -s * 0.35), couleur=K['hornDark'], sig=0.003), 'cornes')
    # La crête : trois pointes orange, la plus grande au milieu, puis deux petites vers la nuque.
    haut = g.HEADC + V(0, g.HEADR[1] * 0.95, 0)
    for nom, base, ax, l, w in [('M', haut + V(0, -0.005, 0.03), V(0, 1, 0.05), 0.085, 0.046), ('L', haut + V(0.07, -0.014, 0.03), V(0.3, 1, 0.05), 0.06, 0.036),
                                ('R', haut + V(-0.07, -0.014, 0.03), V(-0.3, 1, 0.05), 0.06, 0.036),
                                ('N1', g.HEADC + V(0, 0.155, -0.15), V(0, 0.75, -0.65), 0.07, 0.036), ('N2', g.HEADC + V(0, 0.06, -0.21), V(0, 0.35, -0.95), 0.055, 0.03)]:
        ax = unit(ax)
        p.forme(C('crete' + nom, 'head', base, base + ax * l, w, 0.006, plat=0.5, face=(Zf if nom in 'MLR' else Xl), couleur=K['spike']), 'cornes')
    yeux(g, sourcil=K['dark'], paupiere=K['body'], joue=K['face'], tour=K['rim'])

    # Le museau : un œuf clair, deux narines, un sourire peint ; la mâchoire s'ouvre dessous.
    MU = on(0, -0.24, 0.93)
    MR = V(0.092, 0.056, 0.07)

    def paint_museau(P):
        col = np.tile(K['snout'], (len(P), 1))
        q = P - MU
        devant = q[:, 2] > 0.0
        for s in (1, -1):
            col[devant & (np.hypot((q[:, 0] - s * 0.031) / 1.35, q[:, 1] - 0.024) < 0.0085)] = K['nostril']
        if not vrai:
            arc = np.abs(q[:, 1] - (-0.040 + 9.0 * q[:, 0] ** 2)) < 0.0036
            col[devant & arc & (np.abs(q[:, 0]) < 0.058)] = K['bouche']
        return col
    p.forme(E('museau', 'head', MU, MR, paint=paint_museau, proxy='corps'), T_)
    p.parole['rythme'] = 1.1
    if vrai:
        p.forme(E('menton', 'head', on(0, -0.42, 0.85), V(0.1, 0.06, 0.04), R=Rx(0.45), couleur=K['face']), T_)     # entre les deux disques
        expressions_vraies(g, bouche_vraie(g, MU, MR, K['snout']))
        return finir(g)
    J = MU + V(0, -0.039, 0.004)
    p.machoire(J + V(0, 0.004, -0.05), J + V(0, -0.008, 0.05), 0.42,
               [E('machoire', 'jaw', J, V(0.054, 0.02, 0.047), couleur=K['snout'], proxy='corps', partie='head')], tris=900)
    expressions(g, lambda s: MU + V(s * 0.052, -0.012, 0.052))
    return finir(g)

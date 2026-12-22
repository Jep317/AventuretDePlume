# La base commune « mascotte » : les compagnons du vestiaire (dragon, robot, tricératops, renarde, rouge-gorge,
# lapin, licorne), au même corps d'œuf que Plume (plume.py) : mêmes mesures, mêmes yeux, mêmes os, pour que les
# mêmes gestes et les mêmes scènes aillent à tous. Ce fichier n'est pas un personnage : pistache.py, boulon.py…
# l'appellent avec leur espèce et leurs couleurs (celles du dessin 2D, src/components/<Compagnon>.tsx).
#
#   espece   'dragon' | 'robot' | 'dino' | 'renard' | 'oiseau' | 'lapin' | 'licorne'
#   couleurs celles du corps d'origine
#   teintes  { 'bleu': dict(body=…), … } : les autres couleurs du compagnon ; chacune sort en une image peinte de
#            plus (p.tenues), pour la même peau : changer de couleur, c'est changer d'image.
#
# Os en plus, pour les gestes drôles (src de la maison et des exercices) : `aile<L|R>` (dragon), `oreille2<L|R>`
# (le bout des oreilles du lapin), `queue2`, `queue3` (dragon, renarde, dinosaure), `antenne` (robot).
import math

import numpy as np

from fabrique.base import SIDES, C, Cy, E, Rx, Ry, Rz, V, Xl, Yu, Zf, bruit, ecailles, ellipse, euler, poil_sur, unit
from fabrique.ouvrage import Personnage

MAIN = dict(xs=[-0.036, 0, 0.036], y=0.056, len=[0.03, 0.026], r=0.0165, open=[0.1, 0.08], closed=[0.85, 0.9], splay=0.18, thumb=dict(x=0.05, y=0.014, z=0.004, len=0.034))
AILE = dict(xs=[-0.037, 0, 0.037], y=0.055, len=[0.05, 0.042], r=0.0145, open=[0.06, 0.05], closed=[0.85, 0.9], splay=0.16, thumb=dict(x=0.05, y=0.01, z=0.002, len=0.048))


def mascotte(ident, nom, *, espece, couleurs, teintes=None, rythme=1.0):
    p = _decrire(ident, nom, espece, couleurs, rythme)
    for teinte, plus in (teintes or {}).items():
        autre = _decrire(ident, nom, espece, {**couleurs, **plus}, rythme)
        p.tenues[teinte] = {f.nom: f.color for f in autre.parts()} | {c['nom']: c['paint'] for c in autre.coques}
    return p


def _decrire(ident, nom, espece, couleurs, rythme):
    dragon, robot, dino, renard, oiseau, lapin, licorne = (espece == e for e in ('dragon', 'robot', 'dino', 'renard', 'oiseau', 'lapin', 'licorne'))
    poilu = renard or lapin or licorne
    p = Personnage(ident, nom)
    base = dict(body='#7CC35A', dark='#5A9E43', face='#C4E8A6', snout='#D8F0C2', nostril='#4E8A3A', belly='#FBE29A', stripe='#E7B85C', horn='#FFF1CC', hornDark='#E6CF95',
                spike='#F4956A', iris='#C77D1A', irisClair='#E8A544', blanc='#FFFEFA', pupil='#1E1410', cerne='#2B2B3A', cheek='#F7A4A0', bouche='#8A3B2A', nez='#3A2A22',
                pied=None, ongle='#FFF6E0', paw=None, inner='#F4A6B8', nail='#FFF1CC')
    base.update(couleurs)
    base['pied'] = base['pied'] or base['dark']
    base['paw'] = base['paw'] or base['dark']
    K = p.couleurs(**base)
    # Le squelette de Plume (plume.py), au millimètre : les mêmes chaises, balançoire et tasses vont à tous.
    M = p.bipede(cheville=0.03, hanche=(0.075, 0.085), cuisse=0.09, jambe=0.1, taille=0.13, cou=0.165, epaule=(0.205, 0.05), bras=0.16 if oiseau else 0.13, avantbras=0.15 if oiseau else 0.12,
                 main=0.09, pied=(0, -0.009, 0.08))
    HIPS, WAIST, NECK = p.HIPS, p.WAIST, p.NECK
    HEADC, HEADR = NECK + V(0, 0.09, 0), V(0.25, 0.215, 0.222)
    p.ancre('tete', 'head', centre=HEADC, rayons=HEADR, large=0.105, evite=['tete'])
    on = p.sur_tete
    BELLYC, BELLYR = HIPS + V(0, 0.035, 0), V(0.24, 0.205, 0.218)
    CHESTC, CHESTR = WAIST + V(0, 0.05, 0), V(0.205, 0.15, 0.192)

    # ── La matière de sa peau : poil, écailles, plumes ou tôle ──────────────────────────────
    def matiere(col, P, axe=None, force=0.16):
        if poilu:
            return poil_sur(col, P, None, pas=0.0034, long=4.5, force=force, axe=axe)
        if robot:                                                     # une tôle peinte : à peine un nuage
            return np.clip(col * (1 + 0.05 * (bruit(P, 0.05) - 0.5))[:, None], 0, 1)
        return np.clip(col * (1 + 0.10 * (bruit(P, 0.012) - 0.5) + 0.06 * (bruit(P, 0.05) - 0.5))[:, None], 0, 1)

    def fond(c, r):
        if oiseau:
            return ecailles(c, r, K['body'], K['dark'], K['body'] * 0.4 + 0.6, force=0.3)
        if dragon or dino:                                            # de petites écailles, à peine marquées
            f = ecailles(c, r, K['body'], K['dark'], pas=(0.2, 0.11), force=0.22 if dragon else 0.12)

            def g(P):
                col = f(P)
                if dino:                                              # trois taches plus foncées sur le dos
                    for x, y in ((0.09, 0.06), (-0.1, 0.1), (0.0, -0.05)):
                        col[(P[:, 2] < 0) & (np.hypot(P[:, 0] - c[0] - x, P[:, 1] - c[1] - y) < 0.034)] = K['dark']
                return matiere(col, P)
            return g
        return lambda P: matiere(np.tile(K['body'], (len(P), 1)), P)

    def ventre(c, r, dessous):
        """Le devant clair, d'un seul œuf sur le ventre et le buste (comme sur le dessin)."""
        bc, br = HIPS + V(0, 0.045, 0.13), V(0.158, 0.185, 0.12)
        if oiseau:
            bc, br = HIPS + V(0, 0.0, 0.13), V(0.13, 0.12, 0.12)      # le petit ventre crème, sous le plastron rouge

        def f(P):
            col = dessous(P)
            if oiseau:                                                # le plastron rouge
                n = (P - (WAIST + V(0, 0.03, 0.13))) / V(0.185, 0.2, 0.13)
                m = np.einsum('ij,ij->i', n, n) < 1
                col[m] = ecailles(c, r, K['breast'], K['breast'] * 0.8, pas=(0.3, 0.16), force=0.35)(P)[m]
            n = (P - bc) / br
            d = np.sqrt(np.einsum('ij,ij->i', n, n))
            m = d < 1
            if robot:                                                 # la trappe : une plaque claire, un cœur, trois boutons
                q = P - (WAIST + V(0, -0.045, 0))
                x, y = q[:, 0], q[:, 1]
                bord = np.hypot(np.maximum(np.abs(x) - 0.075, 0), np.maximum(np.abs(y) - 0.07, 0))
                dev = P[:, 2] > 0.05
                col[dev & (bord < 0.035)] = K['dark']
                col[dev & (bord < 0.029)] = K['visor']
                hx, hy = np.abs(x) / 0.034, (y - 0.032) / 0.034
                col[dev & (((hx - 0.5) ** 2 + (hy - 0.35) ** 2 < 0.32) | ((hy < 0.45) & (hy > -0.95) & (hx < (hy + 0.95) * 0.76)))] = K['coral']
                for bx, cle in ((-0.045, 'yellow'), (0.0, 'coral'), (0.045, 'green')):
                    col[dev & (np.hypot(x - bx, y + 0.052) < 0.0135)] = K[cle]
                for sx in (-1, 1):                                    # les rivets de la trappe
                    for sy in (-1, 1):
                        col[dev & (np.hypot(x - sx * 0.09, y - sy * 0.085) < 0.0055)] = K['dark']
                return col
            t = np.tile(K['belly'], (len(P), 1))
            if dragon:                                                # les plis du ventre, en travers
                u = ((P[:, 1] - HIPS[1] + 0.35 * P[:, 0] ** 2 / 0.16) / 0.052) % 1.0
                t[np.abs(u - 0.5) < 0.075] = K['stripe']
            col[m] = matiere(t, P, force=0.1)[m]
            lis = (d >= 1) & (d < 1.05) & (not dragon)
            col[lis] = (col[lis] + K['belly']) / 2                    # une lisière fondue
            return col
        return f
    p.forme(E('ventre', 'hips', BELLYC, BELLYR, paint=ventre(BELLYC, BELLYR, fond(BELLYC, BELLYR)), proxy='corps'))
    p.forme(E('buste', 'chest', CHESTC, CHESTR, paint=ventre(CHESTC, CHESTR, fond(CHESTC, CHESTR)), proxy='corps'))
    uni = lambda cle, axe=None, force=0.16: (lambda P: matiere(np.tile(K[cle], (len(P), 1)), P, axe, force))

    # ── La queue ────────────────────────────────────────────────────────────────────────────
    Q0 = HIPS + V(0, -0.03, -0.17)

    def chaine(points, rayons, paint, bouts=3):
        """Une queue en `bouts` os (tail, queue2, queue3), faite de boudins bout à bout."""
        noms = ['tail', 'queue2', 'queue3'][:bouts]
        for i, n in enumerate(noms):
            p.os(n, points[i], points[i + 1], 'hips' if i == 0 else noms[i - 1])
        for i in range(len(points) - 1):
            p.forme(C(f'queue{i}', noms[min(i, bouts - 1)], points[i], points[i + 1], rayons[i], rayons[i + 1], paint=paint(i), proxy='corps' if i == 0 else None, partie='hips'))
    if dragon:
        pts = [Q0, Q0 + V(0.05, -0.055, -0.12), Q0 + V(0.17, -0.06, -0.19), Q0 + V(0.27, 0.02, -0.17), Q0 + V(0.3, 0.1, -0.13)]
        chaine(pts, [0.085, 0.06, 0.045, 0.032, 0.022], lambda i: uni('body'))
        b = pts[-1]                                                   # la pointe en cœur
        p.forme(E('queuePointe', 'queue3', b + V(0.006, 0.035, 0.005), V(0.05, 0.052, 0.02), R=euler(0, -0.5, -0.2), couleur=K['spike']))
        p.forme(C('queuePointe2', 'queue3', b + V(0.008, 0.05, 0.005), b + V(0.02, 0.115, 0.008), 0.034, 0.005, plat=0.5, face=V(0.4, 0, 1), couleur=K['spike']))
    elif dino:
        pts = [Q0, Q0 + V(-0.04, -0.045, -0.12), Q0 + V(-0.13, -0.07, -0.2), Q0 + V(-0.22, -0.05, -0.21)]
        chaine(pts, [0.1, 0.072, 0.046, 0.026], lambda i: uni('body'))
    elif renard:
        def rousse(i):
            def f(P):
                bout = Q0 + V(0.27, 0.23, -0.12)
                d = np.linalg.norm(P - bout, axis=1) + 0.03 * (bruit(P, 0.02) - 0.5)
                col = np.tile(K['body'], (len(P), 1))
                col[d < 0.115] = K['belly']
                return poil_sur(col, P, None, pas=0.005, long=6, force=0.3, axe=V(0.6, 0.6, -0.3))
            return f
        pts = [Q0, Q0 + V(0.09, -0.02, -0.12), Q0 + V(0.22, 0.05, -0.17), Q0 + V(0.28, 0.17, -0.14), Q0 + V(0.27, 0.25, -0.11)]
        chaine(pts, [0.045, 0.075, 0.1, 0.082, 0.02], rousse)
    elif lapin:
        p.os('tail', Q0 + V(0, 0.01, 0), Q0 + V(0, 0.02, -0.1), 'hips')
        p.forme(E('queue', 'tail', Q0 + V(0, 0.01, -0.055), V(0.072, 0.07, 0.066), paint=lambda P: poil_sur(np.tile(K['belly'], (len(P), 1)), P, None, pas=0.006, long=2.5, force=0.22), proxy='corps', partie='hips'))
    elif oiseau:
        TAIL0 = HIPS + V(0, -0.06, -0.15)
        td = V(0, math.cos(-1.95), math.sin(-1.95))
        tn = unit(np.cross(Xl, td))
        p.os('tail', TAIL0, TAIL0 + td * 0.15, 'hips')
        for i, a in enumerate((-0.28, 0.0, 0.28)):
            d = unit(td + Xl * a)
            p.forme(C(f'queue{i}', 'tail', TAIL0, TAIL0 + d * 0.22, 0.05, 0.026, plat=0.35, face=tn, couleur=K['dark'], proxy='corps' if i == 1 else None, partie='hips'))
    elif licorne:
        p.os('tail', Q0, Q0 + V(0, 0.02, -0.15), 'hips')
        for i, cle in enumerate(('m0', 'm1', 'm2', 'm3', 'm4')):       # cinq mèches, chacune sa couleur
            x = (i - 2) * 0.036
            a, b, c, d = Q0 + V(x * 0.3, 0.02, 0.02), Q0 + V(x * 0.8, 0.05, -0.07), Q0 + V(x * 1.5, -0.02, -0.15), Q0 + V(x * 2.4, -0.1, -0.16)
            for j, (u, v, ra, rb) in enumerate(((a, b, 0.03, 0.036), (b, c, 0.036, 0.034), (c, d, 0.034, 0.01))):
                p.forme(C(f'queue{i}{j}', 'tail', u, v, ra, rb, paint=uni(cle, v - u, 0.3), proxy='corps' if i == 2 and j == 0 else None, partie='hips'))

    # ── Les bras et les jambes ──────────────────────────────────────────────────────────────
    for cote, s in SIDES:
        m = M[cote]
        d, Zp, sh, el, wr = m['d'], m['Zp'], m['sh'], m['el'], m['wr']
        long = p.mes['bras'] + p.mes['avantbras']
        if oiseau:                                                    # les ailes de Plume (plume.py), en brun
            def aile(P, sh=sh, d=d, long=long):
                t = np.clip(((P - sh) @ d) / long, 0, 1)[:, None]
                return K['body'] + (K['dark'] - K['body']) * t
            p.forme(C('bras' + cote, 'upperArm' + cote, sh, el, 0.05, 0.046, plat=0.55, face=Zp, paint=aile, proxy='membre'))
            p.forme(C('avantbras' + cote, 'foreArm' + cote, el, wr - 0.02 * d, 0.046, 0.04, plat=0.55, face=Zp, paint=aile, proxy='membre'))
            rangs = [('upperArm', sh, 0.0, 0.085, 0.03, 0.34, 'body'), ('upperArm', sh, 0.04, 0.085, 0.03, 0.3, 'body'), ('upperArm', sh, 0.08, 0.08, 0.028, 0.26, 'body'),
                     ('foreArm', el, -0.03, 0.115, 0.03, 0.46, 'dark'), ('foreArm', el, 0.005, 0.115, 0.03, 0.4, 'body'), ('foreArm', el, 0.04, 0.11, 0.03, 0.34, 'dark'), ('foreArm', el, 0.075, 0.1, 0.028, 0.28, 'body')]
            for j, (os_, o, y, l, w, tilt, cle) in enumerate(rangs):
                a = o + y * d - Zf * 0.018 - Zp * 0.004 * j
                p.forme(C(f'penne{j}{cote}', os_ + cote, a, a + l * (d * math.cos(tilt) - Zf * math.sin(tilt)), w, w * 0.45, plat=0.3, face=Zp, couleur=K[cle]))
            p.main(cote, AILE, paume=dict(r=(0.046, 0.036, 0.013), y=0.03, couleur=K['dark']), doigts=dict(couleur=K['dark'], plat=0.5, bout=K['body']), centre=0.05, demi=0.013)
        else:
            r0, r1, r2 = (0.036, 0.03, 0.03) if robot else (0.056, 0.05, 0.046)

            def bras(P, sh=sh, d=d, long=long):
                t = ((P - sh) @ d) / long
                col = np.tile(K['dark'] if robot else K['body'], (len(P), 1))
                if robot:                                             # un flexible annelé
                    col *= (1 - 0.22 * (np.abs((t * 15) % 1.0 - 0.5) < 0.16))[:, None]
                elif renard or licorne:
                    col[t > 0.72] = K['paw']                          # les gants bruns de la renarde, les sabots lilas
                return matiere(col, P, d)
            p.forme(C('bras' + cote, 'upperArm' + cote, sh, el, r0, r1, paint=bras, proxy='membre'))
            p.forme(C('avantbras' + cote, 'foreArm' + cote, el, wr - 0.02 * d, r1, r2, paint=bras, proxy='membre'))
            gant = K['paw'] if (renard or licorne) else (K['dark'] if (robot or dragon or dino) else K['body'])
            p.main(cote, MAIN, paume=dict(r=(0.05, 0.044, 0.028), y=0.036, couleur=gant), doigts=dict(couleur=gant, bout=K['nail'] if (dragon or dino) else gant), centre=0.05, demi=0.028)

        hp, kn, an = m['hp'], m['kn'], m['an']
        if oiseau:
            p.forme(C('cuisse' + cote, 'thigh' + cote, hp, kn, 0.05, 0.022, couleur=K['belly'], proxy='membre'))
            p.forme(C('jambe' + cote, 'shin' + cote, kn, an, 0.0145, 0.0145, couleur=K['leg'], proxy='membre'))
            p.forme(E('pied' + cote, 'foot' + cote, an + V(0, -0.006, 0), V(0.022, 0.02, 0.022), couleur=K['leg'], proxy='corps'))
            for j, a in enumerate((-0.55, 0.0, 0.55)):
                b0 = an + V(0, -0.014, 0.005)
                p.forme(C(f'orteil{j}{cote}', 'foot' + cote, b0, b0 + 0.085 * (Ry(a) @ Zf), 0.0135, 0.0105, couleur=K['leg'], proxy='corps'))
        else:
            jambe = 'dark' if robot else 'body'
            p.forme(C('cuisse' + cote, 'thigh' + cote, hp, kn, 0.062, 0.05, paint=uni(jambe), proxy='membre'))
            p.forme(C('jambe' + cote, 'shin' + cote, kn, an + V(0, 0.012, 0), 0.044 if not robot else 0.03, 0.042 if not robot else 0.03, paint=uni('pied'), proxy='membre'))
            pc = an + V(0, 0.004, 0.035)
            pr = V(0.066, 0.034, 0.088 if not lapin else 0.108)

            def pied(P, pc=pc):
                col = np.tile(K['belly'] if lapin else K['pied'], (len(P), 1))
                if lapin:                                             # le coussinet rose sur le bout du pied
                    col[ellipse(P, pc + V(0, 0.01, 0.1), Rx(-0.2), 0.026, 0.02, 0.05)] = K['inner']
                return matiere(col, P)
            p.forme(E('pied' + cote, 'foot' + cote, pc, pr, paint=pied, proxy='corps'))
            if dragon or dino:                                        # trois ongles ronds
                for j, a in enumerate((-0.42, 0.0, 0.42)):
                    p.forme(E(f'griffe{j}{cote}', 'foot' + cote, pc + V(math.sin(a) * 0.064, -0.006, math.cos(a) * 0.084), V(0.016, 0.016, 0.018), couleur=K['nail']))

    # ── La tête ─────────────────────────────────────────────────────────────────────────────
    T_ = 'tete'
    yaw, VISIBLE = 0.36, 0.068
    oeil_c = {n: on(s * yaw, 0.1, 0.985) for n, s in SIDES}
    oeil_r = {n: euler(-0.09, s * yaw, 0) for n, s in SIDES}
    crane = fond(HEADC, HEADR)

    def paint_tete(P):
        col = crane(P)
        q = (P - HEADC) / HEADR
        dev = q[:, 2] > 0.1
        x, y = np.abs(q[:, 0]), q[:, 1]
        if robot:                                                     # la visière claire, ses rivets
            v = np.hypot(np.maximum(x - 0.42, 0), np.maximum(np.abs(y + 0.02) - 0.22, 0))
            col[dev & (v < 0.36)] = K['dark']
            col[dev & (v < 0.325)] = K['visor']
            for sx in (-1, 1):
                col[dev & (np.hypot(q[:, 0] - sx * 0.66, y - 0.36) < 0.035)] = K['dark']
        elif dragon or renard or oiseau:                              # le visage clair, en deux lobes au-dessus des yeux
            c = K['breast'] if oiseau else K['face']
            m = dev & (np.hypot((x - 0.36) / 0.52, (y + 0.02) / (0.56 if not renard else 0.6)) < 1)
            m |= dev & (x < 0.36) & (y < (0.3 if not renard else 0.12)) & (y > -0.6)
            col[m] = matiere(np.tile(c, (len(P), 1)), P, V(0, 1, 0))[m]
        for n, s in SIDES:                                            # le tour sombre des yeux, puis les joues roses
            e = (P - oeil_c[n]) @ oeil_r[n]
            r = np.hypot(e[:, 0], e[:, 1])
            col[(r < VISIBLE + 0.0125) & (np.abs(e[:, 2]) < 0.05)] = K['cerne']
            j = ellipse(P, on(s * 0.8, -0.27, 0.985), euler(0.25, s * 0.82, 0), 0.036, 0.023, 0.04)
            col[j] = col[j] * 0.35 + K['cheek'] * 0.65
        return col
    p.forme(E('tete', 'head', HEADC, HEADR, paint=paint_tete, proxy='corps'), T_)
    for n, s in SIDES:
        bc = on(s * yaw, 0.52, 1.0)
        BR = euler(-0.5, s * yaw, 0)
        p.os('brow' + n, bc - BR @ V(0, 0, 0.03), bc + BR @ V(0, 0, 0.02), 'head')
        for j, a in enumerate((-0.45, -0.15, 0.15, 0.45)):
            p.forme(E(f'sourcil{j}{n}', 'brow' + n, bc + BR @ V(0.085 * math.sin(a), 0.085 * (math.cos(a) - 1), 0), V(0.017, 0.0095, 0.011), R=BR @ Rz(-a), couleur=K['sourcil'] if 'sourcil' in K else K['dark'], sig=0.004), T_)
        p.oeil(n, s, oeil_c[n], oeil_r[n], (HEADC, HEADR), rayon=0.081, visible=VISIBLE, aplati=0.5, iris=(0.008, 0.0),
               couleurs=dict(blanc=K['blanc'], iris=K['iris'], irisClair=K['irisClair'], pupille=K['pupil']),
               paupiere=dict(couleur=K['visor'] if robot else K['face'] if (dragon or renard) else K['breast'] if oiseau else K['body'], repos=0.055, ferme=0.078))

    # Le museau, le nez, la bouche -----------------------------------------------------------
    MU = on(0, -0.24, 0.93)
    if oiseau:
        BK = on(0, -0.06, 0.985)
        du = unit(V(0, -0.5, 0.87))
        p.forme(E('bec', 'head', BK + V(0, 0.004, 0.004), V(0.03, 0.02, 0.03), couleur=K['nez'], proxy='corps'), T_)
        p.forme(C('becPointe', 'head', BK + V(0, 0.002, 0.008), BK + V(0, 0.002, 0.008) + du * 0.046, 0.022, 0.005, couleur=K['nez']), T_)
        JB = BK + V(0, -0.017, 0.008)
        p.machoire(BK + V(0, -0.01, -0.02), JB + du * 0.03, 0.5, [C('machoire', 'jaw', JB, JB + du * 0.03, 0.018, 0.006, plat=0.7, face=Zf, couleur=K['nez'], proxy='corps', partie='head')], tris=600)
    else:
        L_, H_, P_ = dict(dragon=(0.09, 0.056, 0.062), dino=(0.092, 0.054, 0.062), licorne=(0.092, 0.06, 0.06), renard=(0.062, 0.046, 0.062), lapin=(0.066, 0.042, 0.04), robot=(0.055, 0.022, 0.016))[espece]
        ton = dict(dragon='snout', dino='snout', licorne='snout', renard='face', lapin='belly', robot='visor')[espece]
        BOUT = MU + V(0, 0, P_)

        def paint_museau(P):
            col = matiere(np.tile(K[ton], (len(P), 1)), P, V(0, 0.2, -1), 0.1)
            q = P - MU
            w = L_ * (0.66 if not lapin else 0.5)                      # le sourire : un trait qui remonte aux coins
            arc = -H_ * 0.34 + (H_ * 0.5) * (q[:, 0] / w) ** 2
            col[(q[:, 2] > 0) & (np.abs(q[:, 0]) < w) & (np.abs(q[:, 1] - arc) < 0.0034)] = K['bouche']
            if dragon or dino or licorne:                             # les deux narines
                for s in (1, -1):
                    col[(q[:, 2] > 0) & (((q[:, 0] - s * 0.031) / 0.0105) ** 2 + ((q[:, 1] - 0.022) / 0.0075) ** 2 < 1)] = K['nostril']
            if renard or lapin:                                       # la petite raie sous la truffe
                col[(q[:, 2] > 0) & (np.abs(q[:, 0]) < 0.0022) & (q[:, 1] < 0.012) & (q[:, 1] > -0.016)] = K['bouche']
            return col
        if lapin:                                                     # deux joues rondes
            for n, s in SIDES:
                p.forme(E('museau' + n, 'head', MU + V(s * 0.034, 0, 0), V(0.046, 0.038, 0.042), paint=paint_museau, proxy='corps' if s > 0 else None), T_)
        else:
            p.forme(E('museau', 'head', MU, V(L_, H_, P_), paint=paint_museau, proxy='corps'), T_)
        if renard:
            p.forme(E('truffe', 'head', BOUT + V(0, 0.02, -0.006), V(0.026, 0.019, 0.018), couleur=K['nez']), T_)
        if lapin:
            p.forme(E('truffe', 'head', BOUT + V(0, 0.022, -0.006), V(0.022, 0.015, 0.014), couleur=K['nez']), T_)
        # La mâchoire : le dessous du museau. Fermée, un trait de sourire ; ouverte, on voit la bouche.
        JL, JH, JP = L_ * 0.5, 0.013, P_ * 0.74
        JC = MU + V(0, -H_ * 0.78, 0.004)
        p.machoire(JC + V(0, 0.006, -P_ * 0.7), JC + V(0, 0, P_), 0.55,
                   [E('machoire', 'jaw', JC, V(JL, JH + H_ * 0.12, JP + 0.006), paint=lambda P: matiere(np.tile(K[ton] * 0.95, (len(P), 1)), P, None, 0.08), proxy='corps', partie='head')], tris=900)
    p.sourcils(haut=0.02, penche=0.42)

    # Ce qui fait l'espèce : cornes, crête, collerette, oreilles, crinière, antenne -------------
    def cote_tete(nom_, tris):
        p.morceau(nom_, tris=tris, planche=1, plusieurs=True)
        return nom_
    if dragon:
        X = cote_tete('cornes', 3200)
        for n, s in SIDES:
            b = on(s * 0.95, 0.86, 0.96)
            ax = unit(V(s * 0.42, 1, -0.1))
            bout = b + ax * 0.13 + V(-s * 0.012, 0.02, 0.0)

            def corne(P, b=b, ax=ax):
                t = (P - b) @ ax
                col = np.tile(K['horn'], (len(P), 1))
                col[np.abs((t / 0.034) % 1 - 0.5) < 0.12] = K['hornDark']
                return col
            p.forme(C(f'corne1{n}', 'head', b, b + ax * 0.075, 0.04, 0.03, paint=corne), X)
            p.forme(C(f'corne2{n}', 'head', b + ax * 0.075, bout, 0.03, 0.006, paint=corne), X)
            # l'aile de cuir dans le dos : un doigt de cuir, trois festons
            a0 = CHESTC + V(s * 0.12, 0.05, -0.15)
            p.os('aile' + n, a0, a0 + V(s * 0.17, 0.13, -0.05), 'chest')
        for i, (t, h) in enumerate(((1.2, 0.05), (1.75, 0.056), (2.3, 0.05), (2.85, 0.044))):   # la crête, du front à la nuque
            c = HEADC + V(0, math.sin(t) * HEADR[1], math.cos(t) * HEADR[2])
            dr = unit(V(0, math.sin(t), math.cos(t)))
            p.forme(C(f'crete{i}', 'head', c - dr * 0.01, c + dr * h, 0.03, 0.006, plat=0.55, face=Xl, couleur=K['spike']), X)
        p.morceau('ailes', tris=3600, planche=0, plusieurs=True)
        for n, s in SIDES:
            a0 = CHESTC + V(s * 0.12, 0.05, -0.15)
            haut = a0 + V(s * 0.22, 0.19, -0.06)
            face = unit(V(-s * 0.3, 0, 1))
            p.forme(C('ailedoigt' + n, 'aile' + n, a0, haut, 0.02, 0.014, couleur=K['dark']), 'ailes')
            for i, (dx, dy, r) in enumerate(((0.225, 0.075, 0.052), (0.16, 0.0, 0.056), (0.075, -0.045, 0.052))):      # trois festons
                p.forme(E(f'ailecuir{i}{n}', 'aile' + n, a0 + V(s * dx, dy, -0.05), V(r, r * 1.15, 0.011), R=Ry(-s * 0.3), couleur=K['spike']), 'ailes')
            p.forme(E('aileplat' + n, 'aile' + n, a0 + V(s * 0.125, 0.07, -0.045), V(0.125, 0.085, 0.012), R=Ry(-s * 0.3) @ Rz(s * 0.45), couleur=K['spike']), 'ailes')
            p.forme(E('ailebout' + n, 'aile' + n, haut + V(s * 0.004, 0.006, 0), V(0.018, 0.024, 0.016), couleur=K['horn']), 'ailes')
    if dino:
        X = cote_tete('collerette', 5200)
        FC = HEADC + V(0, 0.06, -0.09)
        FR = Rx(-0.12)

        def frise(P):
            q = (P - FC) @ FR
            col = np.tile(K['frill'], (len(P), 1))
            r = np.hypot(q[:, 0] / 0.335, q[:, 1] / 0.3)
            col[r > 0.93] = K['frillEdge']
            for i in range(9):
                a = math.radians(-15 + 26.25 * i)
                col[(np.hypot(q[:, 0] - 0.292 * math.cos(a), q[:, 1] - 0.262 * math.sin(a)) < 0.021)] = K['dot']
            return matiere(col, P)
        p.forme(E('collerette', 'head', FC, V(0.335, 0.3, 0.042), R=FR, paint=frise), X)
        for i in range(13):
            a = math.radians(-22 + 18.67 * i)
            p.forme(E(f'feston{i}', 'head', FC + FR @ V(0.335 * math.cos(a), 0.3 * math.sin(a), 0), V(0.05, 0.05, 0.03), couleur=K['frillEdge']), X)
        Y = cote_tete('cornes', 1800)
        for n, s in SIDES:
            b = on(s * 0.42, 0.78, 0.97)
            ax = unit(V(s * 0.2, 0.8, 0.55))
            p.forme(C(f'corne{n}', 'head', b, b + ax * 0.12, 0.031, 0.006, couleur=K['horn']), Y)
        p.forme(C('corneNez', 'head', MU + V(0, 0.045, 0.038), MU + V(0, 0.105, 0.062), 0.021, 0.005, couleur=K['horn']), Y)
    if renard or licorne:
        for n, s in SIDES:
            TR = euler(-0.05, 0, -s * (0.42 if renard else 0.5))
            ax, b = TR @ Yu, on(s * 0.85, 0.86, 0.9)
            h, w = (0.2, 0.07) if renard else (0.12, 0.045)
            p.os('ear' + n, b - ax * 0.02, b + ax * h, 'head')

            def oreille(P, b=b, ax=ax, h=h):
                col = np.tile(K['body'] if renard else K['dark'], (len(P), 1))
                if renard:
                    col[(P - b) @ ax > h * 0.72] = K['paw']
                return matiere(col, P, ax)
            p.forme(C('oreille' + n, 'ear' + n, b, b + ax * h, w, 0.012, plat=0.5, face=TR @ Zf, paint=oreille, proxy='corps', partie='head'), T_)
            p.forme(C('oreilleCoeur' + n, 'ear' + n, b + TR @ V(0, 0.02, 0.024), b + TR @ V(0, 0.02, 0.022) + ax * h * 0.5, w * 0.6, 0.008, plat=0.5, face=TR @ Zf, couleur=K['belly'] if renard else K['inner']), T_)
    if lapin:
        for n, s in SIDES:
            ax = unit(V(s * 0.2, 1, -0.06))
            b = on(s * 0.6, 1.1, 0.93)
            mi, haut = b + ax * 0.14, b + ax * 0.27
            p.os('ear' + n, b - ax * 0.02, mi, 'head')
            p.os('oreille2' + n, mi, haut + ax * 0.03, 'ear' + n)
            for j, (u, v, ra, rb, o) in enumerate(((b, mi, 0.046, 0.056, 'ear'), (mi, haut, 0.056, 0.036, 'oreille2'))):
                p.forme(C(f'oreille{j}{n}', o + n, u, v, ra, rb, plat=0.5, face=Zf, paint=uni('body', ax), proxy='corps' if j == 0 else None, partie='head'), T_)
                p.forme(C(f'coeur{j}{n}', o + n, u + V(0, 0.016, 0.017), v + V(0, 0, 0.018), ra * 0.55, rb * 0.55, plat=0.5, face=Zf, couleur=K['inner']), T_)
        p.morceau('dents', tris=300, planche=1, mode='fondu', plusieurs=True)
        for n, s in SIDES:
            p.forme(E('dent' + n, 'head', MU + V(s * 0.0085, -0.034, 0.034), V(0.0088, 0.014, 0.006), couleur=K['blanc']), 'dents')
    if licorne:
        X = cote_tete('corne', 900)
        b = on(0, 1.0, 0.98)
        ax = unit(V(0, 0.93, 0.36))

        def torsade(P):
            q = P - b
            t = q @ ax
            a = np.arctan2(q[:, 0], q @ np.cross(Xl, ax))
            col = np.tile(K['corne'], (len(P), 1))
            col[((t / 0.036 + a / (2 * math.pi)) % 1.0) < 0.2] = K['corneDeep']
            return col
        p.forme(C('corne', 'head', b - ax * 0.01, b + ax * 0.15, 0.033, 0.005, paint=torsade), X)
        Y = cote_tete('criniere', 7000)
        # la crinière : cinq mèches qui partent du front, passent sur le côté et tombent derrière l'épaule
        for i, cle in enumerate(('m0', 'm1', 'm2', 'm3', 'm4')):
            pts = []
            for k in range(7):
                u = k / 6
                az = (0.55 + 0.42 * i) * min(1.0, 0.25 + 1.1 * u)      # du front au côté gauche, jusqu'à la nuque
                h = 1.42 - 2.0 * u
                dr = V(math.sin(az) * math.cos(h), math.sin(h), math.cos(az) * math.cos(h))
                pts.append(HEADC + dr * HEADR * (1.03 + 0.05 * math.sin(u * 7 + i)) + V(0.035, -0.02, -0.01) * u ** 2)
            for k in range(6):
                w0, w1 = (0.034 + 0.02 * math.sin(math.pi * (x / 6) ** 0.7) if x < 6 else 0.01 for x in (k, k + 1))
                p.forme(C(f'meche{i}{k}', 'head', pts[k], pts[k + 1], w0, w1, paint=uni(cle, pts[k + 1] - pts[k], 0.3)), Y)
        for n, s in SIDES:                                            # les cils
            for j, a in enumerate((0.5, 0.85)):
                R_ = oeil_r[n]
                q0 = oeil_c[n] + R_ @ V(s * math.cos(a) * 0.076, math.sin(a) * 0.076, 0.004)
                q1 = oeil_c[n] + R_ @ V(s * math.cos(a) * 0.108, math.sin(a) * 0.108, 0.012)
                p.forme(C(f'cil{j}{n}', 'head', q0, q1, 0.0062, 0.004, couleur=K['cerne']), Y)
    if robot:
        X = cote_tete('antenne', 1400)
        b = HEADC + V(0, HEADR[1] * 0.98, 0)
        p.os('antenne', b, b + V(0, 0.15, 0), 'head')
        p.forme(E('antennePied', 'head', b, V(0.04, 0.02, 0.04), couleur=K['dark']), X)
        p.forme(C('antenneTige', 'antenne', b, b + V(0, 0.12, 0), 0.0085, couleur=K['dark']), X)
        p.forme(E('antenneBoule', 'antenne', b + V(0, 0.14, 0), V(0.033, 0.033, 0.033), couleur=K['coral']), X)
        for n, s in SIDES:                                            # les écouteurs
            c = on(s * 1.52, 0.02, 0.98)
            p.forme(Cy('ecouteur' + n, 'head', c - Xl * s * 0.015, c + Xl * s * 0.03, 0.062, 0.054, couleur=K['dark']), X)
            p.forme(Cy('ecouteurRond' + n, 'head', c + Xl * s * 0.02, c + Xl * s * 0.038, 0.03, 0.028, couleur=K['coral']), X)

    # ── Les expressions ─────────────────────────────────────────────────────────────────────
    joue = lambda s: on(s * 0.74, -0.3, 0.985)
    p.retouche('sourire', [(joue(s), 0.07, V(0, 0.014, 0.005)) for s in (1, -1)])
    p.retouche('moue', [(joue(s), 0.07, V(0, -0.01, -0.002)) for s in (1, -1)])
    p.expression('neutre', retouches=dict(sourire=0.4))
    p.expression('content', retouches=dict(sourire=1.0), sourcils=(0.5, 0.0), paupieres=0.06, machoire=0.0)
    p.expression('surpris', sourcils=(1.0, 0.0), paupieres=-0.4, machoire=0.8)
    p.expression('triste', retouches=dict(moue=1.0), sourcils=(0.3, 0.8), paupieres=0.3)
    p.expression('fache', retouches=dict(moue=0.5), sourcils=(-0.7, -0.9), paupieres=0.2)
    p.expression('endormi', sourcils=(-0.3, 0.2), paupieres=0.85)
    p.ancre('cou', 'chest', centre=WAIST + V(0, 0.1, 0.004), rayon=0.198)
    p.ancre('corps', 'chest', centre=CHESTC, rayons=CHESTR)
    p.amplitude('head', Xl, -0.3, 0.4)
    p.amplitude('head', Yu, -0.7, 0.7)
    p.amplitude('chest', Xl, -0.1, 0.3)
    for n, s in SIDES:
        p.amplitude('foreArm' + n, p.info['bras'][n]['charniere'], 0.0, 1.9)
        p.amplitude('upperArm' + n, Zf, -s * 0.5, s * 1.6)
    p.cou = dict(lacet=0.7, haut=0.3, bas=0.4)
    p.parole['rythme'] = rythme
    p.aisance.update(salut_haut=0.0, salut_pli=1.0, joie_haut=0.3, penche_bassin=0.6)
    p.gestes = ('applaudir', 'rire', 'timide', 'hourra')
    p.pieces = []
    return p

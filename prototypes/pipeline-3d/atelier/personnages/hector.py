# Hector, le héron de Mirabou : sa description pour la fabrique.
# Troisième oiseau, parti de margot.py (même construction). Jérémie a dit : grand et digne, de
# longues pattes et un long cou. Look proposé (à valider) : gris bleuté, la tête, le cou et le
# ventre blancs, une bande noire au-dessus de l'œil qui file en deux longues plumes de crête vers
# l'arrière (os ear), un long bec droit jaune orangé, les pattes jaune olive, un petit nœud
# papillon bleu nuit peint au cou (digne). Le corps est plus petit et plus haut que celui de Margot
# pour laisser la place aux longues pattes. Il parle posément : p.parole['rythme'].
import math

import numpy as np

from fabrique.base import SIDES, C, E, Rx, Ry, Rz, V, Xl, Yu, Zf, ecailles, ellipse, euler, unit
from fabrique.ouvrage import Personnage
from personnages.regards import LANGUE, bec_vrai, volets

# (doigts un peu plus étroits et écartés que dans le prototype : sinon leurs peaux se soudent, le contrôle de fabrication le dit)
MAIN = dict(xs=[-0.037, 0, 0.037], y=0.055, len=[0.05, 0.042], r=0.0145, open=[0.06, 0.05], closed=[0.85, 0.9], splay=0.16, thumb=dict(x=0.05, y=0.02, z=0.002, len=0.04))


def decrire(vrai=True):
    """vrai : le visage refait du 22/12 (bec sur une langue, yeux rieurs, regard fâché). vrai=False : l'ancien visage."""
    p = Personnage('hector', 'Hector')
    K = p.couleurs(body='#8E9BAE', light='#AEB9C8', dark='#6F7C90', deep='#566276', tuft='#2B2D35', tuftLight='#4A4D58', face='#FCFCF9', belly='#F6F7F8',
                   bellyLight='#FFFFFF', scallop='#D9DEE5', tip='#3A3F4C', beak='#EFA83A', beakLight='#FFD27A', beakDark='#C98420', bouche='#8A3B2A',
                   spot='#EFA83A', head='#F8F9FA', headDeep='#E1E5EA', feet='#C9B45A', feetDark='#9C8A3C', iris='#6A4A1E', irisLight='#A07836', pupil='#1B1410',
                   cheek='#F3B8B0', rim='#E9EDF1', noeud='#2E3F6B', noeudClair='#4A5F95', stripe='#2B2D35')
    M = p.bipede(cheville=0.035, hanche=(0.065, 0.07), cuisse=0.16, jambe=0.22, taille=0.12, cou=0.33, epaule=(0.17, 0.05), bras=0.165, avantbras=0.155,
                 main=0.09, pied=(0, -0.009, 0.09))
    HIPS, WAIST, NECK = p.HIPS, p.WAIST, p.NECK
    HEADC, HEADR = NECK + V(0, 0.08, 0), V(0.155, 0.145, 0.16)
    p.ancre('tete', 'head', centre=HEADC, rayons=HEADR, large=0.075, evite=['tete', 'epiL', 'epiR'])
    on = p.sur_tete

    # Le tronc : un œuf, le plumage en écailles, le ventre clair --------------------------
    BELLYC, BELLYR = HIPS + V(0, 0.05, -0.01), V(0.185, 0.175, 0.2)
    CHESTC, CHESTR = WAIST + V(0, 0.04, 0), V(0.16, 0.13, 0.165)

    def plastron(c, r, fond):
        """Le devant clair : là où un œuf posé devant le corps le recouvre."""
        tuiles = ecailles(c, r, K['belly'], K['scallop'], pas=(0.5, 0.3), force=0.85)

        def f(P):
            col = fond(P)
            n = (P - c) / r
            dedans = (np.einsum('ij,ij->i', n, n) < 1.0)
            t = tuiles(P)
            k = np.clip((P[:, 1] - c[1]) / r[1] * 0.5 + 0.5, 0, 1)[:, None]
            t = t + (K['bellyLight'] - K['belly']) * k * 0.6                    # plus clair vers le haut
            col[dedans] = np.clip(t[dedans], 0, 1)
            return col
        return f
    p.forme(E('ventre', 'hips', BELLYC, BELLYR, paint=plastron(HIPS + V(0, 0.03, 0.12), V(0.13, 0.15, 0.1), ecailles(BELLYC, BELLYR, K['body'], K['deep'], K['light'])), proxy='corps'))
    p.forme(E('buste', 'chest', CHESTC, CHESTR, paint=plastron(WAIST + V(0, 0.03, 0.12), V(0.11, 0.1, 0.07), ecailles(CHESTC, CHESTR, K['body'], K['deep'], K['light'])), proxy='corps'))
    # Le long cou : blanc devant avec une raie de petites taches sombres, gris derrière, et le nœud papillon.
    NB, NH = WAIST + V(0, 0.1, 0.02), NECK + V(0, 0.02, 0.01)
    NOEUD = NB + V(0, 0.1, 0.058)

    def paint_cou(P):
        col = np.tile(K['body'], (len(P), 1))
        q = P - NB
        col[q[:, 2] > -0.005] = K['head']
        col[(q[:, 2] > 0.04) & (np.abs(q[:, 0]) < 0.006) & ((q[:, 1] * 40) % 1 < 0.45) & (q[:, 1] > 0.13)] = K['deep']    # la raie de taches (comme des boutons de chemise)
        for sx in (1, -1):                                     # le nœud papillon : deux triangles et un centre
            k = (P[:, 2] > NOEUD[2] - 0.03) & (np.abs(P[:, 1] - NOEUD[1]) < 0.008 + 0.5 * np.abs(P[:, 0])) & (np.abs(P[:, 0]) < 0.042)
            col[k] = K['noeud']
        col[(P[:, 2] > NOEUD[2] - 0.03) & (np.abs(P[:, 1] - NOEUD[1]) < 0.009) & (np.abs(P[:, 0]) < 0.011)] = K['noeudClair']
        return col
    p.forme(C('cou', 'chest', NB, NH, 0.07, 0.047, paint=paint_cou, proxy='corps'))

    # Les plumes lissées sur les côtés (moins ébouriffées que Plume).
    for nom, s in SIDES:
        for i, (y, r, l) in enumerate([(0.1, 0.03, 0.07), (0.055, 0.034, 0.08), (0.005, 0.03, 0.07)]):
            c = HIPS + V(s * 0.15, y + 0.01, -0.02)
            ax = Rz(-s * 2.05) @ Yu
            p.forme(C(f'flanc{i}{nom}', 'hips', c, c + ax * l, r, 0.006, plat=0.6, face=Zf, couleur=K['dark']))
    # La queue : deux plumes plates, vers l'arrière et le bas.
    TAIL0 = HIPS + V(0, -0.03, -0.17)
    td = V(0, math.cos(-2.1), math.sin(-2.1))
    tn = unit(np.cross(Xl, td))
    p.os('tail', TAIL0, TAIL0 + td * 0.15, 'hips')
    p.forme(C('queue', 'tail', TAIL0, TAIL0 + td * 0.15, 0.075, 0.008, plat=0.4, face=tn, couleur=K['dark'], proxy='corps', partie='hips'))
    p.forme(C('queueDessus', 'tail', TAIL0 + tn * 0.012, TAIL0 + tn * 0.012 + td * 0.12, 0.055, 0.006, plat=0.4, face=tn, couleur=K['dark']))

    # Les ailes et les pattes ----------------------------------------------------------
    for nom, s in SIDES:
        m = M[nom]
        d, Zp, sh, el, wr = m['d'], m['Zp'], m['sh'], m['el'], m['wr']
        long = p.mes['bras'] + p.mes['avantbras']

        def aile(P, sh=sh, d=d, long=long):
            """Gris perle de l'épaule jusque près du bout, qui fonce un peu."""
            t = np.clip(((P - sh) @ d) / long, 0, 1)[:, None]
            return np.where(t < 0.6, K['body'] + (K['dark'] - K['body']) * t / 0.6, K['dark'] + (K['deep'] - K['dark']) * (t - 0.6) / 0.4)
        p.forme(C('bras' + nom, 'upperArm' + nom, sh, el, 0.05, 0.046, plat=0.55, face=Zp, paint=aile, proxy='membre'))
        p.forme(C('avantbras' + nom, 'foreArm' + nom, el, wr - 0.02 * d, 0.046, 0.04, plat=0.55, face=Zp, paint=aile, proxy='membre'))
        # Les plumes : des lames fines rangées comme des tuiles sur le bord arrière de l'aile.
        rangs = [('upperArm', sh, 0.0, 0.085, 0.03, 0.34, 'body'), ('upperArm', sh, 0.04, 0.085, 0.03, 0.3, 'body'), ('upperArm', sh, 0.08, 0.08, 0.028, 0.26, 'body'),
                 ('foreArm', el, -0.03, 0.115, 0.03, 0.46, 'dark'), ('foreArm', el, 0.005, 0.115, 0.03, 0.4, 'dark'), ('foreArm', el, 0.04, 0.11, 0.03, 0.34, 'deep'),
                 ('foreArm', el, 0.075, 0.1, 0.028, 0.28, 'tip')]          # la dernière rangée plus sombre
        for j, (os_, o, y, l, w, tilt, key) in enumerate(rangs):
            a = o + y * d - Zf * 0.018 - Zp * 0.004 * j
            b = a + l * (d * math.cos(tilt) - Zf * math.sin(tilt))
            p.forme(C(f'penne{j}{nom}', os_ + nom, a, b, w, w * 0.45, plat=0.3, face=Zp, couleur=K[key]))
        # Le bout de l'aile : une paume plate et de grandes plumes portées par les os des doigts.
        p.main(nom, MAIN, paume=dict(r=(0.046, 0.036, 0.013), y=0.03, couleur=K['deep']), doigts=dict(plat=0.5), centre=0.05, demi=0.013,
               plumes=dict(fond=K['deep'], bout=K['tip'], dessus=K['dark']))

        hp, dl, kn, an = m['hp'], m['dl'], m['kn'], m['an']
        p.forme(C('cuisse' + nom, 'thigh' + nom, hp, kn, 0.042, 0.02, couleur=K['feet'], proxy='membre'))
        p.forme(C('jambe' + nom, 'shin' + nom, kn, an, 0.019, 0.017, couleur=K['feet'], proxy='membre'))
        p.forme(E('pied' + nom, 'foot' + nom, an + V(0, -0.006, 0), V(0.026, 0.022, 0.028), couleur=K['feet'], proxy='corps'))
        for j, a in enumerate((-0.5, 0.0, 0.5)):
            base = an + V(0, -0.009, 0.005)
            dr = Ry(a) @ Zf
            p.forme(C(f'orteil{j}{nom}', 'foot' + nom, base, base + 0.095 * dr, 0.016, 0.013, couleur=K['feet'], proxy='corps'))
            p.forme(E(f'griffe{j}{nom}', 'foot' + nom, base + 0.105 * dr + V(0, 0.002, 0), V(0.01, 0.008, 0.014), R=Ry(a), couleur=K['feetDark']))

    # La tête : elle coiffe le corps, le visage en occupe tout le devant -------------------
    T_ = 'tete'
    yaw = 0.36
    oeil_c = {nom: on(s * yaw, 0.08, 0.985) for nom, s in SIDES}
    yeux = {}
    oeil_r = {nom: euler(-0.08, s * yaw, 0) for nom, s in SIDES}
    VISIBLE = 0.042

    def joues(P, col):
        for s in (1, -1):
            col[ellipse(P, on(s * 0.74, -0.27, 0.985), euler(0.25, s * 0.76, 0), 0.024, 0.016, 0.03)] = K['cheek']
        return col

    def paint_tete(P):
        col = joues(P, ecailles(HEADC, HEADR, K['head'], K['headDeep'], K['bellyLight'], force=0.5)(P))
        q = (P - HEADC) / HEADR
        bas = 0.2 + 0.2 * q[:, 2]
        col[(q[:, 1] > bas) & (q[:, 1] < bas + 0.28) & (q[:, 2] < 0.62) & (np.abs(q[:, 0]) > 0.4)] = K['stripe']     # la bande noire, de l'œil vers la nuque
        return col

    def paint_masque(P):
        col = np.tile(K['face'], (len(P), 1))
        for nom, s in SIDES:                                     # le tour sombre des yeux
            q = (P - oeil_c[nom]) @ oeil_r[nom]
            r = np.hypot(q[:, 0], q[:, 1])
            col[(r < VISIBLE + 0.008) & (np.abs(q[:, 2]) < 0.05)] = K['rim']     # le cercle orangé des goélands, plus fin
        return joues(P, col)
    p.forme(E('tete', 'head', HEADC, HEADR, paint=paint_tete, proxy='corps'), T_)
    for nom, s in SIDES:
        # Le masque : deux grands disques clairs qui se rejoignent au milieu, en léger relief.
        p.forme(E('masque' + nom, 'head', on(s * 0.4, 0.06, 0.87), V(0.095, 0.094, 0.028), R=euler(-0.06, s * 0.42, 0), paint=paint_masque), T_)
        # La crête : deux longues plumes noires qui partent de la nuque vers l'arrière, l'une sous
        # l'autre. Leur os est celui des oreilles (le même squelette pour tous).
        TR = euler(-1.95 - 0.25 * (s < 0), 0, -s * 0.12)
        ax, base = TR @ Yu, on(s * 0.5, 0.45 - 0.1 * (s < 0), -0.8)
        p.os('ear' + nom, base - ax * 0.02, base + ax * 0.16, 'head')
        p.forme(C('epi' + nom, 'ear' + nom, base, base + ax * 0.17, 0.02, 0.005, plat=0.5, face=TR @ Zf, couleur=K['tuft'], proxy='corps', partie='head'), T_)
        p.forme(C('epiCoeur' + nom, 'ear' + nom, base + TR @ V(0, 0.003, 0.006), base + TR @ V(0, 0.003, 0.006) + ax * 0.12, 0.009, 0.003, plat=0.5, face=TR @ Zf, couleur=K['tuftLight']), T_)
        # Les sourcils : deux arcs noirs, doux, posés au-dessus des yeux (dans la bande noire).
        bc = on(s * yaw, 0.5, 1.15)                              # au-dessus du masque, qui est en relief
        BR = euler(-0.5, s * yaw, 0)
        p.os('brow' + nom, bc - BR @ V(0, 0, 0.02), bc + BR @ V(0, 0, 0.014), 'head')
        for j, a in enumerate((-0.45, -0.15, 0.15, 0.45)):
            p.forme(E(f'sourcil{j}{nom}', 'brow' + nom, bc + BR @ V(0.058 * math.sin(a), 0.058 * (math.cos(a) - 1), 0), V(0.013, 0.008, 0.008), R=BR @ Rz(-a), couleur=K['tuft'], sig=0.003), T_)
        # Les yeux : grands, ronds, bien ouverts.
        o = p.oeil(nom, s, oeil_c[nom], oeil_r[nom], (HEADC, HEADR), rayon=0.052, visible=VISIBLE, aplati=0.5, iris=(0.006, 0.0),
               couleurs=dict(blanc=K['face'], iris=K['iris'], irisClair=K['irisLight'], pupille=K['pupil']), paupiere=dict(couleur=K['head'], repos=0.037, ferme=0.055, **(volets(VISIBLE, K['face'], K['light'], K['tuft']) if vrai else {})))
        # pour les lunettes : le sommet de l'œil paupière comprise, où il regarde, son haut, son rayon visible
        yeux.update({'sommet' + nom: o['Cc'] + o['RHO'] * 1.03 * oeil_r[nom][:, 2], 'regard' + nom: oeil_r[nom][:, 2], 'haut' + nom: oeil_r[nom][:, 1], 'rayon' + nom: VISIBLE})
    p.forme(E('menton', 'head', on(0, -0.2, 0.86), V(0.068, 0.05, 0.028), R=Rx(0.2), paint=paint_masque), T_)       # le bas du masque, sous le bec
    # Le bec : long, droit, en poignard, un peu vers le bas. Le bas du bec est la mâchoire : posé SOUS
    # le haut et dirigé vers l'avant pour qu'on le voie s'abaisser de face quand il parle.
    BK = on(0, -0.03, 0.975)
    davant, du, dbas = unit(V(0, -0.2, 1)), unit(V(0, -0.35, 1)), unit(V(0, -0.3, 0.95))

    def paint_bec(P):
        col = np.tile(K['beak'], (len(P), 1))
        col[ellipse(P, BK + V(-0.006, 0.022, 0.05), Rx(-0.2), 0.016, 0.006, 0.03)] = K['beakLight']     # le reflet
        return col

    def paint_machoire(P):
        col = np.tile(K['beakDark'], (len(P), 1))
        return col
    p.forme(E('bec', 'head', BK + V(0, 0.004, 0.004), V(0.032, 0.024, 0.034), paint=paint_bec, proxy='corps'), T_)
    BA = BK + V(0, 0.004, 0.02)
    p.forme(C('becLong', 'head', BA, BA + davant * 0.13, 0.026, 0.013, plat=0.6, face=Zf, paint=paint_bec), T_)
    BB = BA + davant * 0.13
    p.forme(C('becPointe', 'head', BB, BB + du * 0.05, 0.013, 0.004, plat=0.6, face=Zf, paint=paint_bec), T_)
    JB = BK + V(0, -0.014, 0.018)
    joue = lambda s: on(s * 0.74, -0.27, 0.985)
    if vrai:
        # Long et fin, serré sous le haut : la langue ne se voit que bec ouvert.
        dl = unit(V(0, -0.24, 1))
        bec_vrai(p, JB, BK + V(0, -0.012, -0.02), dl, (0.02, 0.011, 0.12), None, parle=0.3, joue=joue, coin=lambda s: BK + V(s * 0.028, 0, 0.004), k=0.66,
                 formes=[C('machoire', 'jaw', JB, JB + dl * 0.14, 0.021, 0.007, plat=0.7, face=Zf, paint=paint_machoire, proxy='corps', partie='head'),
                         C('langue', 'jaw', JB + V(0, 0.005, 0), JB + V(0, 0.005, 0) + dl * 0.1, 0.0155, 0.006, plat=0.7, face=Zf, couleur=LANGUE, partie='head')])
    else:
        p.machoire(BK + V(0, -0.012, -0.02), JB + dbas * 0.12, 0.35,
                   [C('machoire', 'jaw', JB, JB + dbas * 0.15, 0.02, 0.008, plat=0.7, face=Zf, paint=paint_machoire, proxy='corps', partie='head')], tris=700)
    p.sourcils(haut=0.02, penche=0.42)

    # Les retouches de forme et les expressions : elle n'a pas de lèvres, ce sont les joues qui sourient.
    if not vrai:
        p.retouche('sourire', [(joue(s), 0.04, V(0, 0.009, 0.003)) for s in (1, -1)])
        p.retouche('moue', [(joue(s), 0.04, V(0, -0.008, -0.002)) for s in (1, -1)])
        p.expression('neutre', retouches=dict(sourire=0.5))     # un reste de sourire : digne mais aimable
        p.expression('content', retouches=dict(sourire=1.0), sourcils=(0.5, 0.0), paupieres=0.08, machoire=0.15)
        p.expression('surpris', sourcils=(1.0, 0.0), paupieres=-0.4, machoire=0.7)
        p.expression('triste', retouches=dict(moue=1.0), sourcils=(0.3, 0.8), paupieres=0.3)
        p.expression('fache', retouches=dict(moue=0.5), sourcils=(-0.7, -0.9), paupieres=0.2)
        p.expression('endormi', sourcils=(-0.3, 0.2), paupieres=0.85)

    # Où poser des pièces, jusqu'où tournent les articulations --------------------------------
    p.ancre('cou', 'chest', centre=NB + V(0, 0.05, 0), rayon=0.065)
    p.ancre('corps', 'chest', centre=CHESTC, rayons=CHESTR)
    p.ancre('yeux', 'head', **yeux)
    p.ancre('dos', 'chest', centre=CHESTC - Zf * CHESTR[2], normale=-Zf, rayons=CHESTR)   # le milieu du dos, sur le buste, et les rayons du buste
    pieds = {}
    for nom, s in SIDES:
        m = M[nom]
        pied, jambe = p.part('pied' + nom), p.part('jambe' + nom)
        pieds.update({'centre' + nom: pied.c, 'rayons' + nom: pied.r, 'cheville' + nom: m['an'], 'genou' + nom: m['kn'], 'jambe' + nom: [jambe.ra, jambe.rb]})
    p.ancre('pieds', 'foot', **pieds)
    p.amplitude('head', Xl, -0.3, 0.4)
    p.amplitude('head', Yu, -0.7, 0.7)
    p.amplitude('chest', Xl, -0.1, 0.3)
    for nom, s in SIDES:
        p.amplitude('foreArm' + nom, p.info['bras'][nom]['charniere'], 0.0, 1.9)
        p.amplitude('upperArm' + nom, Zf, -s * 0.5, s * 1.6)
        p.amplitude('upperArm' + nom, Xl, -1.5, 0.6)
        p.amplitude('hand' + nom, p.info['bras'][nom]['charniere'], -0.7, 0.7)
    p.cou = dict(lacet=0.7, haut=0.3, bas=0.4)
    # Ses ailes, comme celles de Plume et Margot, se lèvent moins haut que les bras de Barnabé.
    p.aisance.update(salut_haut=0.0, salut_pli=1.0, joie_haut=0.3, penche_bassin=0.6)
    p.parole['rythme'] = 0.85            # digne : il parle posément
    p.pieces = []                        # pas de vestiaire pour lui
    return p

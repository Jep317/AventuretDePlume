# Plume, la factrice : sa description pour la fabrique.
# Les mesures viennent de prototypes/personnages-libres/src/characters.ts (PLUME_SHAPE, makePlume),
# sauf l'épaule, descendue de 3 cm : sinon la tête frotte sur le haut de l'aile dès qu'elle tourne.
# Elle est décrite nue : sa casquette, son écharpe et sa sacoche sont des pièces portées.
import math

import numpy as np

from fabrique.base import SIDES, C, E, Rx, Ry, Rz, V, Xl, Yu, Zf, ecailles, ellipse, euler, unit
from fabrique.ouvrage import Personnage

# (doigts un peu plus étroits et écartés que dans le prototype : sinon leurs peaux se soudent, le contrôle de fabrication le dit)
MAIN = dict(xs=[-0.037, 0, 0.037], y=0.055, len=[0.05, 0.042], r=0.0145, open=[0.06, 0.05], closed=[0.85, 0.9], splay=0.16, thumb=dict(x=0.05, y=0.01, z=0.002, len=0.048))


<<<<<<< HEAD
def decrire(ident='plume', teinte=None):
    """`teinte` : d'autres couleurs que les siennes (plume_jeu.py, la Plume des exercices et du vestiaire)."""
    p = Personnage(ident, 'Plume')
    K = p.couleurs(**{**dict(body='#2FB3C2', light='#63D0DA', dark='#1E8FA3', deep='#17788A', tuft='#2A6FB0', tuftLight='#4C93D6', face='#FDF1D6', belly='#FBE29A',
=======
def decrire(vrai=True, essai=False):
    """vrai : l'essai du 22/12, un bec qui s'ouvre et sourit pour de bon (fabrique/bouche.py) ; le modèle s'appelle alors plumevrai."""
    p = Personnage('plumevrai' if essai else 'plume', 'Plume')
    K = p.couleurs(body='#2FB3C2', light='#63D0DA', dark='#1E8FA3', deep='#17788A', tuft='#2A6FB0', tuftLight='#4C93D6', face='#FDF1D6', belly='#FBE29A',
>>>>>>> g3f
                   bellyLight='#FFF2C2', scallop='#E7B85C', tip='#8BCF4E', beak='#F59A2A', beakLight='#FFC366', beakDark='#D97B12', bouche='#8A3B2A',
                   feet='#F2A33A', feetDark='#D4862A', iris='#8A5426', irisLight='#B97A3E', pupil='#1B1410', cheek='#F7A4A0', rim='#17788A'), **(teinte or {})})
    M = p.bipede(cheville=0.03, hanche=(0.075, 0.085), cuisse=0.09, jambe=0.1, taille=0.13, cou=0.165, epaule=(0.205, 0.05), bras=0.16, avantbras=0.15,
                 main=0.09, pied=(0, -0.009, 0.08))
    HIPS, WAIST, NECK = p.HIPS, p.WAIST, p.NECK
    HEADC, HEADR = NECK + V(0, 0.09, 0), V(0.25, 0.215, 0.222)
    p.ancre('tete', 'head', centre=HEADC, rayons=HEADR, large=0.105, evite=['tete', 'aigretteL', 'aigretteR'], dresse=dict(earL=1.0, earR=-1.0))     # entre les aigrettes
    on = p.sur_tete

    # Le tronc : un œuf, le plumage en écailles, le ventre clair --------------------------
    BELLYC, BELLYR = HIPS + V(0, 0.035, 0), V(0.24, 0.205, 0.218)
    CHESTC, CHESTR = WAIST + V(0, 0.05, 0), V(0.205, 0.15, 0.192)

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
    p.forme(E('ventre', 'hips', BELLYC, BELLYR, paint=plastron(HIPS + V(0, 0.02, 0.128), V(0.168, 0.17, 0.1), ecailles(BELLYC, BELLYR, K['body'], K['deep'], K['light'])), proxy='corps'))
    p.forme(E('buste', 'chest', CHESTC, CHESTR, paint=plastron(WAIST + V(0, 0.03, 0.128), V(0.14, 0.1, 0.075), ecailles(CHESTC, CHESTR, K['body'], K['deep'], K['light'])), proxy='corps'))
    # Les plumes ébouriffées sur les côtés.
    for nom, s in SIDES:
        for i, (y, r, l) in enumerate([(0.1, 0.034, 0.075), (0.055, 0.038, 0.085), (0.005, 0.034, 0.075)]):
            c = HIPS + V(s * 0.2, y, -0.01)
            ax = Rz(-s * 2.05) @ Yu
            p.forme(C(f'flanc{i}{nom}', 'hips', c, c + ax * l, r, 0.006, plat=0.6, face=Zf, couleur=K['dark']))
    # La queue : deux plumes plates, vers l'arrière et le bas.
    TAIL0 = HIPS + V(0, -0.06, -0.15)
    td = V(0, math.cos(-2.1), math.sin(-2.1))
    tn = unit(np.cross(Xl, td))
    p.os('tail', TAIL0, TAIL0 + td * 0.15, 'hips')
    p.forme(C('queue', 'tail', TAIL0, TAIL0 + td * 0.17, 0.085, 0.008, plat=0.4, face=tn, couleur=K['deep'], proxy='corps', partie='hips'))
    p.forme(C('queueDessus', 'tail', TAIL0 + tn * 0.012, TAIL0 + tn * 0.012 + td * 0.12, 0.055, 0.006, plat=0.4, face=tn, couleur=K['dark']))

    # Les ailes et les pattes ----------------------------------------------------------
    for nom, s in SIDES:
        m = M[nom]
        d, Zp, sh, el, wr = m['d'], m['Zp'], m['sh'], m['el'], m['wr']
        long = p.mes['bras'] + p.mes['avantbras']

        def aile(P, sh=sh, d=d, long=long):
            """De la couleur du corps à l'épaule au bleu profond vers le bout."""
            t = np.clip(((P - sh) @ d) / long, 0, 1)[:, None]
            return np.where(t < 0.5, K['body'] + (K['dark'] - K['body']) * t * 2, K['dark'] + (K['deep'] - K['dark']) * (t - 0.5) * 2)
        p.forme(C('bras' + nom, 'upperArm' + nom, sh, el, 0.05, 0.046, plat=0.55, face=Zp, paint=aile, proxy='membre'))
        p.forme(C('avantbras' + nom, 'foreArm' + nom, el, wr - 0.02 * d, 0.046, 0.04, plat=0.55, face=Zp, paint=aile, proxy='membre'))
        # Les plumes : des lames fines rangées comme des tuiles sur le bord arrière de l'aile.
        rangs = [('upperArm', sh, 0.0, 0.085, 0.03, 0.34, 'body'), ('upperArm', sh, 0.04, 0.085, 0.03, 0.3, 'body'), ('upperArm', sh, 0.08, 0.08, 0.028, 0.26, 'body'),
                 ('foreArm', el, -0.03, 0.115, 0.03, 0.46, 'dark'), ('foreArm', el, 0.005, 0.115, 0.03, 0.4, 'deep'), ('foreArm', el, 0.04, 0.11, 0.03, 0.34, 'dark'),
                 ('foreArm', el, 0.075, 0.1, 0.028, 0.28, 'deep')]
        for j, (os_, o, y, l, w, tilt, key) in enumerate(rangs):
            a = o + y * d - Zf * 0.018 - Zp * 0.004 * j
            b = a + l * (d * math.cos(tilt) - Zf * math.sin(tilt))
            p.forme(C(f'penne{j}{nom}', os_ + nom, a, b, w, w * 0.45, plat=0.3, face=Zp, couleur=K[key]))
        # Le bout de l'aile : une paume plate et trois grandes plumes qui servent de doigts.
        p.main(nom, MAIN, paume=dict(r=(0.046, 0.036, 0.013), y=0.03, couleur=K['deep']), doigts=dict(couleur=K['deep'], plat=0.5, bout=K['tip']), centre=0.05, demi=0.013)

        hp, dl, kn, an = m['hp'], m['dl'], m['kn'], m['an']
        p.forme(C('cuisse' + nom, 'thigh' + nom, hp, kn, 0.056, 0.032, couleur=K['dark'], proxy='membre'))
        p.forme(C('jambe' + nom, 'shin' + nom, kn, an, 0.024, 0.023, couleur=K['feet'], proxy='membre'))
        p.forme(E('pied' + nom, 'foot' + nom, an + V(0, -0.004, 0), V(0.03, 0.024, 0.03), couleur=K['feet'], proxy='corps'))
        for j, a in enumerate((-0.5, 0.0, 0.5)):
            base = an + V(0, -0.009, 0.005)
            dr = Ry(a) @ Zf
            p.forme(C(f'orteil{j}{nom}', 'foot' + nom, base, base + 0.078 * dr, 0.02, 0.017, couleur=K['feet'], proxy='corps'))
            p.forme(E(f'griffe{j}{nom}', 'foot' + nom, base + 0.09 * dr + V(0, 0.004, 0), V(0.012, 0.01, 0.016), R=Ry(a), couleur=K['feetDark']))

    # La tête : elle coiffe le corps, le visage en occupe tout le devant -------------------
    T_ = 'tete'
    yaw = 0.36
    oeil_c = {nom: on(s * yaw, 0.08, 0.985) for nom, s in SIDES}
    yeux = {}
    oeil_r = {nom: euler(-0.08, s * yaw, 0) for nom, s in SIDES}
    VISIBLE = 0.066

    def joues(P, col):
        for s in (1, -1):
            col[ellipse(P, on(s * 0.74, -0.27, 0.985), euler(0.25, s * 0.76, 0), 0.034, 0.022, 0.03)] = K['cheek']
        return col

    def paint_tete(P):
        return joues(P, ecailles(HEADC, HEADR, K['body'], K['deep'], K['light'])(P))

    def paint_masque(P):
        col = np.tile(K['face'], (len(P), 1))
        for nom, s in SIDES:                                     # le tour sombre des yeux
            q = (P - oeil_c[nom]) @ oeil_r[nom]
            r = np.hypot(q[:, 0], q[:, 1])
            col[(r < VISIBLE + 0.012) & (np.abs(q[:, 2]) < 0.05)] = K['rim']
        return joues(P, col)
    p.forme(E('tete', 'head', HEADC, HEADR, paint=paint_tete, proxy='corps'), T_)
    for nom, s in SIDES:
        # Le masque : deux grands disques clairs qui se rejoignent au milieu, en léger relief.
        p.forme(E('masque' + nom, 'head', on(s * 0.4, 0.06, 0.87), V(0.142, 0.14, 0.04), R=euler(-0.06, s * 0.42, 0), paint=paint_masque), T_)
        # Les aigrettes : deux plumes bleues dressées, plus claires au cœur. Leur os est celui des oreilles.
        TR = euler(-0.12, 0, -s * 0.6)
        ax, base = TR @ Yu, on(s * 0.72, 0.95, 0.9)
        p.os('ear' + nom, base - ax * 0.02, base + ax * 0.15, 'head')
        p.forme(C('aigrette' + nom, 'ear' + nom, base, base + ax * 0.17, 0.058, 0.006, plat=0.5, face=TR @ Zf, couleur=K['tuft'], proxy='corps', partie='head'), T_)
        p.forme(C('aigretteCoeur' + nom, 'ear' + nom, base + TR @ V(0, 0.004, 0.02), base + TR @ V(0, 0.004, 0.02) + ax * 0.115, 0.034, 0.004, plat=0.5, face=TR @ Zf, couleur=K['tuftLight']), T_)
        # Les sourcils : deux arcs bleus, doux, posés au-dessus des yeux.
        bc = on(s * yaw, 0.5, 1.15)                              # au-dessus du masque, qui est en relief
        BR = euler(-0.5, s * yaw, 0)
        p.os('brow' + nom, bc - BR @ V(0, 0, 0.03), bc + BR @ V(0, 0, 0.02), 'head')
        for j, a in enumerate((-0.45, -0.15, 0.15, 0.45)):
            p.forme(E(f'sourcil{j}{nom}', 'brow' + nom, bc + BR @ V(0.085 * math.sin(a), 0.085 * (math.cos(a) - 1), 0), V(0.018, 0.0105, 0.011), R=BR @ Rz(-a), couleur=K['tuft'], sig=0.004), T_)
        # Les yeux : grands, ronds, bien ouverts.
        o = p.oeil(nom, s, oeil_c[nom], oeil_r[nom], (HEADC, HEADR), rayon=0.079, visible=VISIBLE, aplati=0.5, iris=(0.008, 0.0),
               couleurs=dict(blanc=K['face'], iris=K['iris'], irisClair=K['irisLight'], pupille=K['pupil']), paupiere=dict(couleur=K['body'], repos=0.05, ferme=0.075, **(dict(bas=0.08, creux=0.95, couleurBas=K['face'], bordBas=(K['rim'], 0.011), fronce=(-0.1, 0.75), bordFronce=(K['deep'], 0.007)) if vrai else {})))
        # pour les lunettes : le sommet de l'œil paupière comprise, où il regarde, son haut, son rayon visible
        yeux.update({'sommet' + nom: o['Cc'] + o['RHO'] * 1.03 * oeil_r[nom][:, 2], 'regard' + nom: oeil_r[nom][:, 2], 'haut' + nom: oeil_r[nom][:, 1], 'rayon' + nom: VISIBLE})
    p.forme(E('menton', 'head', on(0, -0.2, 0.86), V(0.1, 0.075, 0.04), R=Rx(0.2), paint=paint_masque), T_)       # le bas du masque, sous le bec
    # Le bec : petit, large et bombé, la pointe vers le bas. Le bas du bec est la mâchoire : il est
    # posé SOUS la pointe du haut et dirigé vers l'avant, pour que, de face, on le voie s'abaisser
    # et l'intérieur sombre apparaître quand elle parle (sinon il recule derrière la pointe).
    BK = on(0, -0.02, 0.975)
    du, dbas = unit(V(0, -0.72, 0.7)), unit(V(0, -0.5, 0.87))

    def paint_bec(P):
        col = np.tile(K['beak'], (len(P), 1))
        col[ellipse(P, BK + V(-0.006, 0.022, 0.034), Rx(-0.55), 0.02, 0.007, 0.02)] = K['beakLight']     # le reflet
        return col
    p.forme(E('bec', 'head', BK + V(0, 0.006, 0.006), V(0.0475, 0.03, 0.04), paint=paint_bec, proxy='corps'), T_)
    if vrai:
        # Essai 2 du 22/12, d'après les chouettes de dessin animé : le bec reste DUR et petit (un bec mou fait peur),
        # il s'ouvre sur une langue rose ; la joie passe par les yeux (paupière du bas qui monte), les joues et les aigrettes.
        p.forme(C('becPointe', 'head', BK + V(0, 0.004, 0.008), BK + V(0, 0.004, 0.008) + dbas * 0.034, 0.038, 0.008, plat=0.8, face=Zf, paint=paint_bec), T_)
        JB = BK + V(0, -0.027, 0.008)
        p.machoire(BK + V(0, -0.014, -0.032), JB + dbas * 0.03, 0.45,
                   [E('machoire', 'jaw', JB + V(0, 0, 0.004), V(0.039, 0.013, 0.038), R=Rx(0.25), couleur=K['beakDark'], proxy='corps', partie='head'),
                    E('langue', 'jaw', JB + V(0, 0.009, 0.006), V(0.027, 0.008, 0.028), R=Rx(0.25), couleur=np.array([0.95, 0.5, 0.52]), partie='head')], tris=900)
    else:
        p.forme(C('becPointe', 'head', BK + V(0, 0.002, 0.008), BK + V(0, 0.002, 0.008) + du * 0.042, 0.038, 0.006, plat=0.8, face=Zf, paint=paint_bec), T_)
        JB = BK + V(0, -0.022, 0.012)
        p.machoire(BK + V(0, -0.012, -0.02), JB + dbas * 0.03, 0.5,
                   [C('machoire', 'jaw', JB, JB + dbas * 0.03, 0.028, 0.008, plat=0.7, face=Zf, couleur=K['beakDark'], proxy='corps', partie='head')], tris=600)
    p.sourcils(haut=0.02, penche=0.42)

    # Les retouches de forme et les expressions : elle n'a pas de lèvres, ce sont les joues qui sourient.
    joue = lambda s: on(s * 0.74, -0.27, 0.985)
    if vrai:
        bord = lambda s: BK + V(s * 0.046, 0.0, 0.0)             # les coins du bec
        p.retouche('sourire', [(joue(s), 0.075, V(0, 0.018, 0.006)) for s in (1, -1)] + [(bord(s), 0.028, V(s * 0.003, 0.009, 0)) for s in (1, -1)])
        p.retouche('moue', [(joue(s), 0.06, V(0, -0.012, -0.002)) for s in (1, -1)] + [(bord(s), 0.028, V(0, -0.007, 0)) for s in (1, -1)])
        # Ses sourcils sont des arcs : ils penchent À L'ENVERS de ceux de Barnabé (penché > 0 = bout intérieur vers le bas, fâché).
        # Les expressions du jeu (plus bas) ont le signe de Barnabé : sa colère y a l'air inquiète, sa tristesse fâchée.
        p.expression('neutre', retouches=dict(sourire=0.3))
        p.expression('content', retouches=dict(sourire=1.0), sourcils=(0.7, -0.1), rieurs=0.62, machoire=0.3)
        p.expression('ravi', retouches=dict(sourire=1.0), sourcils=(1.0, -0.1), rieurs=0.8, machoire=0.85)
        p.expression('surpris', sourcils=(1.0, 0.0), paupieres=-0.4, machoire=0.6)
        p.expression('triste', retouches=dict(moue=1.0), sourcils=(0.3, -1.0), paupieres=0.3)
        p.expression('fache', retouches=dict(moue=1.0), sourcils=(-0.9, 1.3), fronce=1.0, rieurs=0.3)
        p.expression('peur', retouches=dict(moue=0.5), sourcils=(0.9, -0.8), paupieres=-0.4, machoire=0.5)
        p.expression('endormi', sourcils=(-0.3, -0.2), paupieres=0.85)
    if not vrai:
        p.retouche('sourire', [(joue(s), 0.06, V(0, 0.012, 0.004)) for s in (1, -1)])
    if not vrai:
        p.retouche('moue', [(joue(s), 0.06, V(0, -0.01, -0.002)) for s in (1, -1)])
        p.expression('neutre')
        p.expression('content', retouches=dict(sourire=1.0), sourcils=(0.5, 0.0), paupieres=0.08, machoire=0.15)
        p.expression('surpris', sourcils=(1.0, 0.0), paupieres=-0.4, machoire=0.7)
        p.expression('triste', retouches=dict(moue=1.0), sourcils=(0.3, 0.8), paupieres=0.3)
        p.expression('fache', retouches=dict(moue=0.5), sourcils=(-0.7, -0.9), paupieres=0.2)
        p.expression('endormi', sourcils=(-0.3, 0.2), paupieres=0.85)

    # Où poser des pièces, jusqu'où tournent les articulations --------------------------------
    p.ancre('cou', 'chest', centre=WAIST + V(0, 0.1, 0.004), rayon=0.198, epais=0.032)
    p.ancre('tronc', 'chest', formes=['ventre', 'buste'], bas=HIPS[1] - 0.075, tasse=[f'flanc{i}{n}' for n in 'LR' for i in range(3)])   # ce qu'un habit couvre, jusqu'où, et les plumes qu'il tasse
    p.ancre('corps', 'chest', centre=CHESTC, rayons=CHESTR)
    p.ancre('yeux', 'head', **yeux)
    p.ancre('dos', 'chest', centre=CHESTC - Zf * CHESTR[2], normale=-Zf, rayons=CHESTR)   # le milieu du dos, sur le buste, et les rayons du buste
    pieds = {}
    for nom, s in SIDES:
        m = M[nom]
        pied, jambe = p.part('pied' + nom), p.part('jambe' + nom)
        pieds.update({'centre' + nom: pied.c, 'rayons' + nom: pied.r, 'cheville' + nom: m['an'], 'genou' + nom: m['kn'], 'jambe' + nom: [jambe.ra, jambe.rb]})
    p.ancre('pieds', 'foot', **pieds, largeur=0.056, longueur=0.105, hauteur=0.07, tige=0.128, tasse=['pied', 'orteil0', 'orteil1', 'orteil2', 'griffe0', 'griffe1', 'griffe2'])
    p.amplitude('head', Xl, -0.3, 0.4)
    p.amplitude('head', Yu, -0.7, 0.7)
    p.amplitude('chest', Xl, -0.1, 0.3)
    for nom, s in SIDES:
        p.amplitude('foreArm' + nom, p.info['bras'][nom]['charniere'], 0.0, 1.9)
        p.amplitude('upperArm' + nom, Zf, -s * 0.5, s * 1.6)
        p.amplitude('upperArm' + nom, Xl, -1.5, 0.6)
        p.amplitude('hand' + nom, p.info['bras'][nom]['charniere'], -0.7, 0.7)
    p.cou = dict(lacet=0.7, haut=0.3, bas=0.4)
    # Ses ailes sortent de sous sa tête : elle les lève moins haut que Barnabé ; courte sur pattes, elle plie au buste.
    p.aisance.update(salut_haut=0.0, salut_pli=1.0, joie_haut=0.3, penche_bassin=0.6)
    p.pieces = ['bonnet_nuit']
    return p

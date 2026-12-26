# Perle, la loutre qui garde le bateau du port (pont, solution E) : partie d'ondine.py (même corps, même
# visage), pour être de la même famille mais différente au premier coup d'œil. « Prudente » (monde.ts) :
# elle surveille la marée et ne largue pas l'amarre avant l'heure. Pelage plus clair, gris-beige (perle),
# ciré jaune de port à boutons de corne et col montant, pantalon gris-bleu, bonnet de laine vert d'eau à
# revers. Visage attentif mais aimable : sourcils un peu relevés au milieu, reste de sourire.
# Geste à elle : prévenir, l'index levé qui fait non (« pas avant la marée haute ! »). Elle parle posément, un peu moins lentement qu'Ondine.
import math

import numpy as np

from fabrique.base import SIDES, C, E, tricot_sur, trame_sur, Ry, Rz, V, Xl, Yu, Zf, ellipse, euler
from fabrique.ouvrage import Personnage
from fabrique.visage import expressions_museau
from personnages.ondine import bouche_loutre, volets_loutre

MAIN = dict(xs=[-0.031, 0, 0.031], y=0.072, len=[0.032, 0.028], r=0.0125, open=[0.1, 0.08], closed=[1.0, 1.15], splay=0.2,
            thumb=dict(x=0.042, y=0.022, z=0.005, len=0.031))


def decrire(vrai=True, essai=False):
    """vrai : une vraie bouche (fabrique/bouche.py) au lieu du trait peint ; avec essai, le modèle s'appelle perlevrai."""
    p = Personnage('perlevrai' if essai else 'perle', 'Perle')
    K = p.couleurs(fur='#A08B78', furDark='#76634F', cream='#F4ECE2', nose='#2A1E1A', cire='#F2C230', cireDeep='#C9971C', corne='#6B4A2A',
                   gris='#5F6F80', grisDeep='#4A5868', bonnet='#5FA59A', bonnetDeep='#468177', pink='#E9A39A', ink='#2D2330',
                   eye='#FFFDF6', iris='#3E4A56', irisLight='#6A7A88', pupil='#120C08', bouche='#7A3333')
    M = p.bipede(cheville=0.04, hanche=(0.08, 0.04), cuisse=0.15, jambe=0.15, taille=0.14, cou=0.22, epaule=(0.155, 0.165), bras=0.17, avantbras=0.17,
                 main=0.08, ecart_bras=49.0, pied=(0, -0.01, 0.09))
    HIPS, WAIST, NECK = p.HIPS, p.WAIST, p.NECK
    HEADC, HEADR = NECK + V(0, 0.125, 0), V(0.17, 0.145, 0.158)

    # Le tronc : le ciré jaune en haut, le pantalon gris-bleu en bas -------------------------------
    BELLYC, BELLYR = HIPS + V(0, 0.08, 0.008), V(0.18, 0.19, 0.165)
    CHESTC, CHESTR = WAIST + V(0, 0.1, 0), V(0.152, 0.16, 0.142)

    TAILLE_Y = HIPS[1] + 0.04                                      # le bas du ciré : il descend sur les hanches
    COL_Y = NECK[1] - 0.045

    def cire(P):
        """Le ciré jaune : toile luisante, une patte de boutonnage au milieu, deux poches, le col montant."""
        col = np.tile(K['cire'], (len(P), 1))
        col = trame_sur(col, P, np.ones(len(P), bool), pas=0.002, force=0.04)
        devant = P[:, 2] > 0.02
        col[devant & (np.abs(P[:, 0]) < 0.012)] = K['cireDeep']                 # la patte de boutonnage
        for j_ in range(3):                                                    # les boutons de corne
            b = np.hypot(P[:, 0], P[:, 1] - (TAILLE_Y + 0.06 + 0.075 * j_))
            col[devant & (b < 0.011)] = K['corne']
        for s_ in (1, -1):                                                     # les poches à rabat
            q = P - (HIPS + V(s_ * 0.085, 0.07, 0))
            poche = devant & (np.abs(q[:, 0]) < 0.04) & (np.abs(q[:, 1]) < 0.03)
            col[poche] = np.asarray(K['cire']) * 0.95
            col[poche & (q[:, 1] > 0.018)] = K['cireDeep']
        col[P[:, 1] > COL_Y - 0.01] = K['cireDeep']                           # le col montant
        col[P[:, 1] < TAILLE_Y] = K['gris']                                    # le pantalon sous le ciré
        col[np.abs(P[:, 1] - TAILLE_Y) < 0.006] = K['cireDeep']
        return col

    p.forme(E('ventre', 'hips', BELLYC, BELLYR, paint=cire, proxy='corps'))
    p.forme(E('buste', 'chest', CHESTC, CHESTR, paint=cire, proxy='corps'))
    # La queue : épaisse à la base, effilée, elle descend derrière vers le sol sans le toucher.
    TAIL0 = HIPS + V(0, -0.02, -0.12)
    TD = np.array([0.0, -0.72, -0.69])                            # vers l'arrière et vers le bas
    TD = TD / np.linalg.norm(TD)
    p.os('tail', TAIL0, TAIL0 + TD * 0.27, 'hips')
    p.forme(C('queue', 'tail', TAIL0, TAIL0 + TD * 0.25, 0.078, 0.034, couleur=K['fur'], proxy='corps', partie='hips'))

    # Les bras (manches rayées jusqu'au poignet) et les jambes (pantalon, pattes brunes) ---------------
    for nom, s in SIDES:
        m = M[nom]
        d, sh, el, wr = m['d'], m['sh'], m['el'], m['wr']
        def manche(P, sh=sh, d=d):
            t = (P - sh) @ d
            col = np.tile(K['cire'], (len(P), 1))
            col[np.abs(t - 0.28) < 0.012] = K['cireDeep']        # le poignet resserré
            col[t > 0.3] = K['fur']                               # au-delà du poignet, c'est la patte
            return col
        p.forme(C('bras' + nom, 'upperArm' + nom, sh, el, 0.055, 0.048, paint=manche, proxy='membre'))
        p.forme(C('avantbras' + nom, 'foreArm' + nom, el, wr - 0.025 * d, 0.048, 0.042, paint=manche, proxy='membre'))
        p.main(nom, MAIN, paume=dict(r=(0.043, 0.042, 0.022), y=0.04, couleur=K['furDark']), doigts=dict(couleur=K['furDark']), centre=0.048, demi=0.022)

        hp, dl, kn, an = m['hp'], m['dl'], m['kn'], m['an']

        def jambe(P, hp=hp, dl=dl):
            col = np.tile(K['gris'], (len(P), 1))
            col[(P - hp) @ dl > 0.255] = K['furDark']
            return col
        p.forme(C('cuisse' + nom, 'thigh' + nom, hp, kn, 0.07, 0.062, paint=jambe, proxy='membre'))
        p.forme(C('jambe' + nom, 'shin' + nom, kn, an - 0.025 * (an - kn) / np.linalg.norm(an - kn), 0.062, 0.055, paint=jambe, proxy='membre'))
        p.forme(E('pied' + nom, 'foot' + nom, an + V(0, -0.006, 0.04), V(0.055, 0.036, 0.09), couleur=K['furDark'], proxy='corps'))
        p.forme(E('talon' + nom, 'foot' + nom, an + V(0, 0, -0.008), V(0.04, 0.036, 0.04), couleur=K['furDark']))

    # La tête : ronde et plate, brune, le museau clair et large ------------------------------------
    def paint_head(P):
        col = np.tile(K['fur'], (len(P), 1))
        q = P - NECK
        # le clair du museau et des joues, qui remonte un peu au-dessus des yeux
        col[(q[:, 2] > 0.06) & (q[:, 1] < 0.12)] = K['cream']
        for s in (1, -1):                                        # le rose des joues
            col[(q[:, 2] > 0.05) & ellipse(P, NECK + V(s * 0.115, 0.1, 0.1), Ry(s * 0.9), 0.026, 0.018, 0.03)] = K['pink']
        return col

    def paint_muzzle(P):
        col = np.tile(K['cream'], (len(P), 1))
        q = P - NECK
        devant = q[:, 2] > 0.18
        trait = np.zeros(len(P), bool)
        for s in (1, -1) if not vrai else ():                    # le sourire, deux petits arcs sous la truffe
            dx, dy = q[:, 0] - s * 0.021, (q[:, 1] - 0.072) / 1.0
            trait |= (dy < 0.006) & (np.abs(np.hypot(dx, dy) - 0.021) < 0.0032)
        trait |= (np.abs(q[:, 0]) < 0.003) & (q[:, 1] > (0.058 if vrai else 0.068)) & (q[:, 1] < 0.09)
        col[devant & trait] = K['ink']
        for s in (1, -1):                                        # les points d'où sortent les moustaches
            for (x, y) in ([(0.05, 0.1), (0.064, 0.091), (0.048, 0.086)] if vrai else [(0.045, 0.082), (0.06, 0.07), (0.05, 0.062)]):   # vrai : au-dessus de la bouche
                col[devant & (np.hypot(q[:, 0] - s * x, q[:, 1] - y) < 0.0045)] = K['furDark']
        return col
    T_ = 'tete'
    p.forme(E('tete', 'head', HEADC, HEADR, paint=paint_head, proxy='corps'), T_)
    p.forme(E('museau', 'head', NECK + V(0, 0.08, 0.13), V(0.105, 0.068, 0.095), paint=paint_muzzle, proxy='corps'), T_)
    for s in (1, -1):                                            # les deux coussinets des moustaches
        p.forme(E('babine' + ('L' if s > 0 else 'R'), 'head', NECK + V(s * 0.04, 0.072, 0.19), V(0.042, 0.035, 0.035), paint=paint_muzzle), T_)
    p.forme(E('truffe', 'head', NECK + V(0, 0.103, 0.222), V(0.034, 0.022, 0.02), couleur=K['nose']), T_)
    if vrai:
        B = bouche_loutre(p, K, NECK, paint_muzzle)
        p.morceau('sourcils', tris=700, planche=1, plusieurs=True)      # à part : fondus dans la tête, ils la tirent en franges quand ils bougent
        p.morceaux['sourcils']['voxel'] = 0.0025
    else:
        p.machoire(NECK + V(0, 0.04, 0.08), NECK + V(0, 0.03, 0.2), 0.34,
                   [E('machoire', 'jaw', NECK + V(0, 0.034, 0.14), V(0.056, 0.024, 0.065), paint=paint_muzzle, proxy='corps', partie='head')])
    yeux = {}
    for nom, s in SIDES:
        # De petits sourcils de poil sombre : leur os les lève et les penche.
        bc = NECK + V(s * 0.068, 0.232, 0.138 if vrai else 0.112)
        BR = Ry(s * 0.34) @ Rz((-s if vrai else s) * 0.3)             # le bout intérieur plus haut : un air gai, pas fâché
        p.os('brow' + nom, bc - BR @ V(0, 0, 0.022), bc + BR @ V(0, 0, 0.016), 'head')
        for j, (rx, ry, rz, x, y, z) in enumerate([(0.022, 0.011, 0.013, -s * 0.014, 0, 0.002), (0.02, 0.01, 0.012, s * 0.014, 0.001, -0.002)]):
            p.forme(E(f'sourcil{j}{nom}', 'brow' + nom, bc + BR @ V(x, y, z), V(rx, ry, rz * (2 if vrai else 1)), R=BR, couleur=K['furDark'], sig=0.003), 'sourcils' if vrai else T_)
        # Les oreilles : petites, rondes, basses sur les côtés.
        ec = NECK + V(s * 0.152, 0.205, -0.02)
        ER = euler(0, s * 0.35, -s * 0.95)
        p.os('ear' + nom, ec - ER @ V(0, 0.03, 0), ec + ER @ V(0, 0.04, 0), 'head')
        p.forme(E('oreille' + nom, 'ear' + nom, ec, V(0.036, 0.034, 0.018), R=ER, couleur=K['furDark'], proxy='corps', partie='head'), T_)
        p.forme(E('oreilleRose' + nom, 'ear' + nom, ec + ER @ V(0, 0.002, 0.011), V(0.02, 0.019, 0.011), R=ER, couleur=K['pink']), T_)
        # Les yeux : ronds et sombres, un peu rêveurs (paupière plus basse au repos).
        EYE_R = euler(-0.04, s * 0.32, 0)
        o = p.oeil(nom, s, NECK + V(s * 0.066, 0.165, 0.118), EYE_R, (HEADC, HEADR), rayon=0.048, visible=0.039, iris=(0.02, -0.002),
                   couleurs=dict(blanc=K['eye'], iris=K['iris'], irisClair=K['irisLight'], pupille=K['pupil']), paupiere=dict(couleur=K['fur'], repos=0.041, ferme=0.046,
                                                                                                                                    **(volets_loutre(K) if vrai else {})))
        yeux.update({'sommet' + nom: o['Cc'] + o['RHO'] * 1.03 * EYE_R[:, 2], 'regard' + nom: EYE_R[:, 2], 'haut' + nom: EYE_R[:, 1], 'rayon' + nom: 0.039})
    p.sourcils(haut=0.009 if vrai else 0.012, penche=0.5 if vrai else 0.35)

    # Les moustaches : de fins traits clairs, gardés tels quels (trop fins pour être fondus dans la peau).
    p.morceau('moustaches', tris=600, mode='assemble', planche=1, lisse=False, plusieurs=True)
    for nom, s in SIDES:
        for i, (x, y, dy) in enumerate([(0.05, 0.1, 0.02), (0.064, 0.091, 0.0), (0.048, 0.086, -0.02)] if vrai else [(0.045, 0.082, 0.02), (0.06, 0.07, 0.0), (0.05, 0.062, -0.02)]):
            a = NECK + V(s * x, y, 0.203 if vrai else 0.213)
            b = NECK + V(s * (x + 0.11), y + dy, 0.19)
            p.forme(C(f'moustache{i}{nom}', 'head', a, b, 0.0025, 0.0012, couleur=K['cream']), 'moustaches')

    # Le bonnet de laine à revers, bien enfoncé : un morceau à part.
    p.morceau('bonnet', tris=1100, planche=1)
    BC = HEADC + V(0, 0.1, -0.01)
    BRt = euler(-0.12, 0, 0.0)

    def laine(P):
        col = np.tile(K['bonnet'], (len(P), 1))
        col *= (1 + 0.1 * np.sin(np.arctan2((P - BC)[:, 0], (P - BC)[:, 2]) * 28))[:, None]   # les côtes
        return tricot_sur(col, P, np.ones(len(P), bool), pas=0.004, force=0.12)
    p.forme(E('calotte', 'head', BC, V(0.15, 0.09, 0.15), R=BRt, paint=laine), 'bonnet')
    p.forme(E('revers', 'head', BC + BRt @ V(0, -0.02, 0), V(0.158, 0.03, 0.158), R=BRt, couleur=K['bonnetDeep']), 'bonnet')

    # Les retouches de forme et les expressions ------------------------------------------------
    if vrai:
        expressions_museau(p, B, lambda s: NECK + V(s * 0.115, 0.1, 0.11), e=0.72, repos=0.4, rieurs=1.1, oh=1.2, leve=0.4, sourcils=-1)
    else:
        coin = lambda s: NECK + V(s * 0.038, 0.07, 0.205)
        p.retouche('sourire', [(coin(s), 0.032, V(s * 0.004, 0.013, 0)) for s in (1, -1)])
        p.retouche('moue', [(coin(s), 0.03, V(-s * 0.002, -0.009, 0)) for s in (1, -1)])
        p.expression('neutre', retouches=dict(sourire=0.5))       # un reste de sourire, attentive
        p.expression('content', retouches=dict(sourire=1.0), sourcils=(0.5, 0.0), paupieres=0.1)
        p.expression('surpris', sourcils=(1.0, 0.0), paupieres=-0.5, machoire=0.55)
        p.expression('triste', retouches=dict(moue=1.0), sourcils=(0.3, 0.8), paupieres=0.25)
        p.expression('fache', retouches=dict(moue=0.5), sourcils=(-0.7, -0.9), paupieres=0.15)
        p.expression('endormi', sourcils=(-0.3, 0.2), paupieres=0.85)

    # Où poser des pièces, jusqu'où tournent les articulations ----------------------------------
    p.ancre('tete', 'head', centre=HEADC, rayons=HEADR, evite=['tete', 'oreilleL', 'oreilleR'])
    p.ancre('cou', 'chest', centre=WAIST + V(0, 0.205, 0.004), rayon=0.08)
    p.ancre('corps', 'chest', centre=CHESTC, rayons=CHESTR)
    p.ancre('yeux', 'head', **yeux)
    p.ancre('dos', 'chest', centre=CHESTC - Zf * CHESTR[2], normale=-Zf, rayons=CHESTR)
    pieds = {}
    for nom, s in SIDES:
        m = M[nom]
        pied, jambe_ = p.part('pied' + nom), p.part('jambe' + nom)
        pieds.update({'centre' + nom: pied.c, 'rayons' + nom: pied.r, 'cheville' + nom: m['an'], 'genou' + nom: m['kn'], 'jambe' + nom: [jambe_.ra, jambe_.rb]})
    p.ancre('pieds', 'foot', **pieds)
    p.amplitude('head', Xl, -0.3, 0.5)
    p.amplitude('head', Yu, -0.7, 0.7)
    p.amplitude('chest', Xl, -0.1, 0.3)
    for nom, s in SIDES:
        p.amplitude('foreArm' + nom, p.info['bras'][nom]['charniere'], 0.0, 1.9)
        p.amplitude('upperArm' + nom, Zf, -s * 0.5, s * 1.6)
        p.amplitude('upperArm' + nom, Xl, -1.5, 0.6)
        p.amplitude('hand' + nom, p.info['bras'][nom]['charniere'], -0.7, 0.7)
    p.cou = dict(lacet=0.7, haut=0.3, bas=0.5)
    p.aisance.update(penche_bassin=0.7)  # penchée, le bassin recule moins : sinon sa main touche sa cuisse
    p.parole['rythme'] = 0.9             # « prudente » : elle parle posément
    p.gestes = ['prevenir']               # gestes de caractère (mouvements.py, caractere())
    p.pieces = []                        # pas de vestiaire pour elle : sa tenue est peinte, son bonnet fait partie d'elle
    return p

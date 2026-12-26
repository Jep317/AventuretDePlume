# Rosalie, l'ourse boulangère de Mirabou : sa description pour la fabrique.
# Partie de barnabe.py (mammifère debout, même carrure, un peu plus ronde). Jérémie n'a pas dicté
# son look (à valider) : une ourse brune chaleureuse, museau crème, oreilles rondes en haut de la tête,
# robe rose à manches courtes, grand tablier blanc à poche, une trace de farine sur la joue et le
# tablier, un fichu rouge à pois blancs noué sur la tête (morceau à part). Elle parle chaleureusement,
# sans se presser.
import math

import numpy as np

from fabrique.base import SIDES, C, E, Rx, Ry, Rz, V, Xl, Yu, Zf, ellipse, euler, rayures, uni
from fabrique.ouvrage import Personnage
from fabrique.visage import expressions_museau

MAIN = dict(xs=[-0.035, 0, 0.035], y=0.09, len=[0.04, 0.034], r=0.017, open=[0.1, 0.08], closed=[1.0, 1.15], splay=0.2, thumb=dict(x=0.052, y=0.03, z=0.006, len=0.036))


def decrire(vrai=True, essai=False):
    """vrai : une vraie bouche (fabrique/bouche.py) au lieu du trait peint ; avec essai, le modèle s'appelle rosalievrai."""
    p = Personnage('rosalievrai' if essai else 'rosalie', 'Rosalie')
    K = p.couleurs(fur='#9C6A3E', dark='#7A4F2C', white='#F3DDB8', nose='#2E2019', robe='#E58FA0', robeDeep='#C9707F', tablier='#FCFAF4', tablierDeep='#E6E0D2',
                   farine='#FFFFFF', fichu='#D2453C', pois='#FFF6EE', cream='#FFF3D6', pink='#F09A90',
                   ink='#3A2420', eye='#FFFDF6', iris='#5A3820', irisLight='#8A5A34', pupil='#1B1410', bouche='#8A3B3B')
    M = p.bipede(cheville=0.05, hanche=(0.105, 0.05), cuisse=0.2, jambe=0.2, taille=0.16, cou=0.28, epaule=(0.2, 0.2), bras=0.22, avantbras=0.22)
    HIPS, WAIST, NECK = p.HIPS, p.WAIST, p.NECK
    HEADC, HEADR = NECK + V(0, 0.16, 0), V(0.225, 0.2, 0.2)

    # Le tronc : la robe rose, le grand tablier blanc devant, sa poche, la farine ---------------
    BELLYC = HIPS + V(0, 0.09, 0.012)
    TAILLE_Y = WAIST[1] + 0.02                                      # le cordon du tablier
    BAVETTE_Y = WAIST[1] + 0.19                                     # le haut de la bavette

    def robe(P):
        col = np.tile(K['robe'], (len(P), 1))
        q = P - BELLYC
        devant = P[:, 2] > 0.04
        # le tablier : large en bas (jupe), étroit en haut (bavette), jusqu'à la bavette
        jupe = devant & (P[:, 1] < TAILLE_Y) & (np.abs(q[:, 0]) < 0.2)
        bavette = devant & (P[:, 1] >= TAILLE_Y) & (P[:, 1] < BAVETTE_Y) & (np.abs(q[:, 0]) < 0.105)
        col[jupe | bavette] = K['tablier']
        col[(jupe | bavette) & (np.abs(q[:, 0]) > np.where(jupe, 0.192, 0.098))] = K['tablierDeep']     # l'ourlet
        col[np.abs(P[:, 1] - TAILLE_Y) < 0.011] = K['tablierDeep']                                     # le cordon, tout autour
        # les bretelles de la bavette vers le cou
        for s in (1, -1):
            col[devant & (P[:, 1] >= BAVETTE_Y - 0.01) & (np.abs(q[:, 0] - s * 0.085) < 0.016)] = K['tablier']
        # la poche, et la farine (deux taches sur le tablier)
        col[devant & ellipse(P, BELLYC + V(-0.07, -0.05, 0.23), Ry(-0.3), 0.06, 0.045, 0.06)] = K['tablierDeep']
        col[devant & ellipse(P, BELLYC + V(-0.07, -0.05, 0.235), Ry(-0.3), 0.052, 0.038, 0.06)] = K['tablier']
        col[devant & ellipse(P, BELLYC + V(0.08, 0.02, 0.23), Ry(0.35), 0.03, 0.022, 0.06)] = K['farine']
        col[devant & ellipse(P, BELLYC + V(0.045, 0.2, 0.2), Ry(0.2), 0.022, 0.016, 0.06)] = K['farine']
        return col
    p.forme(E('ventre', 'hips', BELLYC, V(0.24, 0.235, 0.22), paint=robe, proxy='corps'))
    p.forme(E('buste', 'chest', WAIST + V(0, 0.12, 0), V(0.2, 0.19, 0.18), paint=robe, proxy='corps'))
    # La queue : une petite boule ronde d'ourse.
    TAIL0 = HIPS + V(0, -0.03, -0.19)
    TR = Rx(-0.3)
    p.os('tail', TAIL0, TAIL0 + TR @ V(0, 0, -0.1), 'hips')
    p.forme(E('queue', 'tail', TAIL0 + TR @ V(0, 0, -0.035), V(0.055, 0.05, 0.055), R=TR, couleur=K['dark'], proxy='corps', partie='hips'))

    # Les bras (manches courtes) et les jambes (la robe jusqu'aux genoux) ---------------------------
    for nom, s in SIDES:
        m = M[nom]
        d, sh, el, wr = m['d'], m['sh'], m['el'], m['wr']

        def manche(P, sh=sh, d=d):
            col = np.tile(K['fur'], (len(P), 1))
            u = (P - sh) @ d
            col[u < 0.12] = K['robe']
            col[np.abs(u - 0.115) < 0.01] = K['robeDeep']           # le revers de la manche
            return col
        p.forme(C('bras' + nom, 'upperArm' + nom, sh, el, 0.074, 0.066, paint=manche, proxy='membre'))
        p.forme(C('avantbras' + nom, 'foreArm' + nom, el, wr - 0.03 * d, 0.066, 0.057, couleur=K['fur'], proxy='membre'))

        def paume(wr, HF):
            def f(P):
                col = np.tile(K['dark'], (len(P), 1))
                q = (P - wr) @ HF
                cote = q[:, 2] > 0.008
                for (cx, cy, rx, ry) in [(0, 0.046, 0.024, 0.02), (-0.028, 0.08, 0.009, 0.009), (0.028, 0.08, 0.009, 0.009)]:
                    col[cote & (((q[:, 0] - cx) / rx) ** 2 + ((q[:, 1] - cy) / ry) ** 2 < 1)] = K['pink']     # les coussinets
                return col
            return f
        p.main(nom, MAIN, paume=dict(r=(0.054, 0.052, 0.027), y=0.05, paint=paume), doigts=dict(couleur=K['dark']))

        hp, dl, kn, an = m['hp'], m['dl'], m['kn'], m['an']

        def jambe(P, hp=hp, dl=dl):
            col = np.tile(K['fur'], (len(P), 1))
            u = (P - hp) @ dl
            col[u < 0.16] = K['robe']                                 # le bas de la robe, au-dessus du genou
            col[np.abs(u - 0.155) < 0.01] = K['robeDeep']
            col[(u < 0.15) & (P[:, 2] > 0.06)] = K['tablier']        # le tablier descend devant
            return col
        p.forme(C('cuisse' + nom, 'thigh' + nom, hp, kn, 0.09, 0.081, paint=jambe, proxy='membre'))
        p.forme(C('jambe' + nom, 'shin' + nom, kn, an - 0.03 * (an - kn) / np.linalg.norm(an - kn), 0.081, 0.073, couleur=K['fur'], proxy='membre'))
        p.forme(E('pied' + nom, 'foot' + nom, an + V(0, -0.004, 0.04), V(0.068, 0.046, 0.1), couleur=K['dark'], proxy='corps'))
        p.forme(E('talon' + nom, 'foot' + nom, an + V(0, 0, -0.01), V(0.05, 0.045, 0.05), couleur=K['dark']))

    # La tête -----------------------------------------------------------------------
    def paint_head(P):
        col = np.tile(K['fur'], (len(P), 1))
        q = P - NECK
        col[(q[:, 2] > 0.1) & ((q[:, 0] / 0.135) ** 2 + ((q[:, 1] - 0.08) / 0.095) ** 2 < 1)] = K['white']     # le clair autour du museau
        for s in (1, -1):                                        # les joues roses, bien rondes
            col[(P[:, 2] > HEADC[2]) & ellipse(P, NECK + V(s * 0.15, 0.115, 0.145), Ry(s * 0.85), 0.03, 0.022, 0.03)] = K['pink']
        col[(P[:, 2] > HEADC[2]) & ellipse(P, NECK + V(-0.17, 0.16, 0.12), Ry(-0.95), 0.018, 0.012, 0.03)] = K['farine']   # un peu de farine
        return col

    def paint_muzzle(P):
        col = np.tile(K['white'], (len(P), 1))
        q = P - NECK
        devant = q[:, 2] > 0.21
        trait = np.zeros(len(P), bool)
        for s in (1, -1) if not vrai else ():                    # le sourire : deux petits arcs sous la truffe
            dx, dy = q[:, 0] - s * 0.026, (q[:, 1] - 0.095) / 1.0     # un peu plus larges, les coins relevés : bourru, pas fâché
            trait |= (dy < 0.006) & (np.abs(np.hypot(dx, dy) - 0.026) < 0.0036)
        trait |= (np.abs(q[:, 0]) < 0.0034) & (q[:, 1] > (0.081 if vrai else 0.092)) & (q[:, 1] < 0.118)
        col[devant & trait] = K['ink']
        return col
    T_ = 'tete'
    p.forme(E('tete', 'head', HEADC, HEADR, paint=paint_head, proxy='corps'), T_)
    p.forme(E('museau', 'head', NECK + V(0, 0.105, 0.165), V(0.105, 0.082, 0.13), paint=paint_muzzle, proxy='corps'), T_)
    p.forme(E('truffe', 'head', NECK + V(0, 0.135, 0.286), V(0.042, 0.032, 0.03), couleur=K['nose']), T_)
    if vrai:
        p.forme(E('machoire', 'head', NECK + V(0, 0.055, 0.172), V(0.072, 0.036, 0.09), paint=paint_muzzle), T_)   # presque dans le museau : pas de marche sous le menton
        B = p.bouche(['tete', 'museau', 'machoire'], NECK + V(0, 0.05, 0.1), NECK + V(0, 0.08, 0.289), largeur=0.078, ouverture=0.42, parle=0.3, courbe=0.16, profondeur=0.075, retrait=0.004, arrondi=0.003, pointu=0.9, pas=0.002,
                     tris=14000, dents=dict(hauteur=0.006, bas=0.004, recul=0.012, epais=0.004), langue=dict(large=0.45, recul=0.03, hauteur=0.012), couleurs=dict(bouche=K['bouche'] * 0.75, levre=np.array([0.3, 0.17, 0.13])))
        p.morceau('sourcils', tris=700, planche=1, plusieurs=True)      # à part : fondus dans la tête, ils la tirent en franges quand ils bougent
        p.morceaux['sourcils']['voxel'] = 0.0025
    else:
        p.machoire(NECK + V(0, 0.05, 0.1), NECK + V(0, 0.035, 0.26), 0.36,
                   [E('machoire', 'jaw', NECK + V(0, 0.04, 0.175), V(0.074, 0.03, 0.09), paint=paint_muzzle, proxy='corps', partie='head')])
    yeux = {}
    for nom, s in SIDES:
        # Des sourcils fins et sombres, le bout intérieur relevé : un air doux.
        bc = NECK + V(s * 0.094, 0.292, 0.121 if vrai else 0.13)
        BR = Ry(s * 0.34) @ Rz((-s if vrai else s) * 0.2)
        p.os('brow' + nom, bc - BR @ V(0, 0, 0.03), bc + BR @ V(0, 0, 0.02), 'head')
        for j, (rx, ry, rz, x, y, z) in enumerate([(0.026, 0.012, 0.014, -s * 0.022, -0.002, 0.003), (0.026, 0.012, 0.014, s * 0.014, 0.002, -0.002), (0.018, 0.01, 0.012, s * 0.04, -0.002, -0.008)]):
            p.forme(E(f'sourcil{j}{nom}', 'brow' + nom, bc + BR @ V(x, y, z), V(rx, ry, rz * (2 if vrai else 1)), R=BR, couleur=K['dark'], sig=0.004), 'sourcils' if vrai else T_)
        # Les oreilles : rondes, en haut de la tête (des oreilles d'ourse).
        ec = NECK + V(s * 0.165, 0.33, -0.03)
        ER = euler(0, s * 0.25, -s * 0.55)
        p.os('ear' + nom, ec - ER @ V(0, 0.05, 0), ec + ER @ V(0, 0.06, 0), 'head')
        p.forme(E('oreille' + nom, 'ear' + nom, ec, V(0.062, 0.062, 0.032), R=ER, couleur=K['fur'], proxy='corps', partie='head'), T_)
        p.forme(E('oreilleRose' + nom, 'ear' + nom, ec + ER @ V(0, 0.002, 0.02), V(0.036, 0.036, 0.02), R=ER, couleur=K['pink']), T_)
        # Les yeux : doux, la paupière haute au repos.
        EYE_R = euler(-0.12, s * 0.34, 0)
        o = p.oeil(nom, s, NECK + V(s * 0.094, 0.192, 0.152), EYE_R, (HEADC, HEADR), rayon=0.066, visible=0.055, iris=(0.016, -0.004),
               couleurs=dict(blanc=K['eye'], iris=K['iris'], irisClair=K['irisLight'], pupille=K['pupil']), paupiere=dict(couleur=K['fur'], repos=0.05, ferme=0.072,
                                                                                                                               **(dict(bas=0.066, creux=0.5, couleurBas=K['fur'], bordBas=(K['dark'], 0.0045), fronce=(-0.1, 0.75), enrobe=1.9, recule=0.3, monte=0.8) if vrai else {})))
        # pour les lunettes : le sommet de l'œil paupière comprise, où il regarde, son haut, son rayon visible
        yeux.update({'sommet' + nom: o['Cc'] + o['RHO'] * 1.03 * EYE_R[:, 2], 'regard' + nom: EYE_R[:, 2], 'haut' + nom: EYE_R[:, 1], 'rayon' + nom: 0.055})
    p.sourcils(haut=0.018, penche=0.4)

    # Le fichu rouge à pois, noué derrière la tête, entre les oreilles : un morceau à part.
    p.morceau('fichu', tris=1200, planche=1)
    FC, FR = HEADC + V(0, 0.07, -0.05), Rx(-0.45)

    def pois(P):
        col = np.tile(K['fichu'], (len(P), 1))
        g = np.round(P / 0.045) * 0.045
        col[np.linalg.norm(P - g, axis=1) < 0.011] = K['pois']
        return col
    p.forme(E('fichu', 'head', FC, V(0.2, 0.15, 0.19), R=FR, paint=pois), 'fichu')
    NC = HEADC + V(0, 0.02, -0.235)                              # le nœud, sur la nuque
    for s in (1, -1):
        p.forme(E('noeud' + ('L' if s > 0 else 'R'), 'head', NC + V(s * 0.045, 0, -0.01), V(0.045, 0.028, 0.02), R=Rz(s * 0.35), paint=pois), 'fichu')

    # Les retouches de forme et les expressions ------------------------------------------
    if vrai:
        expressions_museau(p, B, lambda s: NECK + V(s * 0.15, 0.125, 0.15), repos=0.5, sourcils=-1, leve=0.6, rieurs=1.2)
    else:
        coin = lambda s: NECK + V(s * 0.05, 0.094, 0.275)
        p.retouche('sourire', [(coin(s), 0.04, V(s * 0.004, 0.013, 0)) for s in (1, -1)])
        p.retouche('moue', [(coin(s), 0.04, V(-s * 0.003, -0.012, 0)) for s in (1, -1)])
        p.expression('neutre', retouches=dict(sourire=0.6))     # elle sourit au repos : chaleureuse
        p.expression('content', retouches=dict(sourire=1.0), sourcils=(0.5, 0.0), paupieres=0.1)
        p.expression('surpris', sourcils=(1.0, 0.0), paupieres=-0.5, machoire=0.55)
        p.expression('triste', retouches=dict(moue=1.0), sourcils=(0.3, 0.8), paupieres=0.25)
        p.expression('fache', retouches=dict(moue=0.5), sourcils=(-0.7, -0.9), paupieres=0.15)
        p.expression('endormi', sourcils=(-0.3, 0.2), paupieres=0.85)

    # Où poser des pièces, jusqu'où tournent les articulations --------------------------------
    p.ancre('tete', 'head', centre=HEADC, rayons=HEADR, evite=['tete', 'oreilleL', 'oreilleR'])
    p.ancre('cou', 'chest', centre=WAIST + V(0, 0.265, 0.005), rayon=0.1)
    p.ancre('corps', 'chest', centre=WAIST + V(0, 0.12, 0), rayons=V(0.2, 0.19, 0.18))
    p.ancre('yeux', 'head', **yeux)
    p.ancre('dos', 'chest', centre=WAIST + V(0, 0.12, -0.18), normale=-Zf, rayons=V(0.2, 0.19, 0.18))   # le milieu du dos, sur le buste, et les rayons du buste
    pieds = {}
    for nom, s in SIDES:
        m = M[nom]
        pied, jambe = p.part('pied' + nom), p.part('jambe' + nom)
        # le pied (l'œuf qui le fait), la cheville, le genou, et les rayons de la jambe au genou et à la cheville
        pieds.update({'centre' + nom: pied.c, 'rayons' + nom: pied.r, 'cheville' + nom: m['an'], 'genou' + nom: m['kn'], 'jambe' + nom: [jambe.ra, jambe.rb]})
    p.ancre('pieds', 'foot', **pieds)
    p.amplitude('head', Xl, -0.3, 0.5)
    p.amplitude('head', Yu, -0.6, 0.6)
    p.amplitude('chest', Xl, -0.1, 0.3)
    for nom, s in SIDES:
        p.amplitude('foreArm' + nom, p.info['bras'][nom]['charniere'], 0.0, 1.9)
        p.amplitude('upperArm' + nom, Zf, -s * 0.5, s * 1.6)
        p.amplitude('upperArm' + nom, Xl, -1.5, 0.6)
        p.amplitude('hand' + nom, p.info['bras'][nom]['charniere'], -0.7, 0.7)
    p.aisance.update(etirer_haut=0.75)                             # la grosse tête : les bras s'étirent en V plus ouvert
    p.parole['rythme'] = 0.95            # chaleureuse, sans se presser
    p.pieces = []                        # pas de vestiaire pour elle : robe et tablier peints, fichu fait partie d'elle
    return p

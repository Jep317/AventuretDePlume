# Suzette, la blairelle aubergiste de la place, la femme de Barnabé : sa description pour la fabrique.
# Partie de rosalie.py (robe et tablier peints) pour le corps, et de barnabe.py pour la tête de blaireau
# (bandes, mèches des joues, oreilles sur le côté). Look et nom à valider par Jérémie : poil miel et bandes
# noisette (Barnabé est gris et anthracite), plus ronde et un peu plus petite que lui, robe bleu canard à
# petits pois, ruban corail (le rouge du bonnet de Barnabé), grand tablier moutarde avec une clé brodée, gros chignon où elle plante sa cuillère en bois.
import math

import numpy as np

from fabrique.base import SIDES, C, E, Rx, Ry, Rz, V, Xl, Yu, Zf, ellipse, euler, rayures, uni
from fabrique.ouvrage import Personnage
from fabrique.visage import expressions_museau

MAIN = dict(xs=[-0.035, 0, 0.035], y=0.09, len=[0.04, 0.034], r=0.017, open=[0.1, 0.08], closed=[1.0, 1.15], splay=0.2, thumb=dict(x=0.052, y=0.03, z=0.006, len=0.036))


def decrire(vrai=True, essai=False):
    """vrai : une vraie bouche (fabrique/bouche.py) au lieu du trait peint ; avec essai, le modèle s'appelle suzettevrai."""
    p = Personnage('suzettevrai' if essai else 'suzette', 'Suzette')
    K = p.couleurs(fur='#C4A27C', dark='#79513B', white='#FFF6E6', nose='#33231F', robe='#2F8C8C', robeDeep='#1F6A6C', pois='#D9F0E6', tablier='#F2BE4A', tablierDeep='#D29A2C',
                   cle='#8A5A20', chignon='#C99C68', ruban='#E8675C', cil='#3A2420', bois='#D9A566', pink='#F4A093', ink='#3A2420', eye='#FFFDF6', iris='#6B4526', irisLight='#A06E3E', pupil='#1B1410', bouche='#8A3B3B')
    M = p.bipede(cheville=0.05, hanche=(0.105, 0.05), cuisse=0.185, jambe=0.185, taille=0.16, cou=0.28, epaule=(0.2, 0.2), bras=0.22, avantbras=0.22)
    HIPS, WAIST, NECK = p.HIPS, p.WAIST, p.NECK
    HEADC, HEADR = NECK + V(0, 0.16, 0), V(0.225, 0.2, 0.2)

    # Le tronc : la robe à pois, le grand tablier moutarde devant, sa poche et la clé brodée ---------------
    BELLYC = HIPS + V(0, 0.09, 0.012)
    TAILLE_Y = WAIST[1] + 0.02                                      # le cordon du tablier
    BAVETTE_Y = WAIST[1] + 0.19                                     # le haut de la bavette

    def a_pois(P):
        col = np.tile(K['robe'], (len(P), 1))
        g = np.round(P / 0.05) * 0.05
        col[np.linalg.norm(P - g, axis=1) < 0.009] = K['pois']
        return col

    def robe(P):
        col = a_pois(P)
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
        # la grande poche, et une clé brodée dessus : l'anneau, la tige, deux dents
        col[devant & ellipse(P, BELLYC + V(0, -0.03, 0.23), np.eye(3), 0.088, 0.07, 0.08)] = K['tablierDeep']
        col[devant & ellipse(P, BELLYC + V(0, -0.03, 0.235), np.eye(3), 0.08, 0.062, 0.08)] = K['tablier']
        u, v = q[:, 0], q[:, 1] + 0.03
        cle = (np.abs(np.hypot(u + 0.034, v) - 0.017) < 0.006) | ((np.abs(v) < 0.0055) & (u > -0.018) & (u < 0.052))
        for x in (0.03, 0.047):
            cle |= (np.abs(u - x) < 0.0055) & (v < 0) & (v > -0.022)
        col[devant & cle & (P[:, 1] < TAILLE_Y)] = K['cle']
        return col
    p.forme(E('ventre', 'hips', BELLYC, V(0.252, 0.235, 0.23), paint=robe, proxy='corps'))
    p.forme(E('buste', 'chest', WAIST + V(0, 0.12, 0), V(0.2, 0.19, 0.18), paint=robe, proxy='corps'))
    # La queue de blaireau, courte, le bout clair.
    TAIL0 = HIPS + V(0, -0.03, -0.19)
    TR = Rx(-0.3)
    p.os('tail', TAIL0, TAIL0 + TR @ V(0, 0, -0.1), 'hips')
    p.forme(E('queue', 'tail', TAIL0 + TR @ V(0, 0, -0.035), V(0.058, 0.052, 0.07), R=TR, couleur=K['fur'], proxy='corps', partie='hips'))
    p.forme(E('queueBout', 'tail', TAIL0 + TR @ V(0, 0.004, -0.09), V(0.04, 0.036, 0.04), R=TR, couleur=K['white']))

    # Les bras (manches courtes) et les jambes (la robe jusqu'aux genoux) ---------------------------
    for nom, s in SIDES:
        m = M[nom]
        d, sh, el, wr = m['d'], m['sh'], m['el'], m['wr']

        def manche(P, sh=sh, d=d):
            col = np.tile(K['dark'], (len(P), 1))
            u = (P - sh) @ d
            col[u < 0.12] = a_pois(P)[u < 0.12]
            col[np.abs(u - 0.115) < 0.01] = K['robeDeep']           # le revers de la manche
            return col
        p.forme(C('bras' + nom, 'upperArm' + nom, sh, el, 0.074, 0.066, paint=manche, proxy='membre'))
        p.forme(C('avantbras' + nom, 'foreArm' + nom, el, wr - 0.03 * d, 0.066, 0.057, couleur=K['dark'], proxy='membre'))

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
            col = np.tile(K['dark'], (len(P), 1))
            u = (P - hp) @ dl
            col[u < 0.16] = a_pois(P)[u < 0.16]                                 # le bas de la robe, au-dessus du genou
            col[np.abs(u - 0.155) < 0.01] = K['robeDeep']
            col[(u < 0.15) & (P[:, 2] > 0.06)] = K['tablier']        # le tablier descend devant
            return col
        p.forme(C('cuisse' + nom, 'thigh' + nom, hp, kn, 0.09, 0.081, paint=jambe, proxy='membre'))
        p.forme(C('jambe' + nom, 'shin' + nom, kn, an - 0.03 * (an - kn) / np.linalg.norm(an - kn), 0.081, 0.073, couleur=K['dark'], proxy='membre'))
        p.forme(E('pied' + nom, 'foot' + nom, an + V(0, -0.004, 0.04), V(0.068, 0.046, 0.1), couleur=K['dark'], proxy='corps'))
        p.forme(E('talon' + nom, 'foot' + nom, an + V(0, 0, -0.01), V(0.05, 0.045, 0.05), couleur=K['dark']))

    # La tête -----------------------------------------------------------------------
    BACK = Rx(-0.35) @ Zf

    def paint_head(P):
        n = (P - HEADC) / HEADR
        n = n / np.linalg.norm(n, axis=1)[:, None]
        col = np.tile(K['white'], (len(P), 1))
        col[n @ BACK < 0] = K['fur']                             # l'arrière du crâne, miel comme le dos
        al = np.degrees(np.arctan2(n[:, 2], n[:, 1]))            # 0 en haut, 90 devant
        ax = np.abs(n[:, 0])
        col[(ax > math.cos(math.radians(80))) & (ax < math.cos(math.radians(50))) & (al > -72) & (al < 124)] = K['dark']    # les deux bandes du blaireau
        for s in (1, -1):                                        # les joues roses, bien rondes
            col[(P[:, 2] > HEADC[2]) & ellipse(P, NECK + V(s * 0.152, 0.112, 0.143), Ry(s * 0.85), 0.03, 0.022, 0.03)] = K['pink']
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
    p.morceau('cils', tris=400, mode='assemble', planche=1, lisse=False, plusieurs=True)
    yeux = {}
    for nom, s in SIDES:
        for i, (y, z, r, l, a) in enumerate([(0.158, 0.02, 0.046, 0.06, 1.3), (0.106, 0.035, 0.052, 0.068, 1.62), (0.05, 0.045, 0.048, 0.06, 1.98)]):
            ax = Rz(-s * a) @ Yu                                 # les mèches des joues, plus courtes que celles de Barnabé
            c = NECK + V(s * 0.172, y, z)
            p.forme(C(f'meche{i}{nom}', 'head', c - ax * l * 0.5, c + ax * l * 0.62, r * 0.8, 0.007, couleur=K['white']), T_)
        # Des sourcils fins et clairs (sur la bande sombre), le bout intérieur relevé : un air doux.
        bc = NECK + V(s * 0.094, 0.292, 0.121 if vrai else 0.13)
        BR = Ry(s * 0.34) @ Rz((-s if vrai else s) * 0.2)
        p.os('brow' + nom, bc - BR @ V(0, 0, 0.03), bc + BR @ V(0, 0, 0.02), 'head')
        for j, (rx, ry, rz, x, y, z) in enumerate([(0.022, 0.0085, 0.012, -s * 0.02, -0.002, 0.003), (0.022, 0.0085, 0.012, s * 0.01, 0.002, -0.002), (0.015, 0.007, 0.01, s * 0.032, -0.002, -0.008)]):
            p.forme(E(f'sourcil{j}{nom}', 'brow' + nom, bc + BR @ V(x, y, z), V(rx, ry, rz * (2 if vrai else 1)), R=BR, couleur=K['white'], sig=0.004), 'sourcils' if vrai else T_)
        # Les oreilles : petites, sur le côté, comme Barnabé.
        ec = NECK + V(s * 0.2, 0.262, -0.01)
        ER = euler(0, s * 0.3, -s * 0.85)
        p.os('ear' + nom, ec - ER @ V(0, 0.05, 0), ec + ER @ V(0, 0.06, 0), 'head')
        p.forme(E('oreille' + nom, 'ear' + nom, ec, V(0.058, 0.058, 0.032), R=ER, couleur=K['dark'], proxy='corps', partie='head'), T_)
        p.forme(E('oreilleRose' + nom, 'ear' + nom, ec + ER @ V(0, 0.002, 0.02), V(0.036, 0.036, 0.02), R=ER, couleur=K['pink']), T_)
        # Les yeux : doux, la paupière haute au repos.
        EYE_R = euler(-0.12, s * 0.34, 0)
        o = p.oeil(nom, s, NECK + V(s * 0.094, 0.192, 0.152), EYE_R, (HEADC, HEADR), rayon=0.066, visible=0.055, iris=(0.016, -0.004),
               couleurs=dict(blanc=K['eye'], iris=K['iris'], irisClair=K['irisLight'], pupille=K['pupil']), paupiere=dict(couleur=K['dark'], repos=0.05, ferme=0.072,
                                                                                                                               **(dict(bas=0.066, creux=0.5, couleurBas=K['white'], bordBas=(K['dark'], 0.0045), fronce=(-0.1, 0.75), enrobe=1.9, recule=0.3, monte=0.8) if vrai else {})))
        # Trois cils au coin extérieur, comme Paillette : ils restent en place quand la paupière se ferme.
        for j, (x, y, dx, dy) in enumerate([(0.036, 0.04, 0.55, 0.83), (0.047, 0.027, 0.8, 0.6), (0.053, 0.012, 0.95, 0.3)]):
            q = V(s * x, y, 0)
            n = (NECK + V(s * 0.094, 0.192, 0.152) + EYE_R @ q - HEADC) / HEADR
            c = HEADC + n / np.linalg.norm(n) * HEADR * 1.0
            d = EYE_R @ V(s * dx, dy, 0.35)
            p.forme(C(f'cil{j}{nom}', 'head', c, c + d * 0.034, 0.0058, 0.0024, couleur=K['cil']), 'cils')
        # pour les lunettes : le sommet de l'œil paupière comprise, où il regarde, son haut, son rayon visible
        yeux.update({'sommet' + nom: o['Cc'] + o['RHO'] * 1.03 * EYE_R[:, 2], 'regard' + nom: EYE_R[:, 2], 'haut' + nom: EYE_R[:, 1], 'rayon' + nom: 0.055})
    p.sourcils(haut=0.018, penche=0.4)

    # Le gros chignon sur le haut du crâne et sa cuillère en bois, plantée de travers : un morceau à part.
    p.morceau('chignon', tris=1600, planche=1, plusieurs=True)
    CC = HEADC + V(0, 0.245, -0.055)

    def torsade(P):
        col = np.tile(K['chignon'], (len(P), 1))
        q = P - CC
        col[np.abs(np.sin(np.arctan2(q[:, 2], q[:, 0]) * 2.5 + q[:, 1] * 38)) < 0.14] = K['fur'] * 0.72     # les mèches enroulées
        return col
    p.forme(E('chignon', 'head', CC, V(0.098, 0.082, 0.092), paint=torsade), 'chignon')
    p.forme(E('chignonPied', 'head', CC + V(0, -0.058, 0.004), V(0.098, 0.03, 0.092), couleur=K['ruban']), 'chignon')     # le ruban qui le tient
    CU = Rz(-0.95) @ Rx(-0.12) @ Yu
    p.forme(C('cuillereManche', 'head', CC - CU * 0.15, CC + CU * 0.15, 0.0115, 0.0125, couleur=K['bois']), 'chignon')
    p.forme(E('cuillereCreux', 'head', CC + CU * 0.185, V(0.034, 0.048, 0.017), R=Rz(-0.95) @ Rx(-0.12), couleur=K['bois']), 'chignon')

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
    p.aisance.update(etirer_haut=0.75, accroupi=0.22)                             # la grosse tête : les bras s'étirent en V plus ouvert
    p.parole['rythme'] = 1.1            # vive, elle mène sa maison
    p.pieces = []                        # pas de vestiaire pour elle : robe et tablier peints, le chignon fait partie d'elle
    return p

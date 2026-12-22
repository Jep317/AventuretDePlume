# Barnabé, le blaireau : sa description pour la fabrique.
# Les mesures viennent de prototypes/personnages-libres/src/characters.ts.
import math

import numpy as np

from fabrique.base import SIDES, C, E, Rx, Ry, Rz, V, Xl, Yu, Zf, ellipse, euler, rayures, uni
from fabrique.ouvrage import Personnage

MAIN = dict(xs=[-0.035, 0, 0.035], y=0.09, len=[0.04, 0.034], r=0.017, open=[0.1, 0.08], closed=[1.0, 1.15], splay=0.2, thumb=dict(x=0.052, y=0.03, z=0.006, len=0.036))


def decrire(vrai=True, essai=False):
    """vrai : l'essai du 22/12, une vraie bouche (fabrique/bouche.py) au lieu du trait peint ; le modèle s'appelle alors barnabevrai."""
    p = Personnage('barnabevrai' if essai else 'barnabe', 'Barnabé')
    K = p.couleurs(fur='#9A9BA8', dark='#3F3E4B', white='#FBF6EC', nose='#2A2630', pyj='#7DB3E8', pyjDeep='#5E97D3', cream='#FFF3D6', cap='#E8675C', pink='#F2A0A0',
                   ink='#2D3047', eye='#FFFDF6', iris='#9A6B3F', irisLight='#C9925A', pupil='#1B1410', bouche='#8A3B3B')
    M = p.bipede(cheville=0.05, hanche=(0.105, 0.05), cuisse=0.2, jambe=0.2, taille=0.16, cou=0.28, epaule=(0.2, 0.2), bras=0.22, avantbras=0.22)
    HIPS, WAIST, NECK = p.HIPS, p.WAIST, p.NECK
    HEADC, HEADR = NECK + V(0, 0.16, 0), V(0.225, 0.2, 0.2)
    pyjama = {}                                                    # la tenue peinte : forme -> peinture

    # Le tronc --------------------------------------------------------------------
    BELLYC = HIPS + V(0, 0.09, 0.012)
    torse = rayures(V(0, 0, 0.006), Yu, Zf, 14, K['pyj'], K['cream'])
    HEM_Y = BELLYC[1] + 0.235 * math.cos(1.78)

    def pyj_ventre(P):
        col = torse(P)
        col[np.abs(P[:, 1] - HEM_Y) < 0.006] = K['cream']         # le liseré au bas de la veste
        return col
    POCKET_C = WAIST + V(0.105, 0.14, 0.143)
    POCKET_R = euler(-0.12, 0.62, 0)

    def pyj_buste(P):
        col = torse(P)
        devant = P[:, 2] > 0.05
        for (c, rx, ry, rz, key) in [((0, 0, 0), 0.05, 0.045, 0, 'pyjDeep'), ((0, -0.004, 0), 0.043, 0.038, 0, 'pyj'), ((0.008, 0.034, 0), 0.024, 0.02, 0.3, 'white'), ((0.012, 0.04, 0), 0.01, 0.01, 0, 'cap')]:
            col[devant & ellipse(P, POCKET_C + POCKET_R @ V(*c), POCKET_R @ Rz(rz), rx, ry)] = K[key]
        return col

    def poil_torse(P):
        """Sans vêtement : le dos gris, le ventre blanc."""
        col = np.tile(K['fur'], (len(P), 1))
        col[ellipse(P, BELLYC + V(0, 0.07, 0.2), np.eye(3), 0.15, 0.24, 0.2)] = K['white']
        return col
    p.forme(E('ventre', 'hips', BELLYC, V(0.24, 0.235, 0.22), paint=poil_torse, proxy='corps'))
    p.forme(E('buste', 'chest', WAIST + V(0, 0.12, 0), V(0.2, 0.19, 0.18), paint=poil_torse, proxy='corps'))
    pyjama.update(ventre=pyj_ventre, buste=pyj_buste)
    # La queue.
    TAIL0 = HIPS + V(0, -0.03, -0.17)
    TR = Rx(-0.3)
    p.os('tail', TAIL0, TAIL0 + TR @ V(0, 0, -0.13), 'hips')
    p.forme(E('queue', 'tail', TAIL0 + TR @ V(0, 0, -0.05), V(0.06, 0.055, 0.085), R=TR, couleur=K['fur'], proxy='corps', partie='hips'))
    p.forme(E('queueBout', 'tail', TAIL0 + TR @ V(0, 0.005, -0.115), V(0.04, 0.036, 0.04), R=TR, couleur=K['white']))

    # Les bras et les jambes ----------------------------------------------------------
    for nom, s in SIDES:
        m = M[nom]
        d, sh, el, wr = m['d'], m['sh'], m['el'], m['wr']
        raies = rayures(sh, d, Zf, 7, K['pyj'], K['cream'])

        def manche(P, raies=raies, sh=sh, d=d):
            col = raies(P)
            col[(P - sh) @ d > 0.42] = K['dark']                  # au-delà du revers, c'est déjà la patte
            return col
        p.forme(C('bras' + nom, 'upperArm' + nom, sh, el, 0.074, 0.066, couleur=K['dark'], proxy='membre'))
        p.forme(C('avantbras' + nom, 'foreArm' + nom, el, wr - 0.03 * d, 0.066, 0.057, couleur=K['dark'], proxy='membre'))   # s'arrête au poignet : pas de bosse sous la paume
        pyjama['bras' + nom] = pyjama['avantbras' + nom] = manche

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
        raies_j = rayures(hp, dl, Zf, 9, K['pyj'], K['cream'])

        def jambe(P, raies=raies_j, hp=hp, dl=dl):
            col = raies(P)
            col[(P - hp) @ dl > 0.365] = K['dark']
            return col
        p.forme(C('cuisse' + nom, 'thigh' + nom, hp, kn, 0.09, 0.081, couleur=K['dark'], proxy='membre'))
        p.forme(C('jambe' + nom, 'shin' + nom, kn, an - 0.03 * (an - kn) / np.linalg.norm(an - kn), 0.081, 0.073, couleur=K['dark'], proxy='membre'))
        pyjama['cuisse' + nom] = pyjama['jambe' + nom] = jambe
        p.forme(E('pied' + nom, 'foot' + nom, an + V(0, -0.004, 0.04), V(0.068, 0.046, 0.1), couleur=K['dark'], proxy='corps'))
        p.forme(E('talon' + nom, 'foot' + nom, an + V(0, 0, -0.01), V(0.05, 0.045, 0.05), couleur=K['dark']))

    # La tête -----------------------------------------------------------------------
    BACK = Rx(-0.35) @ Zf

    def paint_head(P):
        n = (P - HEADC) / HEADR
        n = n / np.linalg.norm(n, axis=1)[:, None]
        col = np.tile(K['white'], (len(P), 1))
        col[n @ BACK < 0] = K['fur']                             # l'arrière du crâne, gris comme le dos
        al = np.degrees(np.arctan2(n[:, 2], n[:, 1]))            # 0 en haut, 90 devant
        ax = np.abs(n[:, 0])
        col[(ax > math.cos(math.radians(80))) & (ax < math.cos(math.radians(50))) & (al > -72) & (al < 124)] = K['dark']    # les deux bandes du blaireau
        for s in (1, -1):                                        # le rose des joues
            col[(P[:, 2] > HEADC[2]) & ellipse(P, NECK + V(s * 0.152, 0.118, 0.143), Ry(s * 0.85), 0.034 * 0.6, 0.024 * 0.6, 0.03)] = K['pink']
        return col

    def paint_muzzle(P):
        col = np.tile(K['white'], (len(P), 1))
        q = P - NECK
        devant = q[:, 2] > 0.21
        trait = np.zeros(len(P), bool)
        for s in (1, -1) if not vrai else ():                    # le sourire : deux petits arcs sous la truffe (peints : sans vraie bouche)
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
        p.forme(E('machoire', 'head', NECK + V(0, 0.04, 0.175), V(0.074, 0.03, 0.09), paint=paint_muzzle), T_)
        B = p.bouche(['tete', 'museau', 'machoire'], NECK + V(0, 0.05, 0.1), NECK + V(0, 0.08, 0.289), largeur=0.08, ouverture=0.42, parle=0.3, courbe=0.14, profondeur=0.075, retrait=0.004, arrondi=0.003,
                     tris=14000, dents=dict(hauteur=0.006, bas=0.004, recul=0.012, epais=0.004), langue=dict(large=0.45, recul=0.03, hauteur=0.012), couleurs=dict(bouche=K['bouche'] * 0.75, levre=np.array([0.27, 0.2, 0.19])))
    else:
        p.machoire(NECK + V(0, 0.05, 0.1), NECK + V(0, 0.035, 0.26), 0.36,
                   [E('machoire', 'jaw', NECK + V(0, 0.04, 0.175), V(0.074, 0.03, 0.09), paint=paint_muzzle, proxy='corps', partie='head')])
    yeux = {}
    for nom, s in SIDES:
        for i, (y, z, r, l, a) in enumerate([(0.158, 0.02, 0.046, 0.066, 1.3), (0.106, 0.035, 0.052, 0.078, 1.62), (0.05, 0.045, 0.048, 0.07, 1.98)]):
            ax = Rz(-s * a) @ Yu                                 # les mèches des joues, pointues
            c = NECK + V(s * 0.172, y, z)
            p.forme(C(f'meche{i}{nom}', 'head', c - ax * l * 0.5, c + ax * l * 0.62, r * 0.8, 0.005, couleur=K['white']), T_)
        # Les sourcils blancs et broussailleux : leur os les lève et les penche.
        bc = NECK + V(s * 0.094, 0.278, 0.14)
        BR = Ry(s * 0.34) @ Rz(s * 0.14)             # le bout intérieur un peu relevé : broussailleux mais pas sévère
        p.os('brow' + nom, bc - BR @ V(0, 0, 0.03), bc + BR @ V(0, 0, 0.02), 'head')
        for j, (rx, ry, rz, x, y, z) in enumerate([(0.034, 0.022, 0.02, -s * 0.03, -0.004, 0.004), (0.036, 0.025, 0.022, 0, 0.004, 0.002), (0.03, 0.02, 0.018, s * 0.032, 0.002, -0.006), (0.02, 0.014, 0.014, s * 0.056, -0.004, -0.014)]):
            p.forme(E(f'sourcil{j}{nom}', 'brow' + nom, bc + BR @ V(x, y, z), V(rx, ry, rz), R=BR, couleur=K['white'], sig=0.004), T_)
        # Les oreilles.
        ec = NECK + V(s * 0.2, 0.262, -0.01)
        ER = euler(0, s * 0.3, -s * 0.85)
        p.os('ear' + nom, ec - ER @ V(0, 0.05, 0), ec + ER @ V(0, 0.06, 0), 'head')
        p.forme(E('oreille' + nom, 'ear' + nom, ec, V(0.062, 0.062, 0.032), R=ER, couleur=K['dark'], proxy='corps', partie='head'), T_)
        p.forme(E('oreilleRose' + nom, 'ear' + nom, ec + ER @ V(0, 0.002, 0.02), V(0.036, 0.036, 0.02), R=ER, couleur=K['pink']), T_)
        # Les yeux : paupières un peu lourdes (moins qu'avant : il avait l'air de gronder), il regarde un peu vers le bas.
        EYE_R = euler(-0.12, s * 0.34, 0)
        o = p.oeil(nom, s, NECK + V(s * 0.094, 0.192, 0.152), EYE_R, (HEADC, HEADR), rayon=0.066, visible=0.055, iris=(0.016, -0.004),
               couleurs=dict(blanc=K['eye'], iris=K['iris'], irisClair=K['irisLight'], pupille=K['pupil']),
               paupiere=dict(couleur=K['dark'], repos=0.04, ferme=0.064, **(dict(bas=0.052, creux=0.7, couleurBas=K['white'], fronce=(-0.1, 0.75)) if vrai else {})))
        # pour les lunettes : le sommet de l'œil paupière comprise, où il regarde, son haut, son rayon visible
        yeux.update({'sommet' + nom: o['Cc'] + o['RHO'] * 1.03 * EYE_R[:, 2], 'regard' + nom: EYE_R[:, 2], 'haut' + nom: EYE_R[:, 1], 'rayon' + nom: 0.055})
    p.sourcils(haut=0.018, penche=0.4)

    # Les retouches de forme et les expressions ------------------------------------------
    if vrai:
        visage_vrai(p, B, NECK)
        return fin(p, M, HEADC, HEADR, WAIST, yeux, pyjama)
    coin = lambda s: NECK + V(s * 0.05, 0.094, 0.275)
    p.retouche('sourire', [(coin(s), 0.04, V(s * 0.004, 0.013, 0)) for s in (1, -1)])
    p.retouche('moue', [(coin(s), 0.04, V(-s * 0.003, -0.012, 0)) for s in (1, -1)])
    p.expression('neutre', retouches=dict(sourire=0.4))     # un reste de sourire au repos : bourru mais attachant
    p.expression('content', retouches=dict(sourire=1.0), sourcils=(0.5, 0.0), paupieres=0.1)
    p.expression('surpris', sourcils=(1.0, 0.0), paupieres=-0.5, machoire=0.55)
    p.expression('triste', retouches=dict(moue=1.0), sourcils=(0.3, 0.8), paupieres=0.25)
    p.expression('fache', retouches=dict(moue=0.5), sourcils=(-0.7, -0.9), paupieres=0.15)
    p.expression('endormi', sourcils=(-0.3, 0.2), paupieres=0.85)
    return fin(p, M, HEADC, HEADR, WAIST, yeux, pyjama)


def visage_vrai(p, B, NECK):
    """Les expressions de la vraie bouche : des coins qui montent ou tombent, des lèvres qui s'écartent sur les dents, des joues."""
    coin = lambda s, k=1.0: B.coin(s, k)
    milieu = B.coin(0, 0)
    joue = lambda s: NECK + V(s * 0.15, 0.125, 0.15)
    # Le sourire : doux. Les coins montent peu et ne s'écartent pas (un grand rictus aux coins pointus fait peur) ;
    # ce sont les joues et les yeux rieurs qui disent la joie.
    p.retouche('sourire', [(coin(s), 0.06, V(s * 0.004, 0.017, -0.006)) for s in (1, -1)]
               + [(joue(s), 0.085, V(s * 0.006, 0.02, 0.008)) for s in (1, -1)]
               + [(milieu + V(0, -0.012, 0), 0.05, V(0, -0.005, 0.004), 'bas')])
    p.retouche('moue', [(coin(s), 0.07, V(-s * 0.006, -0.026, 0)) for s in (1, -1)]
               + [(milieu + V(0, -0.006, 0), 0.05, V(0, 0.007, 0.008), 'bas')])
    p.retouche('dents', [(milieu, 0.09, V(0, -0.017, 0), 'bas'), (milieu, 0.09, V(0, 0.012, 0), 'haut')]
               + [(coin(s), 0.05, V(s * 0.01, -0.008, -0.006)) for s in (1, -1)])
    p.retouche('oh', [(coin(s), 0.09, V(-s * 0.022, -0.012, 0.01)) for s in (1, -1)])
    p.expression('neutre', retouches=dict(sourire=0.3))
    p.expression('content', retouches=dict(sourire=1.0), sourcils=(0.7, 0.15), paupieres=-0.3, rieurs=0.5)
    p.expression('ravi', retouches=dict(sourire=0.8, oh=0.35), sourcils=(1.0, 0.15), paupieres=-0.4, rieurs=0.7, machoire=0.6)
    p.expression('surpris', retouches=dict(oh=1.0), sourcils=(1.0, 0.0), paupieres=-0.5, machoire=0.7)
    p.expression('triste', retouches=dict(moue=1.0), sourcils=(0.3, 0.9), paupieres=0.2)
    p.expression('fache', retouches=dict(moue=1.0, dents=0.6), sourcils=(-0.8, -1.0), fronce=1.0, rieurs=0.25, machoire=0.1)
    p.expression('peur', retouches=dict(dents=1.0, moue=0.6), sourcils=(0.9, 0.7), paupieres=-0.5, machoire=0.3)
    p.expression('endormi', sourcils=(-0.3, 0.2), paupieres=0.85)


def fin(p, M, HEADC, HEADR, WAIST, yeux, pyjama):
    HIPS, NECK = p.HIPS, p.NECK
    K = p.K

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
    p.tenues['pyjama'] = pyjama
    p.tenue_de_base = 'pyjama'
    p.pieces = ['pyjama_relief', 'bonnet_nuit']
    p.gestes = list(getattr(p, 'gestes', ())) + ['hmpf']   # gags sans paroles (mouvements.py, gags() ; src/gags.ts)
    return p

# La base commune « petit rongeur » : souris et loirs de la rue de Mirabou.
# Partie d'ondine.py (mammifère debout), réduite (échelle `k`) et rendue plus ronde : grosse tête,
# petit corps. Ce fichier n'est pas un personnage : mila.py, milo.py, lucie.py, lucien.py l'appellent
# avec leurs variantes (espèce, pelage, tenue peinte, accessoire), pour être différents au premier
# coup d'œil tout en partageant le squelette, les mains, le visage et les réglages.
#
#   espece  'souris' : grandes oreilles rondes, museau pointu, truffe rose, longue queue fine
#           'loir'   : oreilles moyennes, museau court, cernes sombres, grosse queue touffue,
#                      paupières mi-closes (l'air ensommeillé), parole lente
#   tenue   'robe' | 'salopette' | 'pull' | 'chemise' (peintes), avec col, écharpe ou rayures
#   chapeau 'noeud' | 'casquette' | 'bonnet_nuit' | 'fleur' | None (morceau à part, non surveillé)
import numpy as np

from fabrique.base import SIDES, C, E, Ry, Rz, V, Xl, Yu, Zf, ellipse, euler
from fabrique.ouvrage import Personnage


def rongeur(ident, nom, *, espece, couleurs, tenue, chapeau=None, k=0.8, ecran=None):
    souris = espece == 'souris'

    def v(x, y, z):
        return V(x, y, z) * k

    def r(x):
        return x * k

    # La main garde presque la taille de celle d'Ondine : plus petite, le pouce fermé entre de 2 mm dans
    # le doigt voisin (la fusion en voxels de 4 mm ne suit plus) ; de grandes mains vont bien aux petits.
    km = max(k, 0.92)
    MAIN = dict(xs=[km * -0.031, 0, km * 0.031], y=km * 0.072, len=[km * 0.034, km * 0.03], r=km * 0.0135, open=[0.1, 0.08], closed=[1.0, 1.15], splay=0.2,
                thumb=dict(x=km * 0.042, y=km * 0.022, z=km * 0.005, len=km * 0.032))

    p = Personnage(ident, nom)
    base = dict(fur='#A8A29C', furDark='#7E7770', cream='#F3E6D6', nose='#E58A98', pink='#F2AFB5', earIn='#F2AFB5',
                ink='#2D2330', eye='#FFFDF6', iris='#3A2A20', irisLight='#6A4A36', pupil='#100A08', bouche='#7A3333',
                habit='#E7849A', habitDeep='#C9637B', motif='#FFFFFF', col='#FFFFFF', echarpe='#F2C542', echarpeDeep='#D9A21E',
                chapeau='#D6404E', chapeauDeep='#A82E3B', cerne='#5E5852', pantalon='#6B5A4A')
    base.update(couleurs)
    K = p.couleurs(**base)
    M = p.bipede(cheville=r(0.04), hanche=(r(0.08), r(0.04)), cuisse=r(0.14), jambe=r(0.14), taille=r(0.14), cou=r(0.2), epaule=(r(0.15), r(0.15)),
                 bras=r(0.165), avantbras=r(0.165), main=r(0.08), ecart_bras=49.0, pied=(0, r(-0.01), r(0.09)))
    HIPS, WAIST, NECK = p.HIPS, p.WAIST, p.NECK
    # Une grosse tête ronde : c'est elle qui rend ces petits habitants mignons et lisibles de loin.
    HEADC, HEADR = NECK + v(0, 0.14, 0), v(0.168, 0.162, 0.162)

    # Le tronc : la tenue peinte ------------------------------------------------------------------
    BELLYC, BELLYR = HIPS + v(0, 0.075, 0.01), v(0.175, 0.18, 0.165)
    CHESTC, CHESTR = WAIST + v(0, 0.09, 0), v(0.148, 0.15, 0.138)
    TAILLE_Y = HIPS[1] + r(0.06)
    COL_Y = NECK[1] - r(0.04)

    def motif(P, col, masque):
        """Le motif de la tenue sur les points `masque` : pois, rayures de travers ou rien."""
        m = tenue.get('motif')
        if m == 'pois':
            q = P / r(0.045)
            d = np.hypot(q[:, 0] - np.round(q[:, 0]), q[:, 1] - np.round(q[:, 1]))
            col[masque & (d < 0.22)] = K['motif']
        elif m == 'rayures':
            u = (P[:, 1] / r(0.03)) % 1.0
            col[masque & (np.abs(u - 0.5) < 0.2)] = K['motif']
        return col

    def habit(P, corps=True):
        genre = tenue['genre']
        col = np.tile(K['habit'], (len(P), 1))
        col = motif(P, col, np.ones(len(P), bool))
        if genre == 'salopette':               # chemise au-dessus de la bavette, salopette dessous, deux bretelles
            haut = P[:, 1] > WAIST[1] + r(0.07)
            col[haut] = K['habitDeep']
            for s in (1, -1):
                col[haut & (np.abs(P[:, 0] - s * r(0.055)) < r(0.016))] = K['habit']
            bavette = (P[:, 1] > WAIST[1] - r(0.02)) & (P[:, 1] < WAIST[1] + r(0.07)) & (np.abs(P[:, 0]) < r(0.075)) & (P[:, 2] > 0)
            col[(P[:, 1] > WAIST[1] - r(0.02)) & ~bavette & (P[:, 1] <= WAIST[1] + r(0.07))] = K['habitDeep']
            for s in (1, -1):                      # les boutons des bretelles
                col[(np.hypot(P[:, 0] - s * r(0.055), P[:, 1] - WAIST[1] - r(0.06)) < r(0.011)) & (P[:, 2] > 0)] = K['col']
        if genre == 'robe':                        # ceinture plus foncée à la taille
            col[np.abs(P[:, 1] - TAILLE_Y - r(0.06)) < r(0.008)] = K['habitDeep']
        if genre == 'pull':                        # côtes du bas du pull
            col[np.abs(P[:, 1] - TAILLE_Y) < r(0.012)] = K['habitDeep']
        if corps and tenue.get('col'):                       # un col blanc arrondi
            q = P - (NECK - v(0, 0.03, 0))
            col[(P[:, 1] > COL_Y - r(0.02)) & (q[:, 2] > -r(0.02))] = K['col']
        if corps and tenue.get('echarpe'):                   # l'écharpe : une bande au cou et un pan qui tombe sur la poitrine
            bande = P[:, 1] > COL_Y
            q = P - (WAIST + v(0.04, 0.17, 0))
            pan = (q[:, 2] > 0) & (q[:, 1] < 0) & (q[:, 1] > -r(0.12)) & (np.abs(q[:, 0]) < r(0.026))
            col[bande | pan] = K['echarpe']
            col[(bande | pan) & ((P[:, 1] / r(0.022)) % 1.0 < 0.3)] = K['echarpeDeep']
        return col

    p.forme(E('ventre', 'hips', BELLYC, BELLYR, paint=habit, proxy='corps'))
    p.forme(E('buste', 'chest', CHESTC, CHESTR, paint=habit, proxy='corps'))

    # La queue ---------------------------------------------------------------------------------
    TAIL0 = HIPS + v(0, -0.02, -0.12)
    if souris:
        # Longue et fine, rose : elle part vers l'arrière et vers le bas, puis se relève en crochet.
        TD = np.array([0.0, -0.55, -0.83])
        TD = TD / np.linalg.norm(TD)
        p.os('tail', TAIL0, TAIL0 + TD * r(0.3), 'hips')
        a1 = TAIL0 + TD * r(0.22)
        p.forme(C('queue', 'tail', TAIL0, a1, r(0.03), r(0.018), couleur=K['nose'], proxy='corps', partie='hips'))
        a2 = a1 + v(0, -0.02, -0.14)
        a3 = a2 + v(0.02, 0.12, -0.06)
        p.forme(C('queue2', 'tail', a1, a2, r(0.018), r(0.014), couleur=K['nose']))
        p.forme(C('queue3', 'tail', a2, a3, r(0.014), r(0.009), couleur=K['nose']))
    else:
        # Grosse et touffue, du gris du pelage, elle remonte derrière le dos comme un panache.
        TD = np.array([0.0, -0.2, -1.0])
        TD = TD / np.linalg.norm(TD)
        p.os('tail', TAIL0, TAIL0 + TD * r(0.2), 'hips')
        a1 = TAIL0 + v(0, -0.02, -0.1)
        p.forme(C('queue', 'tail', TAIL0, a1, r(0.06), r(0.08), couleur=K['fur'], proxy='corps', partie='hips'))

        def touffe(P):
            col = np.tile(K['fur'], (len(P), 1))
            col[(P - a1)[:, 1] > r(0.34)] = K['cream']           # le bout plus clair
            return col
        p.forme(E('panache', 'tail', a1 + v(0, 0.19, -0.035), v(0.09, 0.21, 0.085), R=euler(-0.18, 0, 0), paint=touffe, proxy='corps', partie='hips'))

    # Les bras et les jambes ----------------------------------------------------------------------
    for cote, s in SIDES:
        m = M[cote]
        d, sh, el, wr = m['d'], m['sh'], m['el'], m['wr']

        def manche(P, sh=sh, d=d):
            col = habit(P, corps=False)
            if tenue['genre'] in ('robe',):
                col[(P - sh) @ d > r(0.07)] = K['fur']            # manches courtes
            elif tenue['genre'] == 'salopette':
                col[:] = K['habitDeep']
                col[(P - sh) @ d > r(0.12)] = K['fur']
            else:
                col[(P - sh) @ d > r(0.29)] = K['fur']            # manches longues jusqu'au poignet
            return col
        p.forme(C('bras' + cote, 'upperArm' + cote, sh, el, r(0.052), r(0.046), paint=manche, proxy='membre'))
        p.forme(C('avantbras' + cote, 'foreArm' + cote, el, wr - r(0.025) * d, r(0.046), r(0.04), paint=manche, proxy='membre'))
        p.main(cote, MAIN, paume=dict(r=(km * 0.043, km * 0.042, km * 0.022), y=km * 0.04, couleur=K['pink']), doigts=dict(couleur=K['pink']), centre=km * 0.048, demi=km * 0.022)

        hp, dl, kn, an = m['hp'], m['dl'], m['kn'], m['an']

        def jambe(P, hp=hp, dl=dl):
            col = np.tile(K['fur'], (len(P), 1))
            g = tenue['genre']
            if g == 'robe':
                col[(P - hp) @ dl < r(0.07)] = habit(P, corps=False)[(P - hp) @ dl < r(0.07)]
            elif g in ('salopette', 'pull', 'chemise'):
                bas = K['habit'] if g == 'salopette' else K['pantalon']
                col[(P - hp) @ dl < r(0.2)] = bas
            return col
        p.forme(C('cuisse' + cote, 'thigh' + cote, hp, kn, r(0.068), r(0.06), paint=jambe, proxy='membre'))
        p.forme(C('jambe' + cote, 'shin' + cote, kn, an - r(0.025) * (an - kn) / np.linalg.norm(an - kn), r(0.06), r(0.052), paint=jambe, proxy='membre'))
        p.forme(E('pied' + cote, 'foot' + cote, an + v(0, -0.006, 0.045), v(0.05, 0.034, 0.095), couleur=K['pink'], proxy='corps'))
        p.forme(E('talon' + cote, 'foot' + cote, an + v(0, 0, -0.008), v(0.038, 0.034, 0.04), couleur=K['pink']))

    # La tête ----------------------------------------------------------------------------------
    OEIL = {s: NECK + v(s * 0.07, 0.175, 0.125) for s in (1, -1)}

    def paint_head(P):
        col = np.tile(K['fur'], (len(P), 1))
        q = P - NECK
        col[(q[:, 2] > r(0.07)) & (q[:, 1] < r(0.13))] = K['cream']     # le clair du museau et des joues
        for s in (1, -1):
            if not souris:                                               # les cernes du loir, en masque autour des yeux
                c = OEIL[s] + v(s * 0.004, -0.002, 0.03)
                col[(q[:, 2] > r(0.04)) & ellipse(P, c, Ry(s * 0.35), r(0.062), r(0.05), r(0.06))] = K['cerne']
            col[(q[:, 2] > r(0.05)) & ellipse(P, NECK + v(s * 0.118, 0.1, 0.105), Ry(s * 0.9), r(0.026), r(0.018), r(0.03))] = K['pink']
        return col

    # Le museau : pointu et long pour la souris, court et rond pour le loir.
    if souris:
        MUSC, MUSR, TRUFFE, TRUFFER = v(0, 0.085, 0.15), v(0.085, 0.065, 0.11), v(0, 0.095, 0.262), v(0.026, 0.022, 0.02)
    else:
        MUSC, MUSR, TRUFFE, TRUFFER = v(0, 0.085, 0.13), v(0.1, 0.07, 0.09), v(0, 0.1, 0.218), v(0.026, 0.02, 0.018)
    BOUT = MUSC[2] + MUSR[2]

    def paint_muzzle(P):
        col = np.tile(K['cream'], (len(P), 1))
        q = P - NECK
        devant = q[:, 2] > BOUT - r(0.07)
        trait = np.zeros(len(P), bool)
        for s in (1, -1):                       # le sourire : deux arcs larges sous la truffe
            dx, dy = q[:, 0] - s * r(0.022), q[:, 1] - r(0.074)
            trait |= (dy < r(0.006)) & (np.abs(np.hypot(dx, dy) - r(0.022)) < r(0.0034))
        trait |= (np.abs(q[:, 0]) < r(0.003)) & (q[:, 1] > r(0.07)) & (q[:, 1] < r(0.09))
        col[devant & trait] = K['ink']
        return col
    T_ = 'tete'
    p.forme(E('tete', 'head', HEADC, HEADR, paint=paint_head, proxy='corps'), T_)
    p.forme(E('museau', 'head', NECK + MUSC, MUSR, paint=paint_muzzle, proxy='corps'), T_)
    p.forme(E('truffe', 'head', NECK + TRUFFE, TRUFFER, couleur=K['nose']), T_)
    p.machoire(NECK + v(0, 0.045, 0.08), NECK + v(0, 0.035, 0.2), 0.34,
               [E('machoire', 'jaw', NECK + v(0, 0.038, 0.14), v(0.052, 0.022, 0.06), paint=paint_muzzle, proxy='corps', partie='head')])
    yeux = {}
    for cote, s in SIDES:
        bc = NECK + v(s * 0.07, 0.25, 0.118)
        BR = Ry(s * 0.34) @ Rz(-s * 0.2)         # le bout intérieur plus haut : un air gentil
        p.os('brow' + cote, bc - BR @ v(0, 0, 0.022), bc + BR @ v(0, 0, 0.016), 'head')
        for j, (rx, ry, rz, x, y, z) in enumerate([(0.022, 0.01, 0.012, -s * 0.014, 0, 0.002), (0.019, 0.009, 0.011, s * 0.014, 0.001, -0.002)]):
            p.forme(E(f'sourcil{j}{cote}', 'brow' + cote, bc + BR @ v(x, y, z), v(rx, ry, rz), R=BR, couleur=K['furDark'], sig=0.003), T_)
        # Les oreilles : grandes et rondes, plantées haut (souris) ; moyennes, sur les côtés (loir).
        if souris:
            ec, er, ER = NECK + v(s * 0.15, 0.29, -0.03), v(0.085, 0.08, 0.02), euler(0.1, s * 0.3, -s * 0.5)
        else:
            ec, er, ER = NECK + v(s * 0.15, 0.25, -0.03), v(0.05, 0.048, 0.02), euler(0, s * 0.3, -s * 0.8)
        p.os('ear' + cote, ec - ER @ v(0, 0.03, 0), ec + ER @ v(0, 0.04, 0), 'head')
        p.forme(E('oreille' + cote, 'ear' + cote, ec, er, R=ER, couleur=K['fur'], proxy='corps', partie='head'), T_)
        p.forme(E('oreilleRose' + cote, 'ear' + cote, ec + ER @ v(0, -0.004, 0.012), er * np.array([0.68, 0.68, 0.6]), R=ER, couleur=K['earIn']), T_)
        # Les yeux : grands et brillants ; le loir garde les paupières à demi baissées.
        EYE_R = euler(-0.04, s * 0.32, 0)
        o = p.oeil(cote, s, OEIL[s], EYE_R, (HEADC, HEADR), rayon=r(0.05), visible=r(0.041), iris=(r(0.02), r(-0.002)),
                   couleurs=dict(blanc=K['eye'], iris=K['iris'], irisClair=K['irisLight'], pupille=K['pupil']),
                   paupiere=dict(couleur=K['cerne'] if not souris else K['fur'], repos=r(0.043) if souris else r(0.024), ferme=r(0.048)))
        yeux.update({'sommet' + cote: o['Cc'] + o['RHO'] * 1.03 * EYE_R[:, 2], 'regard' + cote: EYE_R[:, 2], 'haut' + cote: EYE_R[:, 1], 'rayon' + cote: r(0.041)})
    p.sourcils(haut=r(0.012), penche=0.35)

    # Les moustaches : de fins traits sombres, assemblés (trop fins pour la fusion).
    p.morceau('moustaches', tris=600, mode='assemble', planche=1, lisse=False, plusieurs=True)
    for cote, s in SIDES:
        for i, (x, y, dy) in enumerate([(0.035, 0.1, 0.025), (0.045, 0.09, 0.0), (0.04, 0.08, -0.025)]):
            a = NECK + v(s * x, y, BOUT / k - 0.045)
            b = NECK + v(s * (x + 0.12), y + dy, BOUT / k - 0.07)
            p.forme(C(f'moustache{i}{cote}', 'head', a, b, r(0.0022), r(0.0011), couleur=K['furDark']), 'moustaches')

    # Ce qu'il porte sur la tête : un morceau à part -----------------------------------------------
    if chapeau == 'noeud':
        p.morceau('chapeau', tris=900, planche=1)
        NC = HEADC + v(0.02, 0.16, 0.03)
        NR = euler(0.3, 0, 0.25)
        p.forme(E('noeudC', 'head', NC, v(0.022, 0.02, 0.018), R=NR, couleur=K['chapeauDeep']), 'chapeau')
        for s in (1, -1):
            p.forme(E('noeud' + str(s), 'head', NC + NR @ v(s * 0.045, 0.004, 0), v(0.045, 0.03, 0.016), R=NR @ Rz(s * 0.25), couleur=K['chapeau']), 'chapeau')
    elif chapeau == 'casquette':
        p.morceau('chapeau', tris=1100, planche=1)
        CC = HEADC + v(0, 0.12, 0.0)
        CR = euler(-0.12, 0, 0)
        p.forme(E('calotte', 'head', CC, v(0.135, 0.07, 0.14), R=CR, couleur=K['chapeau']), 'chapeau')
        p.forme(E('visiere', 'head', CC + CR @ v(0, -0.02, 0.15), v(0.1, 0.012, 0.07), R=CR, couleur=K['chapeauDeep']), 'chapeau')
        p.forme(E('bouton', 'head', CC + CR @ v(0, 0.07, 0), v(0.016, 0.01, 0.016), couleur=K['chapeauDeep']), 'chapeau')
    elif chapeau == 'bonnet_nuit':
        p.morceau('chapeau', tris=1400, planche=1)
        BC = HEADC + v(0, 0.115, -0.02)
        BRt = euler(-0.25, 0, 0)

        def rayé(P):
            col = np.tile(K['chapeau'], (len(P), 1))
            col[((P[:, 1] + P[:, 2]) / r(0.035)) % 1.0 < 0.45] = K['chapeauDeep']
            return col
        p.forme(E('bonnet', 'head', BC, v(0.14, 0.075, 0.14), R=BRt, paint=rayé), 'chapeau')
        a = BC + v(0, 0.05, -0.02)
        b = a + v(0.0, 0.07, -0.1)
        c = b + v(0.06, -0.06, -0.06)
        p.forme(C('pointe1', 'head', a, b, r(0.075), r(0.04), paint=rayé), 'chapeau')
        p.forme(C('pointe2', 'head', b, c, r(0.04), r(0.018), paint=rayé), 'chapeau')
        p.forme(E('pompon', 'head', c, v(0.028, 0.028, 0.028), couleur=K['col']), 'chapeau')
    elif chapeau == 'fleur':
        p.morceau('chapeau', tris=900, planche=1)
        FC = NECK + v(-0.11, 0.3, 0.04)
        FR = euler(0.5, -0.4, 0.3)
        for i in range(5):
            a = i * 2 * np.pi / 5
            p.forme(E(f'petale{i}', 'head', FC + FR @ v(0.025 * np.cos(a), 0.025 * np.sin(a), 0), v(0.02, 0.02, 0.009), R=FR, couleur=K['chapeau']), 'chapeau')
        p.forme(E('coeur', 'head', FC + FR @ v(0, 0, 0.006), v(0.014, 0.014, 0.01), R=FR, couleur=K['chapeauDeep']), 'chapeau')

    # Les retouches de forme et les expressions ---------------------------------------------------
    coin = lambda s: NECK + v(s * 0.04, 0.072, BOUT / k - 0.035)
    p.retouche('sourire', [(coin(s), r(0.032), v(s * 0.004, 0.013, 0)) for s in (1, -1)])
    p.retouche('moue', [(coin(s), r(0.03), v(-s * 0.002, -0.009, 0)) for s in (1, -1)])
    p.expression('neutre', retouches=dict(sourire=0.6))       # un air gentil au repos
    p.expression('content', retouches=dict(sourire=1.0), sourcils=(0.5, 0.0), paupieres=0.1 if souris else 0.0)
    p.expression('surpris', sourcils=(1.0, 0.0), paupieres=-0.5 if souris else -1.0, machoire=0.55)
    p.expression('triste', retouches=dict(moue=1.0), sourcils=(0.3, 0.8), paupieres=0.25)
    p.expression('fache', retouches=dict(moue=0.5), sourcils=(-0.7, -0.9), paupieres=0.15)
    p.expression('endormi', sourcils=(-0.3, 0.2), paupieres=0.85)

    # Où poser des pièces, jusqu'où tournent les articulations -------------------------------------
    p.ancre('tete', 'head', centre=HEADC, rayons=HEADR, evite=['tete', 'oreilleL', 'oreilleR'])
    p.ancre('cou', 'chest', centre=WAIST + v(0, 0.19, 0.004), rayon=r(0.08))
    p.ancre('corps', 'chest', centre=CHESTC, rayons=CHESTR)
    p.ancre('yeux', 'head', **yeux)
    p.ancre('dos', 'chest', centre=CHESTC - Zf * CHESTR[2], normale=-Zf, rayons=CHESTR)
    pieds = {}
    for cote, s in SIDES:
        m = M[cote]
        pied, jambe_ = p.part('pied' + cote), p.part('jambe' + cote)
        pieds.update({'centre' + cote: pied.c, 'rayons' + cote: pied.r, 'cheville' + cote: m['an'], 'genou' + cote: m['kn'], 'jambe' + cote: [jambe_.ra, jambe_.rb]})
    p.ancre('pieds', 'foot', **pieds)
    p.amplitude('head', Xl, -0.3, 0.5)
    p.amplitude('head', Yu, -0.7, 0.7)
    p.amplitude('chest', Xl, -0.1, 0.3)
    for cote, s in SIDES:
        p.amplitude('foreArm' + cote, p.info['bras'][cote]['charniere'], 0.0, 1.9)
        p.amplitude('upperArm' + cote, Zf, -s * 0.5, s * 1.6)
        p.amplitude('upperArm' + cote, Xl, -1.5, 0.6)
        p.amplitude('hand' + cote, p.info['bras'][cote]['charniere'], -0.7, 0.7)
    p.cou = dict(lacet=0.7, haut=0.3, bas=0.5)
    p.aisance.update(penche_bassin=0.7, pencher_bras=0.55)   # grandes mains, jambes courtes : penché, la main passe devant la cuisse
    p.parole['rythme'] = 1.15 if souris else 0.8          # la souris parle vite, le loir lentement
    p.pieces = []                                        # tenue peinte, chapeau fait partie de lui
    return p

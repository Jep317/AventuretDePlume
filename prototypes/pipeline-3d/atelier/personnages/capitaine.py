# Le Capitaine Écaille, la vieille tortue du bout du quai : sa description pour la fabrique.
# Partie de ondine.py (mammifère debout) : c'est la première tortue, d'où une carapace dans le dos
# (une forme du corps, surveillée comme le reste) et un plastron clair devant. Jérémie a dit : âgée,
# casquette de marin, lente. Look proposé (à valider) : peau vert sauge, carapace brune à écailles
# peintes, plastron crème, gros sourcils blancs de vieux marin, des taches de l'âge sur le crâne, pas
# d'oreilles, casquette de capitaine bleu marine à visière noire et ancre dorée (morceau à part).
# Il parle lentement : p.parole['rythme'].
import math
from types import SimpleNamespace

import numpy as np

from fabrique.base import SIDES, C, E, Rx, Ry, Rz, V, Xl, Yu, Zf, ellipse, euler
from fabrique.ouvrage import Personnage
from personnages.mascotte import expressions_vraies
from personnages.regards import volets

MAIN = dict(xs=[-0.031, 0, 0.031], y=0.072, len=[0.032, 0.028], r=0.0125, open=[0.1, 0.08], closed=[1.0, 1.15], splay=0.2,
            thumb=dict(x=0.042, y=0.022, z=0.005, len=0.031))


def decrire(vrai=False):
    """vrai : le visage refait du 22/12 (vraie bouche, yeux rieurs, regard fâché) ; le modèle s'appelle alors capitainevrai."""
    p = Personnage('capitainevrai' if vrai else 'capitaine', 'Capitaine Écaille')
    K = p.couleurs(fur='#8FAE6E', furDark='#6F8C52', cream='#ECDDA8', clair='#B9CC98', creamDeep='#C9B67C', nose='#4A5A36', ecaille='#8C6A3C', ecailleClair='#B08A52',
                   ecailleBord='#5C4426', navy='#24365E', navyDeep='#18284A', visiere='#1C1C22', or_='#E2B23C', blanc='#F4F2EA', pink='#E7A59A', ink='#2D2A24',
                   eye='#FFFDF6', iris='#4A3A1C', irisLight='#7A6232', pupil='#120C08', bouche='#7A3333')
    M = p.bipede(cheville=0.04, hanche=(0.09, 0.04), cuisse=0.14, jambe=0.14, taille=0.14, cou=0.22, epaule=(0.165, 0.165), bras=0.17, avantbras=0.17,
                 main=0.08, ecart_bras=49.0, pied=(0, -0.01, 0.09))
    HIPS, WAIST, NECK = p.HIPS, p.WAIST, p.NECK
    HEADC, HEADR = NECK + V(0, 0.125, 0), V(0.17, 0.145, 0.158)

    # Le tronc : le plastron crème devant, la carapace brune dans le dos ---------------------------
    BELLYC, BELLYR = HIPS + V(0, 0.08, 0.008), V(0.18, 0.19, 0.155)
    CHESTC, CHESTR = WAIST + V(0, 0.1, 0.01), V(0.16, 0.16, 0.14)
    SHELLC, SHELLR = WAIST + V(0, 0.05, -0.1), V(0.235, 0.22, 0.13)

    def plastron(P):
        """Le ventre : crème devant, avec les lignes des plaques ; vert sur les côtés."""
        col = np.tile(K['fur'], (len(P), 1))
        devant = (P[:, 2] > 0.02) & (np.abs(P[:, 0]) < 0.14)
        col[devant] = K['cream']
        lignes = devant & ((np.abs(P[:, 0]) < 0.004) | (np.abs(((P[:, 1] - HIPS[1]) / 0.075) % 1 - 0.5) > 0.47))
        col[lignes] = K['creamDeep']
        return col

    def carapace(P):
        """Des plaques à six côtés (des cellules autour de centres en quinconce), le bord foncé."""
        q = (P - SHELLC) / SHELLR
        lon, lat = np.arctan2(q[:, 0], -q[:, 2]), np.arcsin(np.clip(q[:, 1] / np.maximum(np.linalg.norm(q, axis=1), 1e-6), -1, 1))
        u, v = lon / 0.55, lat / 0.42
        r = np.round(v)
        uu = u - 0.5 * (r % 2)
        du, dv = uu - np.round(uu), v - r
        d = np.maximum(np.abs(du) * 1.0 + np.abs(dv) * 0.5, np.abs(dv))
        col = np.where((d < 0.36)[:, None], K['ecailleClair'], K['ecaille'])
        col[d > 0.44] = K['ecailleBord']
        col[q[:, 2] > 0.35] = K['fur']                             # là où le dos touche le corps, la peau
        return col
    p.forme(E('ventre', 'hips', BELLYC, BELLYR, paint=plastron, proxy='corps'))
    p.forme(E('buste', 'chest', CHESTC, CHESTR, paint=plastron, proxy='corps'))
    p.forme(E('carapace', 'chest', SHELLC, SHELLR, paint=carapace, proxy='corps'))
    # La queue : courte et pointue, sous la carapace.
    TAIL0 = HIPS + V(0, -0.07, -0.11)
    TD = np.array([0.0, -0.5, -0.87])
    p.os('tail', TAIL0, TAIL0 + TD * 0.12, 'hips')
    p.forme(C('queue', 'tail', TAIL0, TAIL0 + TD * 0.11, 0.04, 0.012, couleur=K['fur'], proxy='corps', partie='hips'))

    # Les bras (manches rayées jusqu'au poignet) et les jambes (pantalon, pattes brunes) ---------------
    for nom, s in SIDES:
        m = M[nom]
        d, sh, el, wr = m['d'], m['sh'], m['el'], m['wr']
        p.forme(C('bras' + nom, 'upperArm' + nom, sh, el, 0.056, 0.05, couleur=K['fur'], proxy='membre'))
        p.forme(C('avantbras' + nom, 'foreArm' + nom, el, wr - 0.025 * d, 0.05, 0.044, couleur=K['fur'], proxy='membre'))
        p.main(nom, MAIN, paume=dict(r=(0.043, 0.042, 0.022), y=0.04, couleur=K['furDark']), doigts=dict(couleur=K['furDark']), centre=0.048, demi=0.022)

        hp, dl, kn, an = m['hp'], m['dl'], m['kn'], m['an']

        p.forme(C('cuisse' + nom, 'thigh' + nom, hp, kn, 0.072, 0.064, couleur=K['fur'], proxy='membre'))
        p.forme(C('jambe' + nom, 'shin' + nom, kn, an - 0.025 * (an - kn) / np.linalg.norm(an - kn), 0.064, 0.058, couleur=K['fur'], proxy='membre'))
        p.forme(E('pied' + nom, 'foot' + nom, an + V(0, -0.006, 0.04), V(0.055, 0.036, 0.09), couleur=K['furDark'], proxy='corps'))
        p.forme(E('talon' + nom, 'foot' + nom, an + V(0, 0, -0.008), V(0.04, 0.036, 0.04), couleur=K['furDark']))

    # La tête : ronde, chauve, vert sauge, quelques taches de l'âge, un museau large et clair ----------
    def paint_head(P):
        col = np.tile(K['fur'], (len(P), 1))
        q = P - NECK
        col[(q[:, 2] > 0.06) & (q[:, 1] < 0.1)] = K['clair']        # le bas du visage, plus clair
        for (x, y, z, r) in [(0.05, 0.27, 0.02, 0.016), (-0.07, 0.25, -0.04, 0.013), (0.0, 0.28, -0.08, 0.018), (0.09, 0.22, -0.09, 0.012)]:
            col[np.linalg.norm(q - V(x, y, z), axis=1) < r] = K['furDark']     # les taches de l'âge, sur le crâne
        for s in (1, -1):                                        # le rose des joues
            col[(q[:, 2] > 0.05) & ellipse(P, NECK + V(s * 0.115, 0.1, 0.1), Ry(s * 0.9), 0.026, 0.018, 0.03)] = K['pink']
        return col

    def paint_muzzle(P):
        col = np.tile(K['clair'], (len(P), 1))
        q = P - NECK
        devant = q[:, 2] > 0.18
        trait = np.zeros(len(P), bool)
        for s in (1, -1) if not vrai else ():                    # le sourire, deux petits arcs sous la truffe
            dx, dy = q[:, 0] - s * 0.021, (q[:, 1] - 0.072) / 1.0
            trait |= (dy < 0.006) & (np.abs(np.hypot(dx, dy) - 0.021) < 0.0032)
        if vrai:                                                 # les narines : peintes (en bosses, elles bavaient sur la peau de la vraie bouche)
            for s in (1, -1):
                col[devant & (np.hypot((q[:, 0] - s * 0.018) / 1.35, q[:, 1] - 0.108) < 0.0085)] = K['nose']
        else:
            trait |= (np.abs(q[:, 0]) < 0.003) & (q[:, 1] > 0.068) & (q[:, 1] < 0.09)
        col[devant & trait] = K['ink']
        return col
    T_ = 'tete'
    p.forme(E('tete', 'head', HEADC, HEADR, paint=paint_head, proxy='corps'), T_)
    p.forme(E('museau', 'head', NECK + V(0, 0.08, 0.13), V(0.105, 0.068, 0.095), paint=paint_muzzle, proxy='corps'), T_)
    for s in (1, -1) if not vrai else ():                        # les narines : deux petites bosses foncées
        p.forme(E('narine' + ('L' if s > 0 else 'R'), 'head', NECK + V(s * 0.018, 0.105, 0.222), V(0.011, 0.008, 0.008), couleur=K['nose']), T_)
    if vrai:
        # Une vieille tortue n'a pas de dents : une langue seulement, et une grande bouche tranquille.
        p.forme(E('machoire', 'head', NECK + V(0, 0.036, 0.135), V(0.075, 0.03, 0.075), paint=paint_muzzle), T_)
        B = p.bouche(['tete', 'museau', 'machoire'], NECK + V(0, 0.045, 0.06), NECK + V(0, 0.055, 0.218), largeur=0.074, ouverture=0.42, parle=0.32, courbe=0.16,
                     profondeur=0.06, pointu=0.85, portee=0.6, retrait=0.003, arrondi=0.003, tris=14000, langue=dict(large=0.5, recul=0.02, hauteur=0.012),
                     couleurs=dict(bouche=K['bouche'] * 0.8, levre=K['ink']))
    else:
        p.machoire(NECK + V(0, 0.04, 0.08), NECK + V(0, 0.03, 0.2), 0.3,
                   [E('machoire', 'jaw', NECK + V(0, 0.034, 0.14), V(0.056, 0.024, 0.065), paint=paint_muzzle, proxy='corps', partie='head')])
    yeux = {}
    for nom, s in SIDES:
        # De gros sourcils blancs broussailleux : leur os les lève et les penche.
        bc = NECK + (V(s * 0.07, 0.224, 0.127) if vrai else V(s * 0.07, 0.218, 0.116))
        BR = Ry(s * 0.34) @ Rz(s * (-0.25 if vrai else 0.3))     # vrai : le bout intérieur plus haut, un air bon ; avant, c'était l'inverse
        p.os('brow' + nom, bc - BR @ V(0, 0, 0.022), bc + BR @ V(0, 0, 0.016), 'head')
        for j, (rx, ry, rz, x, y, z) in enumerate([(0.022, 0.014, 0.014, -s * 0.016, -0.002, 0.003), (0.024, 0.016, 0.015, s * 0.008, 0.003, 0), (0.018, 0.012, 0.012, s * 0.03, 0.0, -0.006)]):
            p.forme(E(f'sourcil{j}{nom}', 'brow' + nom, bc + BR @ V(x, y, z), V(rx, ry, rz), R=BR, couleur=K['blanc'], sig=0.003), T_)
        # Pas d'oreilles : leurs os restent (le même squelette pour tous), sans forme dessus.
        ec = NECK + V(s * 0.15, 0.2, -0.02)
        ER = euler(0, s * 0.35, -s * 0.95)
        p.os('ear' + nom, ec - ER @ V(0, 0.03, 0), ec + ER @ V(0, 0.04, 0), 'head')
        # Les yeux : ronds et sombres, bons, la paupière un peu tombante de l'âge.
        EYE_R = euler(-0.04, s * 0.32, 0)
        o = p.oeil(nom, s, NECK + (V(s * 0.068, 0.165, 0.131) if vrai else V(s * 0.066, 0.165, 0.118)), EYE_R, (HEADC, HEADR), rayon=0.048, visible=0.039, iris=(0.02, -0.002),
                   couleurs=dict(blanc=K['eye'], iris=K['iris'], irisClair=K['irisLight'], pupille=K['pupil']), paupiere=dict(couleur=K['furDark'], repos=0.043, ferme=0.05, **(volets(0.039, K['clair'], K['furDark'], K['furDark']) if vrai else {})))
        yeux.update({'sommet' + nom: o['Cc'] + o['RHO'] * 1.03 * EYE_R[:, 2], 'regard' + nom: EYE_R[:, 2], 'haut' + nom: EYE_R[:, 1], 'rayon' + nom: 0.039})
    p.sourcils(haut=0.012 if vrai else 0.007, penche=0.35)     # ils montent peu : la visière est juste au-dessus

    # La casquette de capitaine : bleu marine, bandeau plus foncé, visière noire, une ancre dorée
    # peinte devant. Un morceau à part, comme le béret d'Ondine.
    p.morceau('casquette', tris=1400, planche=1)
    CC, CR = (HEADC + V(0, 0.154, -0.02), Rx(-0.08)) if vrai else (HEADC + V(0, 0.148, -0.014), Rx(0.12))     # visage refait : un peu relevée, on voit ses sourcils

    def calotte(P):
        col = np.tile(K['navy'], (len(P), 1))
        q = (P - CC) @ CR
        col[q[:, 1] < -0.004] = K['navyDeep']                     # le bandeau
        devant = q[:, 2] > 0.09
        ancre = (np.abs(q[:, 0]) < 0.004) & (q[:, 1] > -0.012) & (q[:, 1] < 0.03)                 # la tige
        ancre |= (np.abs(q[:, 1] - 0.022) < 0.0035) & (np.abs(q[:, 0]) < 0.014)                  # la barre
        ancre |= (np.abs(np.hypot(q[:, 0], q[:, 1] + 0.002) - 0.016) < 0.0035) & (q[:, 1] < -0.004)   # le bas arrondi
        col[devant & ancre] = K['or_']
        return col
    p.forme(E('calotte', 'head', CC, V(0.155, 0.05, 0.15), R=CR, paint=calotte), 'casquette')
    p.forme(E('dessus', 'head', CC + CR @ V(0, 0.022, -0.005), V(0.17, 0.035, 0.165), R=CR, couleur=K['navy']), 'casquette')
    p.forme(E('visiere', 'head', CC + CR @ V(0, -0.036, 0.128), V(0.105, 0.01, 0.06), R=CR @ Rx(-0.3), couleur=K['visiere']), 'casquette')

    # Les retouches de forme et les expressions ------------------------------------------------
    if vrai:
        expressions_vraies(SimpleNamespace(p=p, joue=lambda s: NECK + V(s * 0.115, 0.1, 0.1)), B, 1.1)
    else:
        coin = lambda s: NECK + V(s * 0.038, 0.07, 0.205)
        p.retouche('sourire', [(coin(s), 0.032, V(s * 0.004, 0.013, 0)) for s in (1, -1)])
        p.retouche('moue', [(coin(s), 0.03, V(-s * 0.002, -0.009, 0)) for s in (1, -1)])
        p.expression('neutre', retouches=dict(sourire=0.5))       # un bon sourire de vieux marin
        p.expression('content', retouches=dict(sourire=1.0), sourcils=(0.5, 0.0), paupieres=0.1)
        p.expression('surpris', sourcils=(1.0, 0.0), paupieres=-0.5, machoire=0.55)
        p.expression('triste', retouches=dict(moue=1.0), sourcils=(0.3, 0.8), paupieres=0.25)
        p.expression('fache', retouches=dict(moue=0.5), sourcils=(-0.7, -0.9), paupieres=0.15)
        p.expression('endormi', sourcils=(-0.3, 0.2), paupieres=0.85)

    # Où poser des pièces, jusqu'où tournent les articulations ----------------------------------
    p.ancre('tete', 'head', centre=HEADC, rayons=HEADR, evite=['tete'])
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
    p.aisance.update(penche_bassin=0.7)  # penché, le bassin recule moins
    p.parole['rythme'] = 0.7             # âgé et lent : ses syllabes vont lentement
    p.pieces = []                        # pas de vestiaire pour lui : sa casquette fait partie de lui
    p.gestes = list(getattr(p, 'gestes', ())) + ['somnoler']   # gags sans paroles (mouvements.py, gags() ; src/gags.ts)
    return p

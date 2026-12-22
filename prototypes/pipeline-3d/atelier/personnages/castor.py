# La base commune « castor » : Firmin et ses deux aides, à la hutte et au barrage (le pont du moulin).
# Partie de rongeur.py (même squelette, mêmes mains, même grain de matière), mais un corps de nageur :
# trapu, une tête large et ronde, un museau court et plat, une grosse truffe, deux grandes dents
# orange, de petites oreilles rondes, le ventre clair, la queue plate en palette (écailles peintes),
# de grands pieds palmés. Ce fichier n'est pas un personnage : firmin.py, brindille.py, copeau.py
# l'appellent avec leurs variantes (pelage, tenue peinte, ce qu'ils portent).
#
#   tenue   genre 'gilet' (ouvert sur le ventre, poches, ceinture à outils) | 'bretelles' (le poil,
#           deux bretelles, un short) | 'pull' (tricot rayé) ; foulard=True : un foulard noué au cou
#   porte   'crayon' (à l'oreille), 'tube' (le rouleau de plan dans son étui, sur le dos), 'bonnet'
#           (morceaux à part, non surveillés)
# Ils nagent : p.nage = True ajoute nager, plonger et le coup de queue (mouvements.py).
import numpy as np

from fabrique.base import SIDES, C, Cy, E, Ry, V, Xl, Yu, Zf, ellipse, euler, piqure, poil_sur, trame_sur, tricot_sur, unit
from fabrique.ouvrage import Personnage
from fabrique.visage import expressions_museau


def castor(ident, nom, *, couleurs, tenue, porte=(), k=0.9, parole=1.0, vrai=True, essai=False):
    """vrai : une vraie bouche (fabrique/bouche.py) au lieu du trait peint ; avec essai, le modèle s'appelle <ident>vrai."""
    def v(x, y, z):
        return V(x, y, z) * k

    def r(x):
        return x * k

    km = max(k, 0.92)                    # la main ne descend pas sous 0,92 fois celle d'Ondine (pouce, Carnet)
    MAIN = dict(xs=[km * -0.031, 0, km * 0.031], y=km * 0.072, len=[km * 0.032, km * 0.028], r=km * 0.0135, open=[0.1, 0.08], closed=[1.0, 1.15], splay=0.2,
                thumb=dict(x=km * 0.042, y=km * 0.022, z=km * 0.005, len=km * 0.031))

    p = Personnage(ident + ('vrai' if essai else ''), nom)
    base = dict(fur='#7A4B2A', furDark='#553219', ventre='#C49A6C', museau='#B88B62', nose='#231915', patte='#3B2A22', griffe='#BDB0A0',
                queue='#45372F', queueClair='#6A584C', dent='#E9962F', dentClair='#F6C46A', pink='#D9907A', ink='#2D2330',
                eye='#FFFDF6', iris='#3A2414', irisLight='#6A4426', pupil='#0E0805', bouche='#6A2E2A',
                habit='#D9A53A', habitDeep='#B5842A', motif='#FFFFFF', short='#6B5A48', foulard='#D2443C', foulardDeep='#A8302A',
                cuir='#7A4E2E', cuirDeep='#5A361E', boucle='#D8B24A', couture='#FFF1D6', bouton='#8A5A30',
                crayon='#F2C230', gomme='#E98A9A', bois='#E9C9A0', mine='#3A3A3A', ferrure='#B8B8B0',
                etui='#3E6B4A', etuiDeep='#2C5036', plan='#CFE3F2', bonnet='#3F7A5A', bonnetDeep='#2E5E44')
    base.update(couleurs)
    K = p.couleurs(**base)
    M = p.bipede(cheville=r(0.04), hanche=(r(0.085), r(0.04)), cuisse=r(0.14), jambe=r(0.13), taille=r(0.14), cou=r(0.21), epaule=(r(0.155), r(0.16)),
                 bras=r(0.16), avantbras=r(0.16), main=r(0.08), ecart_bras=50.0, pied=(0, r(-0.01), r(0.1)))
    HIPS, WAIST, NECK = p.HIPS, p.WAIST, p.NECK
    HEADC, HEADR = NECK + v(0, 0.13, 0), v(0.17, 0.152, 0.158)

    BELLYC, BELLYR = HIPS + v(0, 0.075, 0.01), v(0.178, 0.18, 0.165)
    CHESTC, CHESTR = WAIST + v(0, 0.095, 0), v(0.152, 0.155, 0.14)
    TAILLE_Y = HIPS[1] + r(0.05)
    COL_Y = NECK[1] - r(0.04)
    PAS_POIL = r(0.0034)

    def fourrure(P, col, masque=None, axe=None, force=0.24):
        return poil_sur(col, P, masque, pas=PAS_POIL, long=4.5, force=force, axe=axe)

    def peau(P, col, masque=None):
        """La peau noire des pattes : un grain fin, comme du cuir."""
        return poil_sur(col, P, masque, pas=r(0.0016), long=1.0, force=0.1)

    def coudre(col, m):
        col[m] = K['couture']
        return col

    def ventre_clair(P):
        """Le devant clair du corps (ventre, poitrine), avec une lisière fondue."""
        q = P[:, 2] - np.abs(P[:, 0]) * 0.55
        return q > r(0.07), (q > r(0.055)) & (q <= r(0.07))

    def poil(P):
        n = len(P)
        col = np.tile(K['fur'], (n, 1))
        clair, bord = ventre_clair(P)
        col[clair] = K['ventre']
        col[bord] = (np.asarray(K['fur']) + np.asarray(K['ventre'])) / 2
        return col

    def habit(P, corps=True):
        genre = tenue['genre']
        n = len(P)
        col = poil(P)
        nu = np.ones(n, bool)                                 # là où l'on voit le poil
        devant = P[:, 2] > 0
        long_ = P[:, 0] + P[:, 2]
        if genre == 'gilet':
            # un gilet de travail ouvert devant (on voit le ventre clair), deux poches cousues, une ceinture à outils
            ouvert = devant & (np.abs(P[:, 0]) < r(0.05) + (P[:, 1] - TAILLE_Y) * 0.12) & (P[:, 1] > TAILLE_Y - r(0.01))
            g = (P[:, 1] > TAILLE_Y - r(0.01)) & ~ouvert
            col[g] = K['habit']
            col = trame_sur(col, P, g, pas=r(0.0022), force=0.1, serge=True)
            bordg = g & devant & (np.abs(np.abs(P[:, 0]) - (r(0.05) + (P[:, 1] - TAILLE_Y) * 0.12)) < r(0.006))
            col[bordg] = K['habitDeep']
            col = coudre(col, g & devant & piqure(np.abs(P[:, 0]) - (r(0.062) + (P[:, 1] - TAILLE_Y) * 0.12), P[:, 1], r(0.001)))
            if corps:
                for s in (1, -1):                              # deux poches de poitrine, rabat et bouton
                    q = P - (WAIST + v(s * 0.085, 0.07, 0.12))
                    poche = devant & (np.abs(q[:, 0]) < r(0.03)) & (q[:, 1] > -r(0.032)) & (q[:, 1] < r(0.018))
                    col[poche] = np.asarray(K['habit']) * 0.92
                    rabat = devant & (np.abs(q[:, 0]) < r(0.032)) & (q[:, 1] >= r(0.006)) & (q[:, 1] < r(0.022))
                    col[rabat] = K['habitDeep']
                    col = coudre(col, devant & (np.abs(q[:, 0]) < r(0.03)) & (q[:, 1] > -r(0.032)) & (q[:, 1] < r(0.006))
                                 & (piqure(np.abs(q[:, 0]) - r(0.026), q[:, 1], r(0.0009), r(0.004)) | piqure(q[:, 1] + r(0.028), q[:, 0], r(0.0009), r(0.004))))
                    col[devant & (np.hypot(q[:, 0], q[:, 1] - r(0.01)) < r(0.006))] = K['bouton']
            nu = ~g
            # la ceinture à outils : cuir, boucle dorée, un mètre pliant et un petit marteau peints sur le côté
            ceint = np.abs(P[:, 1] - TAILLE_Y + r(0.005)) < r(0.016)
            col[ceint] = K['cuir']
            col = coudre(col, ceint & piqure(np.abs(P[:, 1] - TAILLE_Y + r(0.005)) - r(0.012), long_, r(0.0008), r(0.004)))
            bq = devant & (np.abs(P[:, 0]) < r(0.022)) & (np.abs(P[:, 1] - TAILLE_Y + r(0.005)) < r(0.019))
            col[bq] = K['boucle']
            col[bq & (np.abs(P[:, 0]) < r(0.012)) & (np.abs(P[:, 1] - TAILLE_Y + r(0.005)) < r(0.009))] = K['cuirDeep']
            nu &= ~ceint
            if corps:
                q = P - (HIPS + v(-0.12, 0.02, 0.09))          # la sacoche à clous du côté droit
                sac = (q[:, 0] < r(0.03)) & (q[:, 0] > -r(0.04)) & (q[:, 1] < r(0.0)) & (q[:, 1] > -r(0.055)) & devant
                col[sac] = K['cuirDeep']
                col = coudre(col, sac & piqure(q[:, 1] + r(0.006), q[:, 0], r(0.0009), r(0.004)))
                q = P - (HIPS + v(0.12, 0.0, 0.09))            # le mètre pliant jaune, gradué
                metre = (np.abs(q[:, 0]) < r(0.012)) & (q[:, 1] < r(0.0)) & (q[:, 1] > -r(0.06)) & devant
                col[metre] = K['crayon']
                col[metre & ((q[:, 1] / r(0.006)) % 1.0 < 0.18)] = K['ink']
                nu &= ~(sac | metre)
        elif genre == 'bretelles':
            # le poil nu, deux bretelles qui se croisent dans le dos, un short de toile
            bas = P[:, 1] < TAILLE_Y + r(0.02)
            col[bas] = K['short']
            col = trame_sur(col, P, bas, pas=r(0.002), force=0.1)
            col = coudre(col, piqure(P[:, 1] - TAILLE_Y - r(0.012), long_, r(0.001)))
            bret = np.zeros(n, bool)
            for s in (1, -1):
                x = np.where(devant, s * r(0.06), s * r(0.05) - (P[:, 1] - TAILLE_Y) * s * 0.35)
                bret |= (~bas) & (np.abs(P[:, 0] - x) < r(0.014))
                if corps:
                    db = np.hypot(P[:, 0] - s * r(0.06), P[:, 1] - TAILLE_Y - r(0.03))
                    col[devant & (db < r(0.009))] = K['boucle']
            col[bret] = K['habit']
            col = trame_sur(col, P, bret, pas=r(0.0016), force=0.08)
            nu = ~(bas | bret)
        elif genre == 'pull':
            pull = np.ones(n, bool)
            col[pull] = K['habit']
            col[pull & ((P[:, 1] / r(0.04)) % 1.0 < 0.35)] = K['motif']
            col = tricot_sur(col, P, pull, pas=r(0.0065), force=0.18)
            cote_ = np.abs(P[:, 1] - TAILLE_Y) < r(0.014)
            col[cote_] = K['habitDeep']
            col[cote_] *= (1 + 0.12 * np.sin(long_ / r(0.004) * np.pi))[cote_][:, None]
            haut = P[:, 1] < TAILLE_Y - r(0.014)               # sous le pull, le poil
            col[haut] = poil(P)[haut]
            nu = haut.copy()
        if corps and tenue.get('foulard'):                      # un foulard noué, sa pointe sur la poitrine
            bande = P[:, 1] > COL_Y
            q = P - (WAIST + v(0, 0.19, 0))
            pointe = devant & (q[:, 1] < 0) & (q[:, 1] > -r(0.075)) & (np.abs(q[:, 0]) < r(0.05) * (1 + q[:, 1] / r(0.075)))
            f = bande | pointe
            col[f] = K['foulard']
            pois = f & (np.hypot(((P[:, 0] + P[:, 2]) / r(0.02)) % 1.0 - 0.5, (P[:, 1] / r(0.02)) % 1.0 - 0.5) < 0.18)
            col[pois] = K['motif']
            col = trame_sur(col, P, f, pas=r(0.0015), force=0.06)
            nu &= ~f
        return fourrure(P, col, nu)

    p.forme(E('ventre', 'hips', BELLYC, BELLYR, paint=habit, proxy='corps'))
    p.forme(E('buste', 'chest', CHESTC, CHESTR, paint=habit, proxy='corps'))

    # La queue plate : une courte racine de poil, puis la palette écaillée, presque à plat derrière lui -----
    TAIL0 = HIPS + v(0, -0.05, -0.13)
    TD = unit(np.array([0.0, -0.6, -0.8]))
    p.os('tail', TAIL0, TAIL0 + TD * r(0.34), 'hips')
    a1 = TAIL0 + TD * r(0.1)
    PD = unit(np.array([0.0, -0.3, -0.95]))                        # la palette, plus à plat
    NQ = unit(np.cross(PD, np.array([1.0, 0, 0])))                  # sa face
    RQ = np.column_stack([np.array([1.0, 0, 0]), NQ, PD])
    PC = a1 + PD * r(0.13)

    def racine(P):
        return fourrure(P, np.tile(K['fur'], (len(P), 1)), axe=TD)

    def palette(P):
        q = (P - PC) @ RQ
        u, w = q[:, 0] / r(0.016), q[:, 2] / r(0.016)
        x, y = (u + w) % 1.0, (u - w) % 1.0                         # des écailles en losanges
        col = np.tile(K['queue'], (len(P), 1))
        bordure = (np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y)) < 0.09)
        col[bordure] *= 0.72
        col[~bordure & (np.hypot(x - 0.5, y - 0.6) < 0.22)] = K['queueClair']
        col[q[:, 2] < -r(0.085)] = col[q[:, 2] < -r(0.085)] * 0.5 + np.asarray(K['fur']) * 0.5      # là où naît le poil
        return peau(P, col)
    p.forme(C('queue', 'tail', TAIL0, a1, r(0.06), r(0.045), paint=racine, proxy='corps', partie='hips'))
    p.forme(E('palette', 'tail', PC, v(0.088, 0.022, 0.125), R=RQ, paint=palette, proxy='corps', partie='hips'))

    # Les bras et les jambes ----------------------------------------------------------------------
    for cote, s in SIDES:
        m = M[cote]
        d, sh, el, wr = m['d'], m['sh'], m['el'], m['wr']

        def manche(P, sh=sh, d=d):
            t = (P - sh) @ d
            g = tenue['genre']
            col = habit(P, corps=False) if g == 'pull' else np.tile(K['fur'], (len(P), 1))
            if g == 'pull':
                poignet = (t > r(0.24)) & (t <= r(0.27))
                col[poignet] = K['habitDeep']
                col[t > r(0.27)] = K['fur']
                return fourrure(P, col, t > r(0.27), axe=d)
            if g == 'gilet':                                        # l'emmanchure du gilet, cousue
                emm = t < r(0.035)
                col[emm] = K['habit']
                col = coudre(col, piqure(t - r(0.03), P[:, 0] + P[:, 1], r(0.0009), r(0.004)))
                return fourrure(P, col, ~emm, axe=d)
            return fourrure(P, col, axe=d)
        p.forme(C('bras' + cote, 'upperArm' + cote, sh, el, r(0.054), r(0.047), paint=manche, proxy='membre'))
        p.forme(C('avantbras' + cote, 'foreArm' + cote, el, wr - r(0.025) * d, r(0.047), r(0.041), paint=manche, proxy='membre'))

        def paume(wr_, HF):
            """La patte noire : coussinets, griffes claires au bout des doigts, pli du poignet."""
            def f(P):
                col = np.tile(K['patte'], (len(P), 1))
                q = (P - wr_) @ HF
                col[(q[:, 2] > km * 0.004) & (np.hypot(q[:, 0] / (km * 0.022), (q[:, 1] - km * 0.042) / (km * 0.018)) < 1)] *= 0.75
                col[np.abs(q[:, 1] - km * 0.012) < km * 0.0015] *= 0.7
                return peau(P, col)
            return f

        def doigt(P):
            return peau(P, np.tile(K['patte'], (len(P), 1)))
        p.main(cote, MAIN, paume=dict(r=(km * 0.043, km * 0.042, km * 0.022), y=km * 0.04, paint=paume),
               doigts=dict(couleur=K['patte'], bout=K['griffe'], paint=doigt), centre=km * 0.048, demi=km * 0.022)

        hp, dl, kn, an = m['hp'], m['dl'], m['kn'], m['an']

        def jambe(P, hp=hp, dl=dl):
            col = np.tile(K['fur'], (len(P), 1))
            t = (P - hp) @ dl
            g = tenue['genre']
            if g == 'bretelles':                                    # le short s'arrête à mi-cuisse, revers cousu
                habille = t < r(0.09)
                col[habille] = K['short']
                col = trame_sur(col, P, habille, pas=r(0.002), force=0.1)
                col = coudre(col, habille & piqure(t - r(0.08), P[:, 0] + P[:, 2], r(0.0009), r(0.004)))
            else:
                habille = np.zeros(len(P), bool)
            return fourrure(P, col, ~habille, axe=dl)
        p.forme(C('cuisse' + cote, 'thigh' + cote, hp, kn, r(0.072), r(0.062), paint=jambe, proxy='membre'))
        p.forme(C('jambe' + cote, 'shin' + cote, kn, an - r(0.025) * (an - kn) / np.linalg.norm(an - kn), r(0.062), r(0.054), paint=jambe, proxy='membre'))

        def pied(P, an=an):
            """Le grand pied palmé : cinq orteils sombres, la palmure plus claire entre eux, des griffes."""
            col = np.tile(K['patte'], (len(P), 1))
            q = P - an
            avant = q[:, 2] > r(0.06)
            dessus = q[:, 1] > -r(0.015)
            for x in (-0.04, -0.02, 0.0, 0.02, 0.04):               # les orteils, la palmure entre eux
                col[avant & dessus & (np.abs(q[:, 0] - r(x)) < r(0.005))] *= 0.7
            pal = avant & dessus & (((q[:, 0] / r(0.02)) % 1.0 > 0.3) & ((q[:, 0] / r(0.02)) % 1.0 < 0.7))
            col[pal] = col[pal] * 0.6 + np.asarray(K['queueClair']) * 0.4
            col[q[:, 2] > r(0.15)] = K['griffe']
            return peau(P, col)
        p.forme(E('pied' + cote, 'foot' + cote, an + v(0, -0.008, 0.055), v(0.062, 0.032, 0.11), paint=pied, proxy='corps'))
        p.forme(E('talon' + cote, 'foot' + cote, an + v(0, 0, -0.008), v(0.04, 0.034, 0.042), paint=pied))

    # La tête : large et ronde, le museau court et plat, la grosse truffe, les dents ------------------
    OEIL = {s: NECK + v(s * 0.072, 0.17, 0.122) for s in (1, -1)}
    AXE_TETE = V(0, 0.35, -1.0)

    def paint_head(P):
        col = np.tile(K['fur'], (len(P), 1))
        q = P - NECK
        # le clair du museau et des joues, fondu sur les bords (pas de lisière carrée de profil)
        w = np.clip((q[:, 2] - r(0.06)) / r(0.035), 0, 1) * np.clip((r(0.13) - q[:, 1]) / r(0.03), 0, 1)
        col = col + (np.asarray(K['museau']) - col) * w[:, None]
        col[(q[:, 1] > r(0.24)) & (np.abs(q[:, 0]) < r(0.06))] *= 0.92
        col = fourrure(P, col, axe=AXE_TETE)
        for s in (1, -1):
            joue = (q[:, 2] > r(0.05)) & ellipse(P, NECK + v(s * 0.12, 0.095, 0.105), Ry(s * 0.9), r(0.026), r(0.018), r(0.03))
            col[joue] = col[joue] * 0.55 + np.asarray(K['pink']) * 0.45
        return col

    MUSC, MUSR, TRUFFE, TRUFFER = v(0, 0.085, 0.125), v(0.11, 0.072, 0.092), v(0, 0.108, 0.21), v(0.04, 0.026, 0.022)
    BOUT = MUSC[2] + MUSR[2]

    def paint_muzzle(P):
        col = np.tile(K['museau'], (len(P), 1))
        q = P - NECK
        devant = q[:, 2] > BOUT - r(0.07)
        trait = np.zeros(len(P), bool)
        for s in (1, -1) if not vrai else ():   # le sourire : deux arcs larges de part et d'autre des dents
            dx, dy = q[:, 0] - s * r(0.03), q[:, 1] - r(0.074)
            trait |= (dy < r(0.004)) & (np.abs(np.hypot(dx, dy) - r(0.024)) < r(0.0034)) & (np.abs(q[:, 0]) > r(0.016))
        trait |= (np.abs(q[:, 0]) < r(0.003)) & (q[:, 1] > r(0.06 if vrai else 0.08)) & (q[:, 1] < r(0.095))
        col = fourrure(P, col, axe=V(0, 0.2, -1.0), force=0.14)
        for s in (1, -1):
            for (x, y) in [(0.035, 0.1), (0.05, 0.092), (0.042, 0.082), (0.06, 0.1)]:
                col[devant & (np.hypot(q[:, 0] - s * r(x), q[:, 1] - r(y)) < r(0.003))] = K['furDark']
        col[devant & trait] = K['ink']
        return col

    def truffe(P):
        col = np.tile(K['nose'], (len(P), 1))
        q = P - (NECK + TRUFFE)
        col[q[:, 1] > TRUFFER[1] * 0.35] *= 1.25
        for s in (1, -1):
            col[(np.hypot(q[:, 0] - s * TRUFFER[0] * 0.4, q[:, 1] + TRUFFER[1] * 0.1) < TRUFFER[0] * 0.17) & (q[:, 2] > 0)] *= 0.4
        col[np.hypot(q[:, 0] + TRUFFER[0] * 0.3, q[:, 1] - TRUFFER[1] * 0.5) < TRUFFER[0] * 0.14] = 0.85
        return col

    def dents(P):
        col = np.tile(K['dent'], (len(P), 1))
        q = P - NECK
        col[q[:, 2] > BOUT - r(0.012)] = K['dentClair']
        col[np.abs(q[:, 0]) < r(0.0012)] = np.asarray(K['dent']) * 0.6          # la fente entre les deux
        return col
    T_ = 'tete'
    p.forme(E('tete', 'head', HEADC, HEADR, paint=paint_head, proxy='corps'), T_)
    p.forme(E('museau', 'head', NECK + MUSC, MUSR, paint=paint_muzzle, proxy='corps'), T_)
    for s in (1, -1):
        p.forme(E('babine' + ('L' if s > 0 else 'R'), 'head', NECK + v(s * 0.042, 0.078, 0.185), v(0.045, 0.034, 0.036), paint=paint_muzzle), T_)
    p.forme(E('truffe', 'head', NECK + TRUFFE, TRUFFER, paint=truffe), T_)
    if vrai:
        # Les deux grandes dents sont un morceau à part, planté dans la lèvre du haut : elles ne bougent pas quand la
        # bouche s'ouvre ou s'étire, la lèvre du bas passe derrière. Pas d'autres dents.
        p.forme(E('machoire', 'head', NECK + v(0, 0.036, 0.135), v(0.054, 0.022, 0.055), paint=paint_muzzle), T_)
        B = p.bouche(['tete', 'museau', 'babineL', 'babineR', 'machoire'], NECK + v(0, 0.045, 0.08), NECK + v(0, 0.054, 0.206), largeur=r(0.072), ouverture=0.42, parle=0.3,
                     courbe=0.16, profondeur=r(0.055), retrait=r(0.008), arrondi=0.003, pointu=0.75, pas=0.002, tris=14000, langue=dict(large=0.6, recul=r(0.02), hauteur=r(0.014)),
                     couleurs=dict(bouche=np.asarray(K['bouche']) * 0.8, levre=np.array([0.24, 0.14, 0.1])))
        p.morceau('dents', tris=700, planche=1, lisse=True)
        p.morceaux['dents']['voxel'] = 0.0016
        p.morceau('sourcils', tris=700, planche=1, plusieurs=True)      # à part : fondus dans la tête, ils la tirent en franges quand ils bougent
        p.morceaux['sourcils']['voxel'] = 0.0025
        for s in (1, -1):
            p.forme(C('dent' + ('L' if s > 0 else 'R'), 'head', NECK + v(s * 0.0112, 0.062, 0.2055), NECK + v(s * 0.0108, 0.029, 0.2065), r(0.0118), r(0.0112), plat=0.6, face=Zf, paint=dents), 'dents')
    else:
        # les deux grandes dents, sous la truffe, devant la mâchoire
        p.forme(E('dents', 'head', NECK + v(0, 0.04, 0.203), v(0.024, 0.03, 0.01), paint=dents), T_)
        p.machoire(NECK + v(0, 0.045, 0.08), NECK + v(0, 0.035, 0.19), 0.3,
                   [E('machoire', 'jaw', NECK + v(0, 0.036, 0.135), v(0.054, 0.022, 0.055), paint=paint_muzzle, proxy='corps', partie='head')])
    yeux = {}
    for cote, s in SIDES:
        bc = NECK + v(s * 0.072, 0.235, 0.106 if vrai else 0.118)
        BR = Ry(s * 0.34) @ euler(0, 0, -s * 0.2)                    # le bout intérieur plus haut : un air gentil
        p.os('brow' + cote, bc - BR @ v(0, 0, 0.022), bc + BR @ v(0, 0, 0.016), 'head')
        for j, (rx, ry, rz, x, y, z) in enumerate([(0.022, 0.01, 0.012, -s * 0.014, 0, 0.002), (0.019, 0.009, 0.011, s * 0.014, 0.001, -0.002)]):
            p.forme(E(f'sourcil{j}{cote}', 'brow' + cote, bc + BR @ v(x, y, z), v(rx, ry, rz * (2 if vrai else 1)), R=BR, couleur=K['furDark'], sig=0.003), 'sourcils' if vrai else T_)
        # Les oreilles : petites et rondes, plantées haut sur les côtés.
        ec, er, ER = NECK + v(s * 0.145, 0.24, -0.02), v(0.04, 0.038, 0.018), euler(0, s * 0.3, -s * 0.75)
        p.os('ear' + cote, ec - ER @ v(0, 0.03, 0), ec + ER @ v(0, 0.04, 0), 'head')

        def oreille(P, ER=ER):
            return fourrure(P, np.tile(K['furDark'], (len(P), 1)), axe=ER @ Yu, force=0.18)
        p.forme(E('oreille' + cote, 'ear' + cote, ec, er, R=ER, paint=oreille, proxy='corps', partie='head'), T_)
        p.forme(E('oreilleIn' + cote, 'ear' + cote, ec + ER @ v(0, -0.003, 0.01), er * np.array([0.6, 0.6, 0.6]), R=ER, couleur=K['patte']), T_)
        EYE_R = euler(-0.04, s * 0.33, 0)
        o = p.oeil(cote, s, OEIL[s], EYE_R, (HEADC, HEADR), rayon=r(0.044), visible=r(0.036), iris=(r(0.019), r(-0.002)),
                   couleurs=dict(blanc=K['eye'], iris=K['iris'], irisClair=K['irisLight'], pupille=K['pupil']),
                   paupiere=dict(couleur=K['fur'], repos=r(0.04), ferme=r(0.043),
                                 **(dict(bas=r(0.052), creux=0.5, couleurBas=K['fur'], bordBas=(np.asarray(K['furDark']), r(0.004)), fronce=(-0.1, 0.75), enrobe=1.9, recule=0.3) if vrai else {})))
        yeux.update({'sommet' + cote: o['Cc'] + o['RHO'] * 1.03 * EYE_R[:, 2], 'regard' + cote: EYE_R[:, 2], 'haut' + cote: EYE_R[:, 1], 'rayon' + cote: r(0.036)})
    p.sourcils(haut=r(0.012), penche=0.5 if vrai else 0.35)

    # Les moustaches : de fins traits sombres, assemblés (trop fins pour la fusion).
    p.morceau('moustaches', tris=600, mode='assemble', planche=1, lisse=False, plusieurs=True)
    for cote, s in SIDES:
        for i, (x, y, dy) in enumerate([(0.05, 0.1, 0.02), (0.058, 0.09, 0.0), (0.052, 0.082, -0.02)]):
            a = NECK + v(s * x, y, BOUT / k - 0.04)
            b = NECK + v(s * (x + 0.11), y + dy, BOUT / k - 0.065)
            p.forme(C(f'moustache{i}{cote}', 'head', a, b, r(0.0022), r(0.0011), couleur=K['furDark']), 'moustaches')

    # Ce qu'il porte : des morceaux à part, non surveillés --------------------------------------------
    if 'crayon' in porte:
        # le crayon de charpentier, coincé derrière l'oreille droite, la pointe vers l'avant
        p.morceau('crayon', tris=700, mode='assemble', planche=1, lisse=False, plusieurs=True)
        ec = NECK + v(-0.145, 0.24, -0.02)
        a = ec + v(-0.012, -0.012, -0.075)
        b = ec + v(0.03, 0.03, 0.075)
        dc = unit(b - a)
        p.forme(C('crayonCorps', 'head', a + dc * r(0.016), b - dc * r(0.022), r(0.0075), r(0.0075), couleur=K['crayon']), 'crayon')
        p.forme(C('crayonFerrure', 'head', a + dc * r(0.006), a + dc * r(0.017), r(0.008), r(0.008), couleur=K['ferrure']), 'crayon')
        p.forme(C('crayonGomme', 'head', a, a + dc * r(0.007), r(0.0074), r(0.0074), couleur=K['gomme']), 'crayon')
        p.forme(C('crayonBois', 'head', b - dc * r(0.022), b - dc * r(0.006), r(0.0072), r(0.0025), couleur=K['bois']), 'crayon')
        p.forme(C('crayonMine', 'head', b - dc * r(0.007), b, r(0.0026), r(0.0008), couleur=K['mine']), 'crayon')
    if 'tube' in porte:
        # l'étui du plan roulé, porté en travers du dos ; le bout bleu du plan dépasse
        p.morceau('tube', tris=1400, planche=1)
        dos = CHESTC[2] - CHESTR[2]
        a = HIPS + v(-0.1, 0.05, 0) + V(0, 0, dos - r(0.035))
        b = WAIST + v(0.1, 0.19, 0) + V(0, 0, dos - r(0.03))
        p.forme(Cy('etui', 'chest', a, b, r(0.032), r(0.032), couleur=K['etui']), 'tube')
        db = unit(b - a)
        p.forme(Cy('etuiBord', 'chest', b - db * r(0.012), b + db * r(0.002), r(0.035), r(0.035), couleur=K['etuiDeep']), 'tube')
        p.forme(Cy('planRoule', 'chest', b, b + db * r(0.045), r(0.024), r(0.024), couleur=K['plan']), 'tube')
    if 'bonnet' in porte:
        p.morceau('bonnet', tris=1200, planche=1)
        BC = HEADC + v(0, 0.1, -0.02)
        BRt = euler(-0.15, 0, 0.08)

        def laine(P):
            col = np.tile(K['bonnet'], (len(P), 1))
            q = (P - BC) @ BRt
            col[q[:, 1] < -r(0.02)] = K['bonnetDeep']
            return tricot_sur(col, P, None, pas=r(0.006), force=0.2)
        p.forme(E('bonnet', 'head', BC, v(0.15, 0.08, 0.15), R=BRt, paint=laine), 'bonnet')
        p.forme(E('pompon', 'head', BC + BRt @ v(0, 0.085, 0), v(0.03, 0.028, 0.03), couleur=K['motif']), 'bonnet')

    # Les retouches de forme et les expressions ---------------------------------------------------
    if vrai:
        expressions_museau(p, B, lambda s: NECK + v(s * 0.115, 0.1, 0.115), e=0.72 * k, sourcils=-1, rieurs=1.1, oh=1.35, repos=0.4, leve=0.4)
    else:
        coin = lambda s: NECK + v(s * 0.05, 0.072, BOUT / k - 0.04)
        p.retouche('sourire', [(coin(s), r(0.032), v(s * 0.004, 0.013, 0)) for s in (1, -1)])
        p.retouche('moue', [(coin(s), r(0.03), v(-s * 0.002, -0.009, 0)) for s in (1, -1)])
        p.expression('neutre', retouches=dict(sourire=0.6))
        p.expression('content', retouches=dict(sourire=1.0), sourcils=(0.5, 0.0), paupieres=0.1)
        p.expression('surpris', sourcils=(1.0, 0.0), paupieres=-0.5, machoire=0.55)
        p.expression('triste', retouches=dict(moue=1.0), sourcils=(0.3, 0.8), paupieres=0.25)
        p.expression('fache', retouches=dict(moue=0.5), sourcils=(-0.7, -0.9), paupieres=0.15)
        p.expression('endormi', sourcils=(-0.3, 0.2), paupieres=0.85)

    # Où poser des pièces, jusqu'où tournent les articulations -------------------------------------
    p.ancre('tete', 'head', centre=HEADC, rayons=HEADR, evite=['tete', 'oreilleL', 'oreilleR'])
    p.ancre('cou', 'chest', centre=WAIST + v(0, 0.2, 0.004), rayon=r(0.08))
    p.ancre('corps', 'chest', centre=CHESTC, rayons=CHESTR)
    p.ancre('yeux', 'head', **yeux)
    p.ancre('dos', 'chest', centre=CHESTC - Zf * CHESTR[2], normale=-Zf, rayons=CHESTR)
    pieds = {}
    for cote, s in SIDES:
        m = M[cote]
        pied_, jambe_ = p.part('pied' + cote), p.part('jambe' + cote)
        pieds.update({'centre' + cote: pied_.c, 'rayons' + cote: pied_.r, 'cheville' + cote: m['an'], 'genou' + cote: m['kn'], 'jambe' + cote: [jambe_.ra, jambe_.rb]})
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
    p.aisance.update(penche_bassin=0.7, pencher_bras=0.7)
    p.parole['rythme'] = parole
    p.nage = True                        # nager, plonger, coup de queue, caler, pousser, repêcher (mouvements.py)
    p.gestes = ['ronger', 'diriger', 'plan', 'bouder']   # au chantier du barrage (mouvements.py, chantier())
    p.pieces = []
    return p

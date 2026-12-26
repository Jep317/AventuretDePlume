# Ce que l'on décrit pour la fabrique : un personnage, une pièce portée, un objet.
#
# Une description ne touche pas à Blender : elle range des os, des formes, des charnières et des
# renseignements pour le jeu. C'est fabrique/atelier.py qui en fait un modèle.
import math

import numpy as np

from .base import SIDES, C, E, L, V, Xl, Yu, Zf, axis_angle, frame_y, hexa, patch_mesh, segments, sphere_mesh, unit

# Le jeu laissé entre le pouce fermé à fond et le doigt voisin, en plus de leurs rayons de forme (le plus
# grand, pour un doigt aplati). La peau fondue mesurée (atelier.rayons_peau) reste sous ce total chez Barnabé
# et Plume ; le contrôle de fabrication le vérifie sur la peau (verifier.pouce_doigts).
FONTE = 0.001


class Ouvrage:
    """La base commune : des os, des morceaux faits de formes, des coques, des couleurs."""
    genre = 'objet'

    def __init__(self, ident, nom=None, image=512, voxel=0.004):
        self.id, self.nom = ident, nom or ident
        self.image, self.voxel = image, voxel
        self.depliage = 78.0     # l'angle du dépliage ; plus petit si une zone de peau se replie sur elle-même dans l'image (taches)
        self.bones, self.hinges = {}, {}
        self.morceaux, self.coques = {}, []
        self.K, self.info = {}, {}
        self.retouches, self.tenues = {}, {}

    def couleurs(self, **kw):
        self.K.update({k: hexa(v) for k, v in kw.items()})
        return self.K

    def os(self, nom, a, b, parent=None, deform=True):
        self.bones[nom] = dict(tete=np.asarray(a, float), bout=np.asarray(b, float), parent=parent, deform=deform)

    def charniere(self, nom, axe, de, a):
        self.hinges[nom] = dict(axe=unit(axe), de=float(de), a=float(a))

    def morceau(self, nom, tris=4000, mode='fondu', planche=0, lisse=True, plusieurs=False):
        """Un morceau de peau. 'fondu' : ses formes sont fondues en une seule surface ;
        'assemble' : elles sont gardées telles quelles (meubles, objets à arêtes).
        plusieurs : le morceau fondu peut être fait de bouts qui ne se touchent pas (boutons, poignets)."""
        self.morceaux[nom] = dict(nom=nom, parts=[], tris=tris, mode=mode, planche=planche, lisse=lisse, plusieurs=plusieurs)

    def forme(self, part, morceau=None):
        m = morceau or next(iter(self.morceaux))
        self.morceaux[m]['parts'].append(part)
        return part

    def coque(self, nom, os_, verts, faces, paint, planche=None):
        """Une surface ouverte posée telle quelle (œil, paupière) : elle reste nette."""
        self.coques.append(dict(nom=nom, os=os_, verts=verts, faces=faces, paint=paint, planche=planche))

    def parts(self, *morceaux):
        return [p for m in self.morceaux.values() if not morceaux or m['nom'] in morceaux for p in m['parts']]

    def part(self, nom):
        return next(p for p in self.parts() if p.nom == nom)


class Personnage(Ouvrage):
    """Un personnage sur le squelette commun des bipèdes.

    Les noms d'os sont les mêmes pour tous (hips, chest, head, upperArmL…, thighL…, jaw, eyeL…) :
    c'est ce qui permet de rejouer les mêmes mouvements et d'utiliser le même code dans le jeu.
    """
    genre = 'personnage'

    def __init__(self, ident, nom=None, image=1024, voxel=0.004, tris_corps=16000, tris_tete=12000):
        super().__init__(ident, nom, image, voxel)
        self.morceau('corps', tris=tris_corps, planche=0)
        self.morceau('tete', tris=tris_tete, planche=1)
        self.info = dict(mains={}, pieds={}, bras={}, yeux={}, souples=[], ancres={}, visage={})
        self.expressions = {}
        self.amplitudes = []
        self.repos_bras = dict(vrille=0.75, pli=0.5)      # le coude regarde un peu vers l'avant
        # jusqu'où les bras se lèvent dans les mouvements de la bibliothèque (au-dessus de l'horizontale) : à régler par personnage
        self.aisance = dict(salut_haut=0.25, salut_pli=1.15, joie_haut=0.75)
        self.cou = dict(lacet=0.6, haut=0.3, bas=0.5)     # jusqu'où la tête tourne, se lève, se baisse
        self.parole = dict(rythme=1.0)                    # la vitesse de ses syllabes quand il parle (1 : celle de Barnabé)
        self.mes = {}

    # ── Le squelette ────────────────────────────────────────────────────────────
    def bipede(self, *, cheville, hanche, cuisse, jambe, taille, cou, epaule, bras, avantbras, main=0.1, ecart_bras=45.0, ecart_jambes=5.0, genou_avant=0.012,
               pied=(0, -0.012, 0.11), tete=0.2):
        """Pose le squelette commun à partir des mesures (en mètres).

        cheville : hauteur de la cheville au-dessus du sol ; hanche : (écart, descente sous le bassin) ;
        taille : du bassin à la taille ; cou : de la taille au cou ; epaule : (écart, hauteur au-dessus de la taille).
        """
        aj, ab = math.radians(ecart_jambes), math.radians(ecart_bras)
        self.mes = dict(cheville=cheville, hanche=hanche, cuisse=cuisse, jambe=jambe, taille=taille, cou=cou, epaule=epaule, bras=bras, avantbras=avantbras,
                        ecart_bras=ab, ecart_jambes=aj)
        self.HIPS = V(0, cheville + hanche[1] + (cuisse + jambe) * math.cos(aj), 0)
        self.WAIST = self.HIPS + V(0, taille, 0)
        self.NECK = self.WAIST + V(0, cou, 0)
        self.os('hips', self.HIPS, self.WAIST)
        self.os('chest', self.WAIST, self.NECK, 'hips')
        self.os('head', self.NECK, self.NECK + V(0, tete, 0), 'chest')
        self.membres = {}
        for nom, s in SIDES:
            d = V(s * math.sin(ab), -math.cos(ab), 0)             # le long du bras
            Zp = V(-s * math.cos(ab), -math.sin(ab), 0)           # la paume regarde le corps et le sol
            sh = self.WAIST + V(s * epaule[0], epaule[1], 0)
            el = sh + bras * d
            wr = el + avantbras * d
            self.os('upperArm' + nom, sh, el, 'chest')
            self.os('foreArm' + nom, el, wr, 'upperArm' + nom)
            self.os('hand' + nom, wr, wr + main * d, 'foreArm' + nom)
            self.info['bras'][nom] = dict(epaule=sh, coude=el, poignet=wr, charniere=unit(np.cross(d, Zf)), os=['upperArm' + nom, 'foreArm' + nom, 'hand' + nom])
            hp = self.HIPS + V(s * hanche[0], -hanche[1], 0)
            dl = V(s * math.sin(aj), -math.cos(aj), 0)
            kn = hp + cuisse * dl + V(0, 0, genou_avant)          # le genou un peu en avant : il sait de quel côté plier
            an = hp + (cuisse + jambe) * dl
            self.os('thigh' + nom, hp, kn, 'hips')
            self.os('shin' + nom, kn, an, 'thigh' + nom)
            self.os('foot' + nom, an, an + V(*pied), 'shin' + nom)
            self.os('ikFoot' + nom, an, an + V(*pied), None, deform=False)
            self.info['pieds'][nom] = dict(cheville=an, hanche=hp, genou=kn, os=['thigh' + nom, 'shin' + nom, 'foot' + nom])
            self.membres[nom] = dict(s=s, d=d, Zp=Zp, sh=sh, el=el, wr=wr, hp=hp, dl=dl, kn=kn, an=an)
        return self.membres

    def main(self, nom, style, *, paume, doigts, centre=0.06, demi=0.027, plumes=None):
        """Une main à trois doigts et un pouce, au bout du bras `nom`.

        style  : xs (écarts des doigts), y (départ des doigts depuis le poignet), len (deux phalanges), r,
                 open et closed (angles des deux charnières), splay, thumb (x, y, z, len).
        paume  : r (rayons de l'œuf), y (centre depuis le poignet), couleur ou paint(wr, HF).
        doigts : couleur, plat (1 : ronds ; moins : aplatis comme des plumes), bout (couleur de la 2e phalange),
                 paint (facultatif : une peinture pour la peau des doigts, qui remplace `couleur` et `bout`).
        centre : distance du poignet au milieu de la paume ; demi : demi-épaisseur de la paume.
        plumes : le bout d'aile d'un oiseau (`_plumes`) à la place des doigts ronds : couleurs `fond`, `bout`, `dessus`.
                 Les os, les charnières et les rayons de prise restent ceux de la main : elle tient les choses pareil.
        """
        m = self.membres[nom]
        s, d, Zp, wr = m['s'], m['d'], m['Zp'], m['wr']
        HF = np.stack([Zf, d, Zp], axis=1)                        # repère de la main : travers, doigts, paume
        kw = dict(couleur=paume.get('couleur', '#FFFFFF'))
        if paume.get('paint'):
            kw['paint'] = paume['paint'](wr, HF)
        self.forme(E('paume' + nom, 'hand' + nom, wr + paume.get('y', 0.05) * d, V(*paume['r']), R=HF, proxy='corps', **kw))
        ouvert, ferme, ecart = style.get('open', [0.1, 0.08]), style['closed'], style.get('splay', 0.2)
        plat = doigts.get('plat', 1.0)
        chaine = []
        for i, x in enumerate(style['xs']):
            base = wr + style['y'] * d + x * Zf
            dr = d * math.cos(ecart * (i - 1)) + Zf * math.sin(ecart * (i - 1))
            axe = unit(np.cross(dr, Zp))
            d1 = axis_angle(axe, ouvert[0]) @ dr
            d2 = axis_angle(axe, ouvert[0] + ouvert[1]) @ dr
            p1 = base + style['len'][0] * d1
            p2 = p1 + style['len'][1] * d2
            na, nb = f'finger{i + 1}a{nom}', f'finger{i + 1}b{nom}'
            self.os(na, base, p1, 'hand' + nom)
            self.os(nb, p1, p2, na)
            self.charniere(na, axe, ouvert[0], ferme[0])
            self.charniere(nb, axe, ouvert[1], ferme[1])
            if plumes is None:
                fk = dict(plat=plat, face=Zp) if plat != 1.0 else {}
                pa = dict(paint=doigts['paint']) if doigts.get('paint') else dict(couleur=doigts['couleur'])
                pb = dict(paint=doigts['paint']) if doigts.get('paint') else dict(couleur=doigts.get('bout', doigts['couleur']))
                self.forme(C(f'doigt{i + 1}a{nom}', na, base, p1, style['r'], proxy='doigt', partie='hand' + nom, **pa, **fk))
                self.forme(C(f'doigt{i + 1}b{nom}', nb, p1, p2, style['r'] * 0.94, proxy='doigt', partie='hand' + nom, **pb, **fk))
            chaine.append(dict(base=base, dir=dr, axe=axe, len=style['len'], r=style['r'] * (1 + plat) / 2, os=[na, nb]))
        th = style['thumb']
        tb = wr + th['y'] * d + th['x'] * Zf + th['z'] * Zp
        t0 = unit((d * math.cos(0.75) + Zf * math.sin(0.75)) * math.cos(0.15) + Zp * math.sin(0.15))
        # Le pouce se ferme EN FACE du doigt le plus proche (vers le tiers de sa première phalange, côté
        # paume) : c'est ce qui permet de prendre une chose plate du bout des doigts (pince : lettre,
        # carte, poignée). Avant le tableau de la poste, il se fermait en travers de la paume et ne
        # rencontrait aucun doigt (2 cm d'air au mieux) : on ne pouvait rien pincer.
        # Il vise la SURFACE de ce doigt, pas son axe : sa charnière s'arrête au contact, peau contre peau
        # (rayons des formes + FONTE), mesuré sur la moitié du bout du pouce (sa racine est fondue dans la paume). Avant (audit du 21/12),
        # il visait l'axe et, fermé à fond, entrait de 4 mm (Barnabé) à 17 mm (Plume) dans le doigt.
        # Le doigt voisin est celui dont la base est la plus proche de celle du pouce.
        k = int(np.argmin([np.linalg.norm(c['base'] - tb) for c in chaine]))
        voisin = chaine[k]
        t1 = unit(voisin['base'] + 0.35 * style['len'][0] * voisin['dir'] + 0.6 * style['r'] * Zp - tb)
        axe_p = unit(np.cross(t0, t1))
        contact = 2 * style['r'] + FONTE
        phal = [(c['base'], c['base'] + style['len'][0] * (axis_angle(c['axe'], ouvert[0]) @ c['dir'])) for c in chaine]
        fin = math.acos(float(np.clip(t0 @ t1, -1, 1)))
        a = 0.0
        while a + 0.01 <= fin:
            dp = axis_angle(axe_p, a + 0.01) @ t0
            # la moitié du bout du pouce : sa racine est fondue dans la paume, près de la base du doigt voisin
            if min(segments(tb + 0.5 * th['len'] * dp, tb + th['len'] * dp, q0, q1) for q0, q1 in phal) < contact:
                break
            a += 0.01
        self.os('thumb' + nom, tb, tb + th['len'] * t0, 'hand' + nom)
        self.charniere('thumb' + nom, axe_p, 0.0, a)
        if plumes is None:
            fk = dict(plat=plat, face=Zp) if plat != 1.0 else {}
            pp = dict(paint=doigts['paint']) if doigts.get('paint') else dict(couleur=doigts['couleur'])
            self.forme(C('pouce' + nom, 'thumb' + nom, tb, tb + th['len'] * t0, style['r'], proxy='doigt', partie='hand' + nom, **pp, **fk))
        else:
            self._plumes(nom, chaine, tb, t0, th['len'], **plumes)
        self.info['mains'][nom] = dict(os='hand' + nom, poignet=wr, doigts=d, paume=Zp, travers=Zf, centre=wr + centre * d, demiEpaisseur=demi, chaine=chaine,
                                       forme=dict(centre=wr + paume.get('y', 0.05) * d, rayons=list(paume['r'])),
                                       pouce=dict(base=tb, dir=t0, len=th['len'], r=style['r'], os='thumb' + nom), plumes=plumes is not None)
        return HF

    def _plumes(self, nom, chaine, tb, t0, lp, *, fond, bout, dessus, serre=0.58, large=0.025):
        """Le bout d'aile : trois grandes plumes qui se recouvrent, une petite devant (l'alule, qui sert de pouce) et des
        couvertures sur le dos de la main. Chaque plume est une peau à part (elles glissent l'une sur l'autre sans se
        souder), portée par les os du doigt : tout ce qui ferme, pince ou montre marche sans rien changer.
        serre : de combien les plumes se rapprochent du milieu de la main (1 : à l'écart des os) ; large : demi-largeur."""
        self.depliage = min(self.depliage, 50.0)      # à 78, la peau dépliée se recouvre dans l'image : taches aux poignets et aux pattes
        m = self.membres[nom]
        d, Zp, wr = m['d'], m['Zp'], m['wr']
        fond, bout, dessus = (hexa(c) if isinstance(c, str) else np.asarray(c, float) for c in (fond, bout, dessus))

        def lame(nom_, os_, pts, larg, k, bande, fond=fond, tris=300, proxy='doigt'):
            """Une plume : une suite de boudins très plats le long de `pts`, un os par boudin. bande : où commence la couleur du bout."""
            a, axe = pts[0], pts[-1] - pts[0]
            n = float(np.linalg.norm(axe))
            axe = axe / n
            cote = unit(np.cross(axe, Zp))

            def paint(P):
                y, x = (P - a) @ axe / n, np.abs((P - a) @ cote)
                col = np.tile(fond, (len(P), 1))
                col[y + 6.0 * x > bande + 0.08] = bout                                    # le bout, en pointe vers la main
                fil = (x > 0.0025) & (np.mod(y * n - 0.9 * x, 0.011) < 0.0017)       # les barbes : de fins traits en biais
                col[fil] *= 0.9
                tige = (0.3 * np.clip(1.6 - x / 0.0014, 0, 1) * np.clip((0.92 - y) * 12, 0, 1))[:, None]   # la tige, un peu plus claire
                return col + (1 - col) * tige
            self.morceau(nom_, tris=tris, planche=0)
            self.morceaux['corps']['tris'] -= tris                              # les doigts fondus dans le corps coûtaient autant : même budget
            self.morceaux[nom_]['voxel'] = 0.0025
            for j, o in enumerate(os_):
                self.forme(C(f'{nom_}{"ab"[j]}', o, pts[j], pts[j + 1], larg[j], larg[j + 1], plat=k, face=Zp, paint=paint, proxy=proxy, partie='hand' + nom), nom_)
        rentre = lambda P: P - (1 - serre) * ((P - wr) @ Zf) * Zf
        for i, c in enumerate(chaine):
            na, nb = c['os']
            e = (1 - i) * 0.003 * Zp                                 # rangées comme des tuiles, celle du pouce dessous
            A, B, D = (rentre(q) + e for q in (self.bones[na]['tete'], self.bones[na]['bout'], self.bones[nb]['bout']))
            u = unit(D - B)
            D = B + u * (np.linalg.norm(D - B) + (-0.012, -0.001, 0.004)[i])     # de plus en plus longues vers l'avant, comme une aile ; pas plus que les doigts d'avant (table, manivelle)
            lame(f'plume{i + 1}{nom}', c['os'], [A, B, D], [large * 0.75, large, large * 0.42], 0.3, 0.7)
        lame('alule' + nom, ['thumb' + nom], [tb, tb + lp * t0], [large * 0.8, large * 0.42], 0.36, 2.0, fond=(fond + dessus) / 2)
        for i, x in enumerate((-0.024, 0.002, 0.026)):              # elles sortent du bras et couvrent la racine des grandes plumes
            a = wr - 0.008 * d + 0.6 * x * Zf - 0.006 * Zp
            b = wr + (0.052, 0.062, 0.056)[i] * d + x * Zf - (0.0115 + 0.0025 * (i == 1)) * Zp
            lame(f'couverture{i}{nom}', ['hand' + nom], [a, b], [0.017, 0.018], 0.36, 2.0, fond=(fond + 2 * dessus) / 3, tris=160, proxy=None)

    # ── Le visage ───────────────────────────────────────────────────────────────
    def oeil(self, nom, s, centre, repere, tete, *, rayon, visible, aplati=0.58, iris=(0.0, 0.0), couleurs, paupiere, marge=1.55):
        """Un œil qui regarde et une paupière qui se ferme.

        L'œil est la calotte d'une vraie boule : elle tourne autour de son centre (os eyeL / eyeR), et
        la paupière (os lidL / lidR) tourne dessus. `tete` : (centre, rayons) de l'œuf d'où l'œil sort.
        paupiere : couleur, repos (hauteur de son bord au-dessus de l'axe de l'œil), ferme (jusqu'où elle descend).
        """
        Ec, EF = np.asarray(centre, float), np.asarray(repere, float)
        ex, ey, ez = EF[:, 0], EF[:, 1], EF[:, 2]
        hc, hr = tete
        o, dd = (Ec - hc) / hr, ez / hr
        A_, B_, C_ = dd @ dd, 2 * (o @ dd), o @ o - 1
        sortie = (-B_ + math.sqrt(B_ * B_ - 4 * A_ * C_)) / (2 * A_)   # où l'axe de l'œil sort de la tête
        bombe = aplati * rayon - sortie
        RHO = (visible ** 2 + bombe ** 2) / (2 * bombe)
        Cc = Ec + (aplati * rayon - RHO) * ez
        K, R_, ir = couleurs, rayon, V(-s * iris[0], iris[1])

        def paint_eye(P):
            u, v = (P - Ec) @ ex - ir[0], (P - Ec) @ ey - ir[1]
            r = np.hypot(u, v)
            col = np.tile(K['blanc'], (len(P), 1))
            col[r < 0.717 * R_] = K['iris']
            col[(r < 0.659 * R_) & (r > 0.409 * R_) & (v < -0.09 * R_)] = K['irisClair']
            col[r < 0.439 * R_] = K['pupille']
            col[np.hypot(u + 0.27 * R_, v - 0.33 * R_) < 0.2 * R_] = 1.0
            col[np.hypot(u - 0.3 * R_, v + 0.28 * R_) < 0.09 * R_] = 1.0
            return col
        bord_calotte = math.asin(min(visible * marge / RHO, 1))
        v, f = sphere_mesh(24, 8, upto=bord_calotte)
        self.os('eye' + nom, Cc, Cc + ez * 0.05, 'head')
        self.coque('oeil' + nom, 'eye' + nom, Cc + (v * RHO) @ np.stack([ex, ez, -ey], axis=1).T, f, paint_eye)
        bord = math.asin(min(paupiere['repos'] / RHO, 0.99))
        ferme = bord + math.asin(min(paupiere.get('ferme', visible * 1.16) / RHO, 0.99))
        v, f = patch_mesh(14, 7, math.radians(14), math.radians(166), bord, bord + ferme + math.radians(22))
        lc = paupiere['couleur']
        self.coque('paupiere' + nom, 'lid' + nom, Cc + (v * RHO * 1.03) @ EF.T, f, lambda P: np.tile(lc, (len(P), 1)))
        self.os('lid' + nom, Cc, Cc + ez * 0.05, 'head')
        self.charniere('lid' + nom, ex, 0.0, ferme)
        tv = math.asin(min(visible / RHO, 0.99))

        def volet(suffixe, haut, arc, large, couleur, lisere, a0):
            """Une paupière d'expression : dessinée en place, vue de face (son bord suit `arc(u)`), puis rangée hors de
            l'œil en tournant de a0 autour de la charnière (vers le haut si `haut`, sinon vers le bas). Son os la ramène."""
            sg, Rl = (1.0 if haut else -1.0), RHO * 1.035 + (0.0015 if haut else 0.0)
            ar = -sg * a0                                          # rangée : tournée vers le haut (haut) ou vers le bas
            eyr, ezr = math.cos(ar) * ey + math.sin(ar) * ez, math.cos(ar) * ez - math.sin(ar) * ey
            ni, nj = 20, 8
            vs, fs = [], []
            # une calotte en longitudes (a) et latitudes (b) : avec `enrobe` elle fait le tour de l'œil, sinon il ressort sur les côtés
            tour = paupiere.get('enrobe') or math.asin(min(large / Rl, 0.97))
            plafond = math.asin(min((1.75 if paupiere.get('enrobe') else 1.25) * visible / Rl, 0.985))
            for i in range(ni + 1):
                a = tour * (2 * i / ni - 1)
                b = 0.0
                for _ in range(4):                                 # la latitude du bord, là où il suit arc(u)
                    b = math.asin(max(-0.985, min(0.985, arc(max(-large, min(large, Rl * math.cos(b) * math.sin(a)))) / Rl)))
                for j in range(nj + 1):
                    t = b + (sg * plafond - b) * j / nj
                    vs.append(Rl * (math.cos(t) * math.sin(a) * ex + math.sin(t) * eyr + math.cos(t) * math.cos(a) * ezr))
            for i in range(ni):
                for j in range(nj):
                    q0, q1, q2, q3 = i * (nj + 1) + j, (i + 1) * (nj + 1) + j, (i + 1) * (nj + 1) + j + 1, i * (nj + 1) + j + 1
                    fs += [(q0, q1, q2), (q0, q2, q3)]
            vs, fs = np.array(vs), np.array(fs)
            fm = fs[len(fs) // 2]                                  # une face du milieu (celles du bord peuvent être écrasées)
            if np.cross(vs[fm[1]] - vs[fm[0]], vs[fm[2]] - vs[fm[0]]) @ vs[fm].mean(axis=0) < 0:
                fs = fs[:, ::-1].copy()
            Cb = Cc.copy()

            def peint(P):
                col = np.tile(couleur, (len(P), 1))
                if lisere:
                    q = P - Cb
                    col[sg * (arc(np.clip(q @ ex, -large, large)) - (q @ eyr)) > -lisere[1]] = lisere[0]
                return col
            self.coque('paupiere' + suffixe + nom, 'lid' + suffixe + nom, Cc + vs, fs, peint)
            self.os('lid' + suffixe + nom, Cc, Cc + ez * 0.05, 'head')
            self.charniere('lid' + suffixe + nom, sg * ex, 0.0, a0)
        if paupiere.get('bas') is not None:
            # Les yeux rieurs (22/12) : la paupière du bas, cachée sous l'œil au repos, monte et son bord dessine un arc
            # bombé vers le haut. bas : sa demi-largeur ; creux : de combien ses côtés tombent ; couleurBas ; bordBas : (couleur, largeur).
            creux, larg = paupiere.get('creux', 0.5) * visible, paupiere['bas']
            volet('Bas', False, lambda u: -creux * (u / larg) ** 2, larg, paupiere.get('couleurBas', lc), paupiere.get('bordBas'), paupiere.get('monte') or tv + 0.06)
        if paupiere.get('fronce') is not None:
            # Le regard fâché (22/12) : une paupière du haut au bord EN BIAIS, basse vers le nez, haute vers la tempe.
            # fronce : (hauteur du bord côté nez, côté tempe), en parts du rayon visible ; elle est rangée au-dessus de l'œil.
            # recule : la ranger plus loin dans la tête, si son bord ressort au front quand le sourcil se lève.
            nez, tempe = paupiere['fronce']
            larg = visible * 1.25
            volet('Fronce', True, lambda u: visible * ((nez + tempe) / 2 + (tempe - nez) / 2 * (s * u / larg)), larg, paupiere.get('couleurFronce', lc), paupiere.get('bordFronce'), tv - math.asin(max(min(min(nez, tempe) * visible / RHO, 0.99), -0.99)) + 0.1 + paupiere.get('recule', 0.0))
        if paupiere.get('peine') is not None:
            # Le regard triste (22/12) : l'inverse de `fronce`, haute vers le nez, tombante vers la tempe.
            nez, tempe = paupiere['peine']
            larg = visible * 1.25
            volet('Peine', True, lambda u: visible * ((nez + tempe) / 2 + (tempe - nez) / 2 * (s * u / larg)), larg, lc, None, tv - math.asin(max(min(min(nez, tempe) * visible / RHO, 0.99), -0.99)) + 0.1 + paupiere.get('recule', 0.0))
        libre = bord_calotte - math.asin(min(visible / RHO, 1))    # de combien l'œil peut tourner sans montrer son bord
        self.info['yeux'][nom] = dict(centre=Ec, regard=ez, pivot=Cc, os='eye' + nom, libre=round(libre * 0.85, 4), haut=ey)
        return dict(Cc=Cc, RHO=RHO)

    def machoire(self, pivot, bout, ouverture, formes, tris=1500):
        """La mâchoire : un morceau à part sur l'os `jaw`, qui tourne autour de `pivot`. Ce que la
        tête et la mâchoire se cachent l'une à l'autre au repos est peint de la couleur `bouche`."""
        self.os('jaw', pivot, bout, 'head')
        self.charniere('jaw', Xl, 0.0, ouverture)
        self.morceau('machoire', tris=tris, planche=1)
        for f in formes:
            self.forme(f, 'machoire')
        self.info['visage']['machoire'] = dict(os='jaw')

    def bouche(self, formes, pivot, levre, largeur, ouverture=0.45, parle=None, morceau='tete', tris=None, voxel=0.003, **kw):
        """Une vraie bouche (fabrique/bouche.py) : les formes nommées (décrites bouche fermée, dans `morceau`)
        sont fondues ensemble avec des lèvres, un intérieur, des dents, une langue. L'os `jaw` l'ouvre ;
        `parle` : l'angle que le jeu utilise à pleine ouverture (charnière), `ouverture` celui de la fabrication."""
        from .bouche import Bouche
        self.os('jaw', pivot, levre, 'head')
        self.charniere('jaw', Xl, 0.0, parle if parle is not None else ouverture)
        m = self.morceaux[morceau]
        self.bouche_ = Bouche([p for p in m['parts'] if p.nom in formes], pivot, levre, largeur, ouverture, **kw)
        m['bouche'], m['voxel'] = self.bouche_, voxel
        if tris:
            m['tris'] = tris
        self.info['visage']['machoire'] = dict(os='jaw')
        self.info['visage']['bouche'] = dict(levre=L(levre), largeur=largeur)
        return self.bouche_

    def teinter(self, nom, autre):
        """Une autre couleur du même personnage : `autre` est décrit avec les mêmes formes et d'autres couleurs. Sort en une
        image de plus pour la même peau (tenues). Une vraie bouche remplace les formes du visage : elle porte leurs couleurs."""
        t = {f.nom: f.color for f in autre.parts()} | {c['nom']: c['paint'] for c in autre.coques}
        if getattr(autre, 'bouche_', None) is not None:
            t['bouche'] = autre.bouche_.color
        self.tenues[nom] = t

    def sourcils(self, haut=0.02, penche=0.42):
        """Dit au jeu comment bougent les sourcils (os browL / browR déjà posés)."""
        self.info['visage']['sourcils'] = dict(os=['browL', 'browR'], haut=haut, penche=penche,
                                               axe={n: L(unit(self.bones['brow' + n]['bout'] - self.bones['brow' + n]['tete'])) for n in 'LR'})

    def retouche(self, nom, touches):
        """Une retouche de forme (sourire, moue…) : des zones de la peau que l'on déplace.
        touches : liste de (centre, rayon, déplacement) ou, avec une vraie bouche, (centre, rayon, déplacement, côté) :
        côté 'haut' ou 'bas' ne prend que la lèvre du haut ou celle du bas (montrer les dents, lèvre boudeuse)."""
        self.retouches[nom] = [(np.asarray(t[0], float), float(t[1]), np.asarray(t[2], float), t[3] if len(t) > 3 else None) for t in touches]

    def expression(self, nom, **kw):
        """Une expression : paupieres (0 repos, 1 fermées), rieurs (paupière du bas, 0 à 1), fronce (paupière en biais du regard fâché, 0 à 1), peine (l'inverse : le regard triste), sourcils (hauteur, penché), machoire (0 à 1),
        retouches (nom -> force), oreilles, tete (penchée en avant)."""
        self.expressions[nom] = kw

    # ── Ce qui pend, ce qui s'accroche ──────────────────────────────────────────
    def souple(self, nom, os_, direction, chutes, rayons, evite=(), parent='head', bout=0.0):
        """Une chaîne souple (pointe de bonnet, pan d'écharpe) : chaque os penche vers le sol."""
        self.info['souples'].append(dict(nom=nom, os=list(os_), dir=unit(direction), chutes=list(chutes), rayons=list(rayons), evite=list(evite), parent=parent, bout=bout))

    def ancre(self, nom, os_, **kw):
        """Un emplacement où une pièce peut se poser (tete, cou, corps, dos, yeux, pieds)."""
        self.info['ancres'][nom] = dict(os=os_, **kw)

    def amplitude(self, os_, axe, de, a):
        """Jusqu'où une articulation tourne en jeu : le contrôle des articulations l'essaie."""
        self.amplitudes.append(dict(os=os_, axe=unit(axe), de=float(de), a=float(a)))

    def sur_tete(self, lacet, tangage, k=1.0):
        """Un point de la surface de la tête, donné par deux angles (vers le côté, vers le haut)."""
        a = self.info['ancres']['tete']
        c, r = a['centre'], a['rayons']
        return c + V(r[0] * k * math.sin(lacet) * math.cos(tangage), r[1] * k * math.sin(tangage), r[2] * k * math.cos(lacet) * math.cos(tangage))

    # ── La pose debout ──────────────────────────────────────────────────────────
    def debout(self, bras_bas=None):
        """Debout, les bras le long du corps : `bras_bas` est l'angle dont ils descendent."""
        bas = self.bras_bas() if bras_bas is None else bras_bas
        pose = {}
        for nom, s in SIDES:
            b = self.info['bras'][nom]
            d = unit(b['coude'] - b['epaule'])
            pose['upperArm' + nom] = dict(rot=[(d, s * self.repos_bras['vrille']), (Zf, -s * bas), (Xl, -0.1)])
            pose['foreArm' + nom] = dict(rot=[(b['charniere'], self.repos_bras['pli'])])
            pose['hand' + nom] = dict(rot=[(b['charniere'], 0.1)])
            for i in (1, 2, 3):
                for ph in 'ab':
                    h = self.hinges.get(f'finger{i}{ph}{nom}')
                    if h:
                        pose[f'finger{i}{ph}{nom}'] = dict(rot=[(h['axe'], 0.22)])
        return pose

    def bras_bas(self):
        """Le plus bas que les bras descendent sans toucher le ventre, le buste ni la jambe."""
        if getattr(self, '_bas', None) is not None:
            return self._bas
        from .base import Rx
        b, m = self.info['bras']['L'], self.info['mains']['L']
        vr, pli = self.repos_bras['vrille'], self.repos_bras['pli']
        gene = [p for p in self.parts('corps') if p.proxy in ('corps', 'membre') and (p.os in ('hips', 'chest', 'tail') or p.os in ('thighL', 'shinL'))]
        ra, rf = self.part('brasL'), self.part('avantbrasL')
        rm = max(self.part('paumeL').r[0], 0.02)

        def propre(angle):
            R1 = Rx(-0.1) @ axis_angle(Zf, -angle) @ axis_angle(unit(b['coude'] - b['epaule']), vr)
            R2 = R1 @ axis_angle(b['charniere'], pli)
            el = b['epaule'] + R1 @ (b['coude'] - b['epaule'])
            wr = el + R2 @ (b['poignet'] - b['coude'])
            pts, rs = [], []
            for a, c, r0, r1 in ((b['epaule'] + (el - b['epaule']) * 0.7, el, ra.rb + 0.002, ra.rb), (el, wr, rf.ra, rf.rb + 0.001), (wr, wr + R2 @ (m['centre'] - m['poignet']) * 2.4, rm, rm * 0.55)):
                for t in np.linspace(0, 1, 7):
                    pts.append(a + (c - a) * t)
                    rs.append(r0 + (r1 - r0) * t)
            pts, rs = np.array(pts), np.array(rs)
            return min(float((p.sdf(pts) - rs).min()) for p in gene)
        bas = 0.0
        for deg in range(0, int(math.degrees(self.mes['ecart_bras'])) + 1):
            if propre(math.radians(deg)) < 0.004:
                break
            bas = math.radians(deg)
        self._bas = bas
        return bas


class Piece(Ouvrage):
    """Une pièce portée (vêtement en relief, accessoire), taillée pour un personnage.

    Elle reprend le squelette du personnage, peut y ajouter ses propres os (ce qui pend), et sort en
    modèle à part : le jeu l'accroche au squelette du personnage sans le refaire.
    """
    genre = 'piece'

    def __init__(self, ident, pour, emplacement, nom=None, image=256, voxel=0.003, tris=2500, plusieurs=False):
        super().__init__(ident, nom, image, voxel)
        self.pour, self.emplacement = pour, emplacement
        self.bones = {k: dict(v) for k, v in pour.bones.items()}
        self.K = dict(pour.K)
        self.morceau('piece', tris=tris, plusieurs=plusieurs)
        self.info = dict(souples=[])

    souple = Personnage.souple

    def tasser(self, prend, dans, marge=0.004):
        """Ce que la pièce recouvre et qui dépasserait (les plumes ébouriffées sous un pull, les doigts de pied dans
        une botte) : les points de peau des formes `prend` du personnage (noms) sont ramenés à `marge` sous la surface
        des formes `dans` de la pièce, tant qu'elle est portée. Le corps n'est pas changé : il revient quand on l'ôte."""
        self.info.setdefault('tasse', []).append(dict(prend=[self.pour.part(n) for n in prend], dans=list(dans), marge=marge))


class Objet(Ouvrage):
    """Un objet ou un meuble : des formes, des prises pour les mains, des appuis pour poser."""
    genre = 'objet'

    def __init__(self, ident, nom=None, image=256, voxel=0.003, tris=1500, mode='fondu', lisse=True):
        super().__init__(ident, nom, image, voxel)
        self.morceau('objet', tris=tris, mode=mode, lisse=lisse)
        self.info = dict(prises=[], appuis=[], pose=dict(hauteur=0.0))
        self.volumes_seuls = []
        self.cachee = None

    def nettete(self, cachee=True):
        """Un objet vu de près : son image se garde pour ce qui est dessiné. Les formes d'une seule couleur y prennent peu
        de place ; `cachee(centres, normales)` dit en plus quels triangles personne ne voit (le dos d'un mur, d'un papier).
        À essayer AVANT d'agrandir l'image ; plus net encore : fabriquer le bord au lieu de le peindre."""
        self.cachee = cachee

    def volume(self, part):
        """Un volume de contrôle qui ne se voit pas : un meuble CREUX garde le bloc plein que les gestes connaissent
        (on y entre par une fente déclarée), pendant que ses planches sont dessinées une à une."""
        self.volumes_seuls.append(part)

    def prise(self, nom, genre, **kw):
        """Comment une main prend l'objet. genre 'paume' : chose ronde tenue contre la paume (rayon, centre)."""
        self.info['prises'].append(dict(nom=nom, genre=genre, **kw))

    def etiquette(self, nom, centre, largeur, hauteur, normale=(0, 0, 1), haut=None):
        """Une place vierge où le jeu écrit un texte (un nom sur une case) : rien n'est peint ici, le
        texte vient des fiches de l'histoire et passe par la relecture. `haut` : vers où va le haut du
        texte (y par défaut ; à donner quand l'étiquette est couchée, normale y)."""
        e = dict(nom=nom, centre=list(centre), largeur=largeur, hauteur=hauteur, normale=list(normale))
        if haut is not None:
            e['haut'] = list(haut)
        self.info.setdefault('etiquettes', []).append(e)

    def place(self, nom, en, lacet=0.0, **kw):
        """Une place où un personnage se tient sur le meuble (repère du meuble) : `en` (x, z) sur son appui,
        tourné de `lacet` (0 : vers +z) ; `kw` : ce que la place demande (la main qui tient la barre…)."""
        self.info.setdefault('places', {})[nom] = dict(en=[float(x) for x in en], lacet=float(lacet), **kw)

    def zone(self, nom, centre, demi):
        """Une partie qu'on touche pour agir (la porte d'une façade, le bras d'un poteau indicateur) : une boîte
        dans le repère de l'objet (`centre`, demi-côtés `demi`). Le jeu y cherche le doigt et l'y fait briller ;
        ce que le toucher fait (aller ailleurs, regarder dessous) se décide dans la scène, pas ici."""
        self.info.setdefault('zones', {})[nom] = dict(centre=[round(float(x), 4) for x in centre], demi=[round(float(x), 4) for x in demi])

    def accroche(self, nom, centre, normale=(0, 0, 1), haut=(0, 1, 0)):
        """Où un objet est accroché sur celui-ci (repère de l'objet) : il y tient sans geste et le suit, le dessus
        (+y de l'objet accroché) tourné vers `normale`, son haut (-z) vers `haut`. Né au filet du bout du quai
        (lot I, la lettre prise) et, en même temps, à la rue (lot H : le drapeau des boîtes qui se lève, la lettre
        du tilleul, la queue du chat) : normale (0, 1, 0) et haut (0, 0, -1) gardent le sens de l'objet accroché.
        Dans un fichier de décor : { "sur": id, "accroche": nom } (src/decor.ts)."""
        self.info.setdefault('accroches', []).append(dict(nom=nom, centre=[float(x) for x in centre], normale=[float(x) for x in normale], haut=[float(x) for x in haut]))

    def decor(self):
        """Un décor (un lieu entier) : le jeu ne lui fait pas porter d'ombre, il la reçoit."""
        self.info['decor'] = True

    def appui(self, nom, hauteur, largeur, profondeur, centre=(0, 0)):
        """Une surface où l'on pose des choses (dessus de table)."""
        self.info['appuis'].append(dict(nom=nom, hauteur=hauteur, largeur=largeur, profondeur=profondeur, centre=list(centre)))

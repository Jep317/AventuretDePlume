# Le gabarit commun des mascottes du vestiaire (Pistache, Boulon, Gribouille…) quand elles vivent l'aventure
# à la place de Plume. Comme dans le jeu (CompanionKit.tsx : « même repère, mêmes ancrages »), elles ont TOUTES
# le squelette, les yeux, les ancres et les réglages de plume.py : elles tiennent donc partout où Plume tient
# (portes, bancs, bateau, caméras), et les pièces du vestiaire se posent aux mêmes endroits.
# Une mascotte = gabarit(), son tronc, ses bras, ses pattes, sa tête, yeux(), puis finir().
# Si une mesure change dans plume.py, la changer ici aussi.
import math
from types import SimpleNamespace

import numpy as np

from fabrique.base import SIDES, C, E, Rx, Ry, Rz, V, Xl, Yu, Zf, ecailles, ellipse, euler, unit
from fabrique.ouvrage import Personnage
from personnages.regards import regards, volets

VISIBLE = 0.066                                   # le rayon visible de l'œil, celui de Plume


def gabarit(ident, nom, vrai=True, jeu=None, **couleurs):
    """Le squelette et les volumes de Plume : rend tout ce qu'il faut pour poser les formes.
    vrai : le visage refait (vraie bouche ou bec sur une langue, yeux rieurs, regard fâché). vrai=False : l'ancien visage.
    jeu : le compagnon du jeu des exercices (personnages/jeu.py) : ses couleurs qui changent ({} : les siennes), et g.jeu, qui
    demande les os des gestes drôles (queue2, queue3, oreille2, antenne, aile)."""
    p = Personnage(ident if jeu is None else ident + '_jeu', nom)
    p.depliage = 60.0         # à 78, le bras et le flanc se recouvraient dans l'image : des taches
    K = p.couleurs(**{**couleurs, **(jeu or {})})
    M = p.bipede(cheville=0.03, hanche=(0.075, 0.085), cuisse=0.09, jambe=0.1, taille=0.13, cou=0.165, epaule=(0.205, 0.05), bras=0.16, avantbras=0.15,
                 main=0.09, pied=(0, -0.009, 0.08))
    H, W, N = p.HIPS, p.WAIST, p.NECK
    g = SimpleNamespace(vrai=vrai, jeu=jeu is not None, p=p, K=K, M=M, HIPS=H, WAIST=W, NECK=N, long=0.31, yaw=0.36,
                        HEADC=N + V(0, 0.09, 0), HEADR=V(0.25, 0.215, 0.222),
                        BELLYC=H + V(0, 0.035, 0), BELLYR=V(0.24, 0.205, 0.218),
                        CHESTC=W + V(0, 0.05, 0), CHESTR=V(0.205, 0.15, 0.192))
    p.ancre('tete', 'head', centre=g.HEADC, rayons=g.HEADR, large=0.105, evite=['tete'])
    g.on = p.sur_tete
    g.oeil_c = {n: g.on(s * g.yaw, 0.08, 0.985) for n, s in SIDES}
    g.oeil_r = {n: euler(-0.08, s * g.yaw, 0) for n, s in SIDES}
    g.joue = lambda s: g.on(s * 0.74, -0.27, 0.985)
    return g


def tronc(g, ventre, buste):
    g.p.forme(E('ventre', 'hips', g.BELLYC, g.BELLYR, paint=ventre, proxy='corps'))
    g.p.forme(E('buste', 'chest', g.CHESTC, g.CHESTR, paint=buste, proxy='corps'))


def yeux(g, *, sourcil, paupiere, repos=0.045, joue=None, tour=None):
    """Les sourcils et les yeux, à la place exacte de ceux de Plume (les lunettes du vestiaire s'y posent).
    Visage refait : joue, la couleur de la paupière du bas (celle du masque) ; tour, celle de son bord."""
    p, K, on = g.p, g.K, g.on
    vrais = volets(VISIBLE, joue, tour, sourcil) if g.vrai else {}
    pose = {}
    for nom, s in SIDES:
        bc = on(s * g.yaw, 0.5, 1.15)
        BR = euler(-0.5, s * g.yaw, 0)
        p.os('brow' + nom, bc - BR @ V(0, 0, 0.03), bc + BR @ V(0, 0, 0.02), 'head')
        for j, a in enumerate((-0.45, -0.15, 0.15, 0.45)):
            p.forme(E(f'sourcil{j}{nom}', 'brow' + nom, bc + BR @ V(0.085 * math.sin(a), 0.085 * (math.cos(a) - 1), 0), V(0.018, 0.0105, 0.011), R=BR @ Rz(-a), couleur=sourcil, sig=0.004), 'tete')
        R = g.oeil_r[nom]
        o = p.oeil(nom, s, g.oeil_c[nom], R, (g.HEADC, g.HEADR), rayon=0.079, visible=VISIBLE, aplati=0.5, iris=(0.008, 0.0),
                   couleurs=dict(blanc=K['blanc'], iris=K['iris'], irisClair=K['irisLight'], pupille=K['pupil']), paupiere=dict(couleur=paupiere, repos=repos, ferme=0.075, **vrais))
        pose.update({'sommet' + nom: o['Cc'] + o['RHO'] * 1.03 * R[:, 2], 'regard' + nom: R[:, 2], 'haut' + nom: R[:, 1], 'rayon' + nom: VISIBLE})
    p.ancre('yeux', 'head', **pose)
    p.sourcils(haut=0.02, penche=0.42)


def expressions(g, coin):
    """Les coins de la bouche et les joues sourient ; un reste de sourire au repos (visage aimable)."""
    p = g.p
    p.retouche('sourire', [(coin(s), 0.034, V(s * 0.004, 0.013, 0)) for s in (1, -1)] + [(g.joue(s), 0.06, V(0, 0.012, 0.004)) for s in (1, -1)])
    p.retouche('moue', [(coin(s), 0.032, V(-s * 0.002, -0.01, 0)) for s in (1, -1)] + [(g.joue(s), 0.06, V(0, -0.01, -0.002)) for s in (1, -1)])
    p.expression('neutre', retouches=dict(sourire=0.5))
    p.expression('content', retouches=dict(sourire=1.0), sourcils=(0.5, 0.0), paupieres=-0.12)
    p.expression('surpris', sourcils=(1.0, 0.0), paupieres=-0.4, machoire=0.7)
    p.expression('triste', retouches=dict(moue=1.0), sourcils=(0.3, 0.8), paupieres=0.3)
    p.expression('fache', retouches=dict(moue=0.5), sourcils=(-0.7, -0.9), paupieres=0.2)
    p.expression('endormi', sourcils=(-0.3, 0.2), paupieres=0.85)


def expressions_vraies(g, B, k=1.0, content=0.0, ravi=0.6):
    """Les expressions de la vraie bouche (d'après Barnabé). k : la taille du museau (1 pour une bouche de 6 cm de demi-largeur).
    content, ravi : de combien la mâchoire s'ouvre dans la joie et la grande joie."""
    p, coin, milieu = g.p, B.coin, B.coin(0, 0)
    deux = (1, -1)
    # Doux : les coins montent peu ; les joues et les yeux disent le reste (un grand rictus fait peur).
    p.retouche('sourire', [(coin(s), 0.05 * k, V(s * 0.004, 0.013, -0.003) * k) for s in deux] + [(g.joue(s), 0.075, V(0, 0.018, 0.006)) for s in deux])
    p.retouche('moue', [(coin(s), 0.055 * k, V(-s * 0.004, -0.032, 0.0) * k) for s in deux] + [(milieu, 0.045 * k, V(0, 0.007, 0.003) * k)]
               + [(g.joue(s), 0.06, V(0, -0.012, -0.002)) for s in deux])
    p.retouche('dents', [(milieu, 0.07 * k, V(0, -0.012, 0) * k, 'bas'), (milieu, 0.07 * k, V(0, 0.008, 0) * k, 'haut')])
    p.retouche('oh', [(coin(s), 0.07 * k, V(-s * 0.02, -0.012, 0.006) * k) for s in deux])
    regards(p, content=dict(retouches=dict(sourire=1.0), machoire=content), ravi=dict(retouches=dict(sourire=0.8, oh=0.35), machoire=ravi),
            surpris=dict(retouches=dict(oh=1.0), machoire=0.7), triste=dict(retouches=dict(moue=1.0)), fache=dict(retouches=dict(moue=1.0, dents=0.3)),
            peur=dict(retouches=dict(moue=0.7, dents=0.6), machoire=0.35))


def bouche_vraie(g, MU, r, couleur, *, large=0.68, courbe=0.2, **kw):
    """Une vraie bouche (fabrique/bouche.py) sous un museau rond posé en MU, de rayons r : elle remplace le sourire peint."""
    p, K, (rx, ry, rz) = g.p, g.K, r
    J = MU + V(0, -0.70 * ry, 0.004)
    p.forme(E('machoire', 'head', J, V(0.62 * rx, 0.42 * ry, 0.72 * rz), couleur=couleur), 'tete')
    p.depliage = 50.0         # à 60, l'intérieur de la bouche se replie sur les lèvres dans l'image : des taches
    y = -0.55
    B = p.bouche(['tete', 'masqueL', 'masqueR', 'masqueM', 'babineL', 'babineR', 'museau', 'machoire'], J + V(0, 0.008, -0.06), MU + V(0, y * ry, rz * math.sqrt(1 - y * y)),
                 largeur=large * rx, **{**dict(ouverture=0.5, parle=0.42, courbe=courbe, profondeur=0.06, pointu=0.85, portee=0.6, retrait=0.003, arrondi=0.003, tris=14000,
                                               dents=None, langue=dict(large=0.5, recul=0.02, hauteur=0.012),
                                               couleurs=dict(bouche=np.array([0.42, 0.13, 0.15]), levre=K['bouche'] * 0.6)), **kw})
    return B


def finir(g):
    """Les ancres, les amplitudes et les réglages de mouvement de Plume."""
    p, M = g.p, g.M
    p.ancre('cou', 'chest', centre=g.WAIST + V(0, 0.1, 0.004), rayon=0.198)
    p.ancre('corps', 'chest', centre=g.CHESTC, rayons=g.CHESTR)
    p.ancre('dos', 'chest', centre=g.CHESTC - Zf * g.CHESTR[2], normale=-Zf, rayons=g.CHESTR)
    pieds = {}
    for nom, s in SIDES:
        m = M[nom]
        pied, jambe = p.part('pied' + nom), p.part('jambe' + nom)
        pieds.update({'centre' + nom: pied.c, 'rayons' + nom: pied.r, 'cheville' + nom: m['an'], 'genou' + nom: m['kn'], 'jambe' + nom: [jambe.ra, jambe.rb]})
    # La place que prend la patte entière, pour les chaussures : celle de Plume, ou plus si le pied est plus grand (Caramel).
    pied = p.part('piedL')
    avant = pied.c[2] - M['L']['an'][2] + pied.r[2] + 0.003
    p.ancre('pieds', 'foot', **pieds, largeur=max(0.056, pied.r[0] + 0.002), longueur=max(0.105, avant), hauteur=0.07, tige=0.128, tasse=['pied'])
    p.amplitude('head', Xl, -0.3, 0.4)
    p.amplitude('head', Yu, -0.7, 0.7)
    p.amplitude('chest', Xl, -0.1, 0.3)
    for nom, s in SIDES:
        ch = p.info['bras'][nom]['charniere']
        p.amplitude('foreArm' + nom, ch, 0.0, 1.9)
        p.amplitude('upperArm' + nom, Zf, -s * 0.5, s * 1.6)
        p.amplitude('upperArm' + nom, Xl, -1.5, 0.6)
        p.amplitude('hand' + nom, ch, -0.7, 0.7)
    p.cou = dict(lacet=0.7, haut=0.3, bas=0.4)
    p.aisance.update(salut_haut=0.0, salut_pli=1.0, joie_haut=0.3, penche_bassin=0.6)
    p.pieces = []
    return p


def pattes(g, *, cuisse, pied, griffe):
    """Deux petites pattes rondes et leurs trois griffes, sur l'empreinte des pattes de Plume."""
    p, M = g.p, g.M
    for nom, s in SIDES:
        m = M[nom]
        hp, kn, an = m['hp'], m['kn'], m['an']
        p.forme(C('cuisse' + nom, 'thigh' + nom, hp, kn, 0.056, 0.036, couleur=cuisse, proxy='membre'))
        p.forme(C('jambe' + nom, 'shin' + nom, kn, an, 0.032, 0.03, couleur=cuisse, proxy='membre'))
        p.forme(E('pied' + nom, 'foot' + nom, an + V(0, -0.002, 0.03), V(0.05, 0.028, 0.066), couleur=pied, proxy='corps'))
        for j, a in enumerate((-0.5, 0.0, 0.5)):
            p.forme(E(f'griffe{j}{nom}', 'foot' + nom, an + V(0, -0.01, 0.026) + Ry(a) @ Zf * 0.066, V(0.012, 0.011, 0.017), R=Ry(a), couleur=griffe))


# ── Ce que plusieurs mascottes partagent (écrit après Pistache, quand le besoin est revenu) ──────────
PATTE = dict(xs=[-0.036, 0, 0.036], y=0.052, len=[0.036, 0.032], r=0.016, open=[0.06, 0.05], closed=[0.85, 0.9], splay=0.16, thumb=dict(x=0.05, y=0.01, z=0.002, len=0.044))
PLUMES = dict(xs=[-0.037, 0, 0.037], y=0.055, len=[0.05, 0.042], r=0.0145, open=[0.06, 0.05], closed=[0.85, 0.9], splay=0.16, thumb=dict(x=0.05, y=0.01, z=0.002, len=0.048))


def ventre_clair(g, fond, clair, largeur=0.165, haut=0.245, y=0.05):
    """La peinture du tronc : `fond(P)` partout, une plaque claire devant, la même pour le buste et le ventre."""
    def f(P):
        col = fond(P)
        dedans = (P[:, 2] > 0.03) & ((P[:, 0] / largeur) ** 2 + ((P[:, 1] - g.HIPS[1] - y) / haut) ** 2 < 1.0)
        col[dedans] = clair
        return col
    tronc(g, f, f)


def bras(g, haut, main, bout=None, plat=0.8, paint=None):
    """Deux bras ronds et leurs mains à trois doigts."""
    p = g.p
    for nom, s in SIDES:
        m = g.M[nom]
        d, Zp, sh, el, wr = m['d'], m['Zp'], m['sh'], m['el'], m['wr']
        kw = dict(paint=paint(sh, d)) if paint else dict(couleur=haut)
        p.forme(C('bras' + nom, 'upperArm' + nom, sh, el, 0.05, 0.046, plat=plat, face=Zp, proxy='membre', **kw))
        p.forme(C('avantbras' + nom, 'foreArm' + nom, el, wr - 0.02 * d, 0.046, 0.04, plat=plat, face=Zp, proxy='membre', **kw))
        p.main(nom, PATTE, paume=dict(r=(0.047, 0.04, 0.02), y=0.03, couleur=main), doigts=dict(couleur=main, bout=main if bout is None else bout), centre=0.05, demi=0.02)


def tete(g, couleur, masque, tour, joue, fond=None, comble=False):
    """La tête et le masque en léger relief, le tour des yeux et les joues roses peints."""
    p, on = g.p, g.on

    def joues(P, col):
        for s in (1, -1):
            col[ellipse(P, g.joue(s), euler(0.25, s * 0.76, 0), 0.034, 0.022, 0.03)] = joue
        return col

    def visage(P):
        col = np.tile(masque, (len(P), 1))
        for nom, s in SIDES:
            q = (P - g.oeil_c[nom]) @ g.oeil_r[nom]
            col[(np.hypot(q[:, 0], q[:, 1]) < VISIBLE + 0.006) & (np.abs(q[:, 2]) < 0.05)] = tour
        return joues(P, col)
    fond = fond or (lambda P: np.tile(couleur, (len(P), 1)))
    p.forme(E('tete', 'head', g.HEADC, g.HEADR, paint=lambda P: joues(P, fond(P)), proxy='corps'), 'tete')
    for nom, s in SIDES:
        p.forme(E('masque' + nom, 'head', on(s * 0.4, 0.04, 0.87), V(0.145, 0.148, 0.04), R=euler(-0.06, s * 0.42, 0), paint=visage), 'tete')
    if comble:                                                    # sans l'échancrure entre les deux disques
        p.forme(E('masqueM', 'head', on(0, 0.05, 0.86), V(0.12, 0.146, 0.04), R=Rx(-0.05), paint=visage), 'tete')
    return visage


def museau(g, couleur, trait, r=(0.092, 0.056, 0.07), y=-0.24, narine=None, sourire=True, bouche=None):
    """Un museau rond, son sourire peint, et la mâchoire juste dessous (sinon on voit deux bouches)."""
    p = g.p
    MU, (rx, ry, rz) = g.on(0, y, 0.93), r

    def peau(P):
        col = np.tile(couleur, (len(P), 1))
        q = P - MU
        devant = q[:, 2] > 0.0
        if narine is not None:
            for s in (1, -1):
                col[devant & (np.hypot((q[:, 0] - s * 0.34 * rx) / 1.35, q[:, 1] - 0.43 * ry) < 0.0085)] = narine
        if sourire and not g.vrai:
            arc = np.abs(q[:, 1] - ry * (-0.71 + 0.54 * (q[:, 0] / (0.63 * rx)) ** 2)) < 0.0036
            col[devant & arc & (np.abs(q[:, 0]) < 0.63 * rx)] = trait
        return col
    p.forme(E('museau', 'head', MU, V(*r), paint=peau, proxy='corps'), 'tete')
    if g.vrai:
        expressions_vraies(g, bouche_vraie(g, MU, r, couleur, **(bouche or {})), 0.63 * rx / 0.06)
        return MU
    J = MU + V(0, -0.70 * ry, 0.004)
    p.machoire(J + V(0, 0.004, -0.71 * rz), J + V(0, -0.008, 0.71 * rz), 0.42,
               [E('machoire', 'jaw', J, V(0.587 * rx, 0.357 * ry, 0.67 * rz), couleur=couleur, proxy='corps', partie='head')], tris=900)
    expressions(g, lambda s: MU + V(s * 0.565 * rx, -0.21 * ry, 0.74 * rz))
    return MU


def os_queue(g, pts):
    """Les os d'une queue ; rend celui de chaque boudin. Un seul dans l'aventure ; au jeu, un par boudin (tail, queue2, queue3), pour qu'elle ondule."""
    if not g.jeu:
        g.p.os('tail', pts[0], pts[-2] if len(pts) > 2 else pts[-1], 'hips')
        return ['tail'] * (len(pts) - 1)
    noms = ['tail', 'queue2', 'queue3'][:len(pts) - 1]
    for i, n in enumerate(noms):
        g.p.os(n, pts[i], pts[i + 1], 'hips' if i == 0 else noms[i - 1])
    return noms


def queue(g, pts, rayons, couleur, **kw):
    """Une queue en boudins bout à bout ; les points se comptent depuis le bas du dos."""
    T0 = g.HIPS + V(0, -0.05, -0.15)
    pts = [T0 + V(*q) for q in pts]
    noms = os_queue(g, pts)
    for i in range(len(pts) - 1):
        g.p.forme(C(f'queue{i}', noms[i], pts[i], pts[i + 1], rayons[i], rayons[i + 1], couleur=couleur, proxy='corps', partie='hips', **kw))
    return pts


def chaussons(g, jambe, pied, r=(0.056, 0.03, 0.074), z=0.032):
    """Deux jambes et de gros pieds ronds, sans griffes."""
    for nom, s in SIDES:
        m = g.M[nom]
        g.p.forme(C('cuisse' + nom, 'thigh' + nom, m['hp'], m['kn'], 0.056, 0.04, couleur=jambe, proxy='membre'))
        g.p.forme(C('jambe' + nom, 'shin' + nom, m['kn'], m['an'] + V(0, 0.012, 0), 0.036, 0.034, couleur=jambe, proxy='membre'))
        g.p.forme(E('pied' + nom, 'foot' + nom, m['an'] + V(0, 0, z), V(*r), couleur=pied, proxy='corps'))

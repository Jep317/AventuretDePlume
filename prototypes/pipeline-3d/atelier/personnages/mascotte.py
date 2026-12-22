# Le gabarit commun des mascottes du vestiaire (Pistache, Boulon, Gribouille…) quand elles vivent l'aventure
# à la place de Plume. Comme dans le jeu (CompanionKit.tsx : « même repère, mêmes ancrages »), elles ont TOUTES
# le squelette, les yeux, les ancres et les réglages de plume.py : elles tiennent donc partout où Plume tient
# (portes, bancs, bateau, caméras), et les pièces du vestiaire se posent aux mêmes endroits.
# Une mascotte = gabarit(), son tronc, ses bras, ses pattes, sa tête, yeux(), puis finir().
# Si une mesure change dans plume.py, la changer ici aussi.
import math
from types import SimpleNamespace

from fabrique.base import SIDES, C, E, Ry, Rz, V, Xl, Yu, Zf, euler
from fabrique.ouvrage import Personnage

VISIBLE = 0.066                                   # le rayon visible de l'œil, celui de Plume


def gabarit(ident, nom, **couleurs):
    """Le squelette et les volumes de Plume : rend tout ce qu'il faut pour poser les formes."""
    p = Personnage(ident, nom)
    p.depliage = 60.0         # à 78, le bras et le flanc se recouvraient dans l'image : des taches
    K = p.couleurs(**couleurs)
    M = p.bipede(cheville=0.03, hanche=(0.075, 0.085), cuisse=0.09, jambe=0.1, taille=0.13, cou=0.165, epaule=(0.205, 0.05), bras=0.16, avantbras=0.15,
                 main=0.09, pied=(0, -0.009, 0.08))
    H, W, N = p.HIPS, p.WAIST, p.NECK
    g = SimpleNamespace(p=p, K=K, M=M, HIPS=H, WAIST=W, NECK=N, long=0.31, yaw=0.36,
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


def yeux(g, *, sourcil, paupiere, repos=0.045):
    """Les sourcils et les yeux, à la place exacte de ceux de Plume (les lunettes du vestiaire s'y posent)."""
    p, K, on = g.p, g.K, g.on
    pose = {}
    for nom, s in SIDES:
        bc = on(s * g.yaw, 0.5, 1.15)
        BR = euler(-0.5, s * g.yaw, 0)
        p.os('brow' + nom, bc - BR @ V(0, 0, 0.03), bc + BR @ V(0, 0, 0.02), 'head')
        for j, a in enumerate((-0.45, -0.15, 0.15, 0.45)):
            p.forme(E(f'sourcil{j}{nom}', 'brow' + nom, bc + BR @ V(0.085 * math.sin(a), 0.085 * (math.cos(a) - 1), 0), V(0.018, 0.0105, 0.011), R=BR @ Rz(-a), couleur=sourcil, sig=0.004), 'tete')
        R = g.oeil_r[nom]
        o = p.oeil(nom, s, g.oeil_c[nom], R, (g.HEADC, g.HEADR), rayon=0.079, visible=VISIBLE, aplati=0.5, iris=(0.008, 0.0),
                   couleurs=dict(blanc=K['blanc'], iris=K['iris'], irisClair=K['irisLight'], pupille=K['pupil']), paupiere=dict(couleur=paupiere, repos=repos, ferme=0.075))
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
    p.ancre('pieds', 'foot', **pieds)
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

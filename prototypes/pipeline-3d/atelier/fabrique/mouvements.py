# La bibliothèque de mouvements du corps, la même pour tous les personnages.
#
# Un mouvement est écrit une fois, en poses sur le squelette commun, à partir des mesures du
# personnage (longueur des jambes, angle où ses bras pendent sans toucher son ventre). Il est
# donc refait pour chaque personnage au lieu d'être recopié de l'un à l'autre.
#
# Règles : chaque mouvement part de la pose debout et y revient (sauf les poses tenues, genre
# 'pose', qui s'arrêtent sur leur dernière image) ; les angles sont donnés autour d'axes du repère
# du personnage (x gauche, y haut, z avant) ; les mains qui touchent quelque chose ne sont pas ici,
# elles sont posées par le jeu (cinématique inverse) par-dessus le mouvement.
#
# genre : 'boucle' (tourne sans fin), 'pose' (on la dose de 0 à 1), 'geste' (se joue une fois).
import copy

from .base import SIDES, V, Xl, Yu, Zf


def _ajoute(pose, os_, rot=None, loc=None):
    e = pose.setdefault(os_, {})
    if rot:
        e.setdefault('rot', [])
        e['rot'] = list(e['rot']) + list(rot)
    if loc is not None:
        e['loc'] = loc
    return pose


def bibliotheque(p):
    """Rend les mouvements de la bibliothèque pour le personnage p."""
    debout = p.debout()
    N = lambda: copy.deepcopy(debout)
    k = (p.mes['cuisse'] + p.mes['jambe']) / 0.4               # tout ce qui déplace le bassin suit la longueur des jambes
    ch = {n: p.info['bras'][n]['charniere'] for n in 'LR'}
    out = []

    # repos : debout, il respire.
    souffle = N()
    _ajoute(souffle, 'chest', [(Xl, -0.025)])
    _ajoute(souffle, 'head', [(Xl, 0.02)])
    _ajoute(souffle, 'tail', [(Yu, 0.18)])
    for n, s in SIDES:
        _ajoute(souffle, 'upperArm' + n, [(Zf, s * 0.03)])
        _ajoute(souffle, 'ear' + n, [(Zf, -s * 0.06)])
    out.append(dict(nom='repos', genre='boucle', quoi='debout, il respire', images=[(0, N()), (45, souffle), (90, N())]))

    aise = p.aisance
    # pencher : il se penche en avant, le bassin recule pour garder l'équilibre.
    mi, penche = N(), N()
    pb = aise.get('penche_bassin', 1.0)                        # un corps court sur pattes plie moins au bassin, plus au buste
    _ajoute(mi, 'hips', [(Xl, 0.15 * pb)], (0, -0.006 * k, -0.036 * k))      # le bassin part le premier
    _ajoute(mi, 'chest', [(Xl, 0.09 + 0.15 * (1 - pb))])
    _ajoute(mi, 'head', [(Xl, -0.02)])
    _ajoute(mi, 'tail', [(Xl, 0.3)])
    _ajoute(mi, 'upperArmL', [(Xl, 0.12)])
    _ajoute(penche, 'hips', [(Xl, 0.26 * pb)], (0, -0.014 * k, -0.055 * k))
    _ajoute(penche, 'chest', [(Xl, 0.24 + 0.26 * (1 - pb))])
    _ajoute(penche, 'head', [(Xl, -0.12)])
    _ajoute(penche, 'tail', [(Xl, 0.4)])
    _ajoute(penche, 'upperArmL', [(Xl, 0.3)])
    _ajoute(penche, 'foreArmL', [(ch['L'], 0.25)])
    for n, s in SIDES:
        _ajoute(penche, 'ear' + n, [(Zf, s * 0.1)])
    out.append(dict(nom='pencher', genre='pose', quoi='penché en avant, le bassin recule', images=[(0, N()), (13, mi), (30, penche)]))

    # Lever un bras : on repart du repos de fabrication (bras à 45°), on vrille le bras pour que le
    # coude plie vers le haut, puis on le monte de `haut` au-dessus de l'horizontale.
    import math

    def leve(q, n, s, haut, pli, vrille=1.35, avant=0.0):
        b = p.info['bras'][n]
        d = (b['coude'] - b['epaule']) / math.dist(b['coude'], b['epaule'])
        q['upperArm' + n] = dict(rot=[(d, -s * vrille), (Zf, s * (p.mes['ecart_bras'] + haut)), (Yu, -s * avant)])
        q['foreArm' + n] = dict(rot=[(ch[n], pli)])
        q['hand' + n] = dict(rot=[])
        for i in (1, 2, 3):
            for ph in 'ab':
                if f'finger{i}{ph}{n}' in q:
                    q[f'finger{i}{ph}{n}'] = dict(rot=[(p.hinges[f'finger{i}{ph}{n}']['axe'], 0.02)])
        return q

    # saluer : la main droite monte à côté de la tête et s'agite.
    def salut(a):
        q = leve(N(), 'R', -1.0, aise['salut_haut'], aise['salut_pli'] + a)
        _ajoute(q, 'head', [(Zf, -0.07), (Yu, -0.08)])
        _ajoute(q, 'chest', [(Zf, 0.03)])
        return q
    out.append(dict(nom='saluer', genre='geste', quoi='la main droite monte et s\'agite',
                    images=[(0, N()), (16, salut(0.0)), (24, salut(-0.28)), (33, salut(0.2)), (42, salut(-0.28)), (51, salut(0.2)), (58, salut(0.0)), (76, N())]))

    # oui, non : la tête.
    def tete(x=0.0, y=0.0):
        q = N()
        _ajoute(q, 'head', [(Xl, x), (Yu, y)])
        return q
    out.append(dict(nom='oui', genre='geste', quoi='il hoche la tête', images=[(0, N()), (7, tete(x=0.2)), (15, tete(x=-0.05)), (23, tete(x=0.17)), (31, tete(x=-0.03)), (40, N())]))
    out.append(dict(nom='non', genre='geste', quoi='il secoue la tête', images=[(0, N()), (8, tete(y=0.3)), (20, tete(y=-0.3)), (32, tete(y=0.22)), (42, tete(y=-0.12)), (52, N())]))

    # joie : il se ramasse un peu, puis se grandit, les deux bras levés.
    bas, haut = N(), N()
    _ajoute(bas, 'hips', [(Xl, 0.06)], (0, -0.03 * k, -0.01 * k))
    _ajoute(bas, 'chest', [(Xl, 0.06)])
    _ajoute(haut, 'chest', [(Xl, -0.07)])
    _ajoute(haut, 'head', [(Xl, -0.12)])
    _ajoute(haut, 'tail', [(Xl, -0.3)])
    for n, s in SIDES:
        leve(haut, n, s, aise['joie_haut'], 0.45, vrille=1.2)
        _ajoute(haut, 'ear' + n, [(Zf, -s * 0.12)])
    haut2 = copy.deepcopy(haut)
    for n, s in SIDES:
        _ajoute(haut2, 'upperArm' + n, [(Zf, s * 0.12)])
    out.append(dict(nom='joie', genre='geste', quoi='il se grandit, les deux bras levés', images=[(0, N()), (8, bas), (18, haut), (27, haut2), (36, haut), (45, haut2), (62, N())]))

    # triste : la tête et les épaules tombent.
    t = N()
    _ajoute(t, 'hips', [(Xl, 0.05)], (0, -0.008 * k, -0.01 * k))
    _ajoute(t, 'chest', [(Xl, 0.13)])
    _ajoute(t, 'head', [(Xl, 0.2)])
    _ajoute(t, 'tail', [(Xl, 0.35)])
    for n, s in SIDES:
        _ajoute(t, 'ear' + n, [(Zf, s * 0.16)])
    out.append(dict(nom='triste', genre='pose', quoi='la tête et les épaules tombent', images=[(0, N()), (24, t)]))
    return out

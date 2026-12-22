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
import math

from .base import SIDES, V, Xl, Yu, Zf


def _ajoute(pose, os_, rot=None, loc=None):
    e = pose.setdefault(os_, {})
    if rot:
        e.setdefault('rot', [])
        e['rot'] = list(e['rot']) + list(rot)
    if loc is not None:
        e['loc'] = loc
    return pose


# Les réglages qui dépendent du corps, par défaut. Un personnage les change dans p.aisance
# (ex. un ventre rond empêche de s'accroupir aussi bas). Angles en radians, profondeurs en part
# de la longueur des jambes.
AISANCE = dict(
    hausser=0.28,        # de combien les bras s'écartent quand il hausse les épaules
    etirer_haut=0.95,    # jusqu'où les bras montent quand il s'étire (au-dessus de l'horizontale)
    sursaut=0.55,        # de combien les bras s'écartent au sursaut
    incliner=0.38,       # de combien le buste plonge quand il salue en s'inclinant
    accroupi=0.32,       # de combien le bassin descend, en part de la longueur des jambes
    accroupi_bras=0.7,   # les bras vont devant pour garder l'équilibre
    pointer_haut=-0.05,  # le bras tendu qui montre : un peu sous l'horizontale
    pointer_avant=1.25,  # de combien le bras passe du côté vers l'avant
    trepigner=0.07,      # de combien le bassin roule d'une jambe sur l'autre en trépignant
    balancer=0.05,       # de combien le bassin roule d'un pied sur l'autre
    derriere=1.0,        # de combien il se retourne en tout (bassin, buste, tête) pour regarder derrière lui
    battre_bas=-0.55,    # battre des ailes : le bras au plus bas (sous l'horizontale)
    battre_haut=0.35,    # et au plus haut (au-dessus de l'horizontale)
    pencher_bras=0.3,    # penché, de combien le bras gauche part en avant (plus : la main passe devant la cuisse)
    pencher_ecart=0.0,
    # Les gestes de caractère (seulement pour qui les demande dans p.gestes) :
    applaudir_avant=1.15,  # applaudir : de combien les bras passent devant
    applaudir_pli=0.75,    # le pli des coudes
    applaudir_serre=0.26,  # de combien les bras se referment l'un vers l'autre (plus : les mains se touchent)
    timide_pli=1.0,        # timide ou rieur : les avant-bras repliés, les mains devant le ventre
    timide_avant=0.45,     # de combien les bras passent devant pour que les mains ne touchent pas le ventre
    timide_ecart=0.2,      # de combien les bras restent écartés (les mains proches sans se toucher)
    expliquer_avant=0.95,  # expliquer : de combien le bras passe devant (la main loin de la tête)
    expliquer_pli=1.35,    # et le pli du coude (l'index devant l'épaule)   # penché ou incliné, de combien les deux bras s'écartent du corps (corps mince : mains loin des cuisses)
    ecouter_haut=-0.15,    # écouter : la main monte jusqu'à l'oreille (sous l'horizontale : le coude reste bas)
    ecouter_pli=1.55,      # le pli du coude (la main près de la tempe, sans la toucher)
    ecouter_avant=0.35,    # de combien le bras passe devant
    prevenir_doigt=0.14,   # prévenir : de combien l'index levé va de gauche à droite (« non, non »)
    flute_haut=-0.9,       # jouer de la flûte : la main qui tient la flûte (p.tient) monte sous le menton
    flute_pli=1.5,         # le pli du coude
    flute_avant=1.3,       # de combien le bras passe devant
    flute_vrille=1.35,      # la vrille du bras (la flûte debout devant la bouche)
    flute_poignet=0.0,     # le poignet plié vers la bouche
    flute_gauche=-0.3,     # l'autre main vient devant la poitrine, sous celle qui tient la flûte
    flute_pli_gauche=1.4,
    flute_avant_gauche=1.0,
    boule_bas=0.3,         # se mettre en boule : de combien le bassin descend, en part de la longueur des jambes
    boule_penche=0.8,      # de combien le buste plonge
    boule_bras=-0.9,       # les bras serrés devant, autour des genoux (sous l'horizontale)
    boule_pli=1.2,         # le pli des coudes
    boule_avant=1.1,       # de combien les bras passent devant
)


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

    aise = dict(AISANCE, **p.aisance)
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
    _ajoute(penche, 'upperArmL', [(Xl, aise['pencher_bras'])])
    _ajoute(penche, 'foreArmL', [(ch['L'], 0.25)])
    if aise['pencher_ecart']:
        for n, s in SIDES:
            _ajoute(mi, 'upperArm' + n, [(Zf, s * aise['pencher_ecart'] * 0.5)])
            _ajoute(penche, 'upperArm' + n, [(Zf, s * aise['pencher_ecart'])])
    for n, s in SIDES:
        _ajoute(penche, 'ear' + n, [(Zf, s * 0.1)])
    out.append(dict(nom='pencher', genre='pose', quoi='penché en avant, le bassin recule', images=[(0, N()), (13, mi), (30, penche)]))

    # Lever un bras : on repart du repos de fabrication (bras à 45°), on vrille le bras pour que le
    # coude plie vers le haut, puis on le monte de `haut` au-dessus de l'horizontale.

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

    # ── Les mouvements sans contact ajoutés le 20/12 ─────────────────────────────────────────

    def doigts(q, n, ouverts=(1, 2, 3), angle=0.02):
        """Ouvre les doigts nommés, ferme les autres (charnières de la main)."""
        for i in (1, 2, 3):
            for ph in 'ab':
                h = p.hinges.get(f'finger{i}{ph}{n}')
                if h:
                    q[f'finger{i}{ph}{n}'] = dict(rot=[(h['axe'], angle if i in ouverts else h['a'] * 0.9)])
        return q

    # hausser les épaules : « je ne sais pas ». Les bras s'écartent, les avant-bras s'ouvrent paumes en
    # l'air, la tête penche et rentre un peu.
    def hausse(a):
        q = N()
        _ajoute(q, 'chest', [(Xl, -0.03 * a)])
        _ajoute(q, 'head', [(Zf, 0.12 * a), (Xl, 0.06 * a)])
        for n, s in SIDES:
            b = p.info['bras'][n]
            d = (b['coude'] - b['epaule']) / math.dist(b['coude'], b['epaule'])
            _ajoute(q, 'upperArm' + n, [(Zf, s * aise['hausser'] * a), (Xl, -0.15 * a)])
            _ajoute(q, 'foreArm' + n, [(ch[n], 0.55 * a), (d, -s * 0.9 * a)])
            _ajoute(q, 'hand' + n, [(ch[n], -0.35 * a)])
            _ajoute(q, 'ear' + n, [(Zf, s * 0.08 * a)])
        return q
    out.append(dict(nom='hausser', genre='geste', quoi='il hausse les épaules : « je ne sais pas »',
                    images=[(0, N()), (10, hausse(1.0)), (26, hausse(0.9)), (44, N())]))

    # s'étirer : les deux bras montent au-dessus de la tête, le buste part un peu en arrière.
    def etire(a):
        q = N()
        for n, s in SIDES:
            leve(q, n, s, aise['etirer_haut'] * a + (1 - a) * 0.3, 0.12 + 0.3 * (1 - a), vrille=1.2)
            _ajoute(q, 'ear' + n, [(Zf, -s * 0.1)])
        _ajoute(q, 'hips', [(Xl, -0.03 * a)], (0, 0.004 * k * a, 0))
        _ajoute(q, 'chest', [(Xl, -0.08 * a)])
        _ajoute(q, 'head', [(Xl, -0.14 * a)])
        _ajoute(q, 'tail', [(Xl, -0.3 * a)])
        return q
    out.append(dict(nom='etirer', genre='geste', quoi='il s\'étire, les bras au-dessus de la tête',
                    images=[(0, N()), (18, etire(0.6)), (34, etire(1.0)), (58, etire(1.0)), (84, N())]))

    # sursauter : le corps se rejette en arrière, les bras s'écartent, puis il se remet.
    def sursaut(a):
        q = N()
        _ajoute(q, 'hips', [(Xl, -0.03 * a)], (0, -0.012 * k * a, 0))
        _ajoute(q, 'chest', [(Xl, -0.1 * a)])
        _ajoute(q, 'head', [(Xl, -0.12 * a)])
        _ajoute(q, 'tail', [(Xl, -0.5 * a)])
        for n, s in SIDES:
            _ajoute(q, 'upperArm' + n, [(Zf, s * aise['sursaut'] * a), (Xl, -0.2 * a)])
            _ajoute(q, 'foreArm' + n, [(ch[n], 0.5 * a)])
            _ajoute(q, 'hand' + n, [(ch[n], -0.4 * a)])
            _ajoute(q, 'ear' + n, [(Zf, -s * 0.2 * a)])
            doigts(q, n, angle=-0.05 * a + 0.22 * (1 - a))
        return q
    out.append(dict(nom='sursauter', genre='geste', quoi='il sursaute, les bras écartés',
                    images=[(0, N()), (4, sursaut(1.0)), (12, sursaut(0.85)), (22, sursaut(0.3)), (36, N())]))

    # s'incliner : il salue en courbant le buste, la tête suit, les bras pendent.
    def incline(a):
        q = N()
        _ajoute(q, 'hips', [(Xl, 0.12 * a)], (0, -0.006 * k * a, -0.03 * k * a))
        _ajoute(q, 'chest', [(Xl, aise['incliner'] * a)])
        _ajoute(q, 'head', [(Xl, 0.12 * a)])
        _ajoute(q, 'tail', [(Xl, 0.35 * a)])
        for n, s in SIDES:
            _ajoute(q, 'upperArm' + n, [(Xl, 0.25 * a), (Zf, s * aise['pencher_ecart'] * a)])       # les bras restent pendants malgré le buste
            _ajoute(q, 'ear' + n, [(Zf, s * 0.12 * a)])
        return q
    out.append(dict(nom='incliner', genre='geste', quoi='il s\'incline pour saluer',
                    images=[(0, N()), (16, incline(1.0)), (36, incline(1.0)), (56, N())]))

    # s'accroupir : le bassin descend et recule, les genoux plient (les pieds restent posés), le
    # buste se penche, les bras vont devant pour l'équilibre. Pose dosée : u=1 tout en bas.
    def accroupi(a):
        q = N()
        L = p.mes['cuisse'] + p.mes['jambe']
        _ajoute(q, 'hips', [(Xl, 0.22 * a)], (0, -aise['accroupi'] * L * a, -0.12 * aise['accroupi'] * L * a))
        _ajoute(q, 'chest', [(Xl, 0.12 * a)])
        _ajoute(q, 'head', [(Xl, -0.3 * a)])
        _ajoute(q, 'tail', [(Xl, -0.2 * a)])
        for n, s in SIDES:
            _ajoute(q, 'upperArm' + n, [(Xl, -aise['accroupi_bras'] * a), (Zf, s * 0.12 * a)])
            _ajoute(q, 'foreArm' + n, [(ch[n], 0.2 * a)])
        return q
    out.append(dict(nom='accroupir', genre='pose', quoi='il s\'accroupit, les pieds restent posés',
                    images=[(0, N()), (12, accroupi(0.5)), (24, accroupi(1.0))]))

    # montrer devant soi : un bras se tend vers l'avant, l'index tendu, le buste et la tête suivent.
    for n, s in SIDES:
        def pointe(n=n, s=s):
            q = leve(N(), n, s, aise['pointer_haut'], 0.08, vrille=1.35, avant=aise['pointer_avant'])
            doigts(q, n, ouverts=(1,))
            _ajoute(q, 'chest', [(Yu, s * 0.1)])
            _ajoute(q, 'head', [(Yu, s * 0.08), (Xl, -0.04)])
            return q
        mi = N()
        _ajoute(mi, 'upperArm' + n, [(Xl, -0.6)])
        _ajoute(mi, 'foreArm' + n, [(ch[n], 0.5)])
        out.append(dict(nom='montrer' + n, genre='pose', quoi=f'il montre devant lui de la main {"gauche" if n == "L" else "droite"}',
                        images=[(0, N()), (10, mi), (22, pointe())]))

    # trépigner : d'impatience, il passe vite d'une jambe sur l'autre, les poings serrés. Les pieds
    # restent posés (le jeu les garde au sol) : c'est le bassin qui roule et rebondit.
    def trepigne(c):
        q = N()
        r = aise['trepigner']
        _ajoute(q, 'hips', [(Zf, c * r)], (c * 0.008 * k, -0.018 * k, 0))
        _ajoute(q, 'chest', [(Zf, -c * r * 0.8), (Xl, 0.05)])
        _ajoute(q, 'head', [(Zf, c * 0.04), (Xl, 0.06)])
        _ajoute(q, 'tail', [(Yu, c * 0.25)])
        for n, s in SIDES:
            _ajoute(q, 'upperArm' + n, [(Zf, s * 0.08)])        # les bras raides, un peu écartés du ventre
            _ajoute(q, 'foreArm' + n, [(ch[n], 0.15)])
            doigts(q, n, ouverts=())
        return q
    images = [(0, N())]
    for i in range(6):
        images.append((6 + 8 * i, trepigne(1 if i % 2 == 0 else -1)))
    images.append((60, N()))
    out.append(dict(nom='trepigner', genre='geste', quoi='il trépigne d\'impatience', images=images))

    # se balancer : d'un pied sur l'autre, sans fin (attendre, rêvasser).
    def balance(c):
        q = N()
        r = aise['balancer']
        _ajoute(q, 'hips', [(Zf, -c * r)], (c * 0.012 * k, -0.004 * k, 0))
        _ajoute(q, 'chest', [(Zf, c * r * 1.3)])
        _ajoute(q, 'head', [(Zf, -c * r * 0.6)])
        _ajoute(q, 'tail', [(Yu, -c * 0.2)])
        for n, s in SIDES:
            _ajoute(q, 'upperArm' + n, [(Zf, -c * 0.04)])
        return q
    out.append(dict(nom='balancer', genre='boucle', quoi='il se balance d\'un pied sur l\'autre',
                    images=[(0, N()), (30, balance(1)), (90, balance(-1)), (120, N())]))

    # battre des ailes (ou des bras) : d'excitation, pour annoncer une nouvelle. Les bras s'écartent
    # sur les côtés et battent vite, la tête se lève, le buste se grandit ; les pieds restent posés.
    def bat(c):
        q = N()
        _ajoute(q, 'chest', [(Xl, -0.06)])
        _ajoute(q, 'head', [(Xl, -0.1)])
        _ajoute(q, 'tail', [(Xl, -0.3 + 0.15 * c)])
        for n, s in SIDES:
            leve(q, n, s, aise['battre_bas'] + (aise['battre_haut'] - aise['battre_bas']) * c, 0.15 + 0.2 * (1 - c), vrille=1.2)
            _ajoute(q, 'ear' + n, [(Zf, -s * 0.15 * c)])
        return q
    images = [(0, N()), (6, bat(0.0))]
    for i in range(4):
        images += [(10 + 8 * i, bat(1.0)), (14 + 8 * i, bat(0.0))]
    images.append((54, N()))
    out.append(dict(nom='battre', genre='geste', quoi='il bat des bras (des ailes) d\'excitation', images=images))

    # regarder derrière soi : par-dessus l'épaule gauche, le bassin, le buste puis la tête tournent.
    r = aise['derriere']
    der = N()
    _ajoute(der, 'hips', [(Yu, 0.15 * r)])
    _ajoute(der, 'chest', [(Yu, 0.35 * r)])
    _ajoute(der, 'head', [(Yu, min(p.cou['lacet'], 0.6 * r)), (Xl, -0.05)])
    _ajoute(der, 'upperArmL', [(Xl, 0.15)])
    _ajoute(der, 'upperArmR', [(Xl, -0.15)])
    _ajoute(der, 'tail', [(Yu, -0.3)])
    out.append(dict(nom='derriere', genre='pose', quoi='il regarde derrière lui, par-dessus l\'épaule gauche',
                    images=[(0, N()), (10, _ajoute(N(), 'head', [(Yu, 0.3)])), (26, der)]))
    out += caractere(p, N, k, ch, aise, leve, doigts)
    if getattr(p, 'nage', False):
        out += nage(p, N, aise, k, ch)
    # Une main qui tient un objet porté en permanence (p.tient = 'R' : Pépin et sa flûte) reste fermée
    # dans tous les mouvements, pouce compris : l'objet ne flotte jamais dans une main ouverte.
    tient = getattr(p, 'tient', None)
    if tient:
        for m in out:
            for _, q in m['images']:
                doigts(q, tient, ouverts=())
                h = p.hinges.get('thumb' + tient)
                if h:
                    q['thumb' + tient] = dict(rot=[(h['axe'], h['a'])])
    return out


def caractere(p, N, k, ch, aise, leve, doigts):
    """Les gestes de caractère (21/12, les enfants du meunier) : chacun ne les a que s'il les demande
    dans p.gestes, pour ne pas changer les essais des personnages déjà faits."""
    voulus = set(getattr(p, 'gestes', ()))
    out = []

    # applaudir : les bras passent devant, les mains se rapprochent et s'écartent vite, la tête suit.
    def clap(c, joie=1.0):
        q = N()
        _ajoute(q, 'chest', [(Xl, -0.03 * joie)])
        _ajoute(q, 'head', [(Xl, -0.08 * joie)])
        for n, s in SIDES:
            leve(q, n, s, -0.25, aise['applaudir_pli'], vrille=0.9, avant=aise['applaudir_avant'])
            _ajoute(q, 'upperArm' + n, [(Yu, -s * aise['applaudir_serre'] * c)])
            _ajoute(q, 'ear' + n, [(Zf, -s * 0.1 * joie)])
        return q
    if 'applaudir' in voulus:
        images = [(0, N()), (10, clap(0.0))]
        for i in range(5):
            images += [(14 + 8 * i, clap(1.0)), (18 + 8 * i, clap(0.25))]
        images.append((70, N()))
        out.append(dict(nom='applaudir', genre='geste', quoi='il applaudit, les mains devant lui', images=images))

    # expliquer : l'index levé devant l'épaule (« Écoute bien ! »), la main bat la mesure, la tête penche.
    def explique(c):
        q = leve(N(), 'R', -1.0, -0.2, aise['expliquer_pli'] + 0.15 * c, vrille=1.35, avant=aise['expliquer_avant'])
        doigts(q, 'R', ouverts=(1,))
        _ajoute(q, 'head', [(Zf, 0.06), (Xl, -0.04 + 0.04 * c)])
        _ajoute(q, 'chest', [(Yu, -0.06), (Xl, -0.02)])
        _ajoute(q, 'tail', [(Yu, 0.2 * c)])
        return q
    if 'expliquer' in voulus:
        out.append(dict(nom='expliquer', genre='geste', quoi='il explique, l\'index levé',
                        images=[(0, N()), (12, explique(0.0)), (20, explique(1.0)), (28, explique(0.0)), (36, explique(1.0)), (48, explique(0.3)), (66, N())]))

    # hourra : il se ramasse, puis se détend et lève le poing droit bien haut, deux fois.
    def ramasse():
        q = N()
        L = p.mes['cuisse'] + p.mes['jambe']
        _ajoute(q, 'hips', [(Xl, 0.12)], (0, -0.1 * L, -0.012 * L))
        _ajoute(q, 'chest', [(Xl, 0.1)])
        _ajoute(q, 'head', [(Xl, -0.08)])
        for n, s in SIDES:
            _ajoute(q, 'upperArm' + n, [(Xl, -0.25)])
            _ajoute(q, 'foreArm' + n, [(ch[n], 0.6)])
            doigts(q, n, ouverts=())
        return q

    def poing(c):
        q = leve(N(), 'R', -1.0, aise['joie_haut'] + 0.15 * c, 0.2 + 0.3 * (1 - c), vrille=1.2)
        doigts(q, 'R', ouverts=())
        _ajoute(q, 'upperArmL', [(Xl, -0.2)])
        _ajoute(q, 'foreArmL', [(ch['L'], 0.9)])
        doigts(q, 'L', ouverts=())
        _ajoute(q, 'chest', [(Xl, -0.06), (Zf, 0.05)])
        _ajoute(q, 'head', [(Xl, -0.12)])
        _ajoute(q, 'tail', [(Xl, -0.4)])
        for n, s in SIDES:
            _ajoute(q, 'ear' + n, [(Zf, -s * 0.15)])
        return q
    if 'hourra' in voulus:
        out.append(dict(nom='hourra', genre='geste', quoi='il se ramasse puis lève le poing : « hourra ! »',
                        images=[(0, N()), (9, ramasse()), (16, poing(1.0)), (23, poing(0.3)), (30, poing(1.0)), (40, poing(0.6)), (58, N())]))

    # Les mains jointes devant le ventre (sans se toucher) : pour timide et rire.
    def mains_devant(q, pli=None):
        for n, s in SIDES:
            _ajoute(q, 'upperArm' + n, [(Xl, -aise['timide_avant']), (Zf, s * aise['timide_ecart'])])
            _ajoute(q, 'foreArm' + n, [(ch[n], (aise['timide_pli'] if pli is None else pli))])
            _ajoute(q, 'hand' + n, [(ch[n], -0.2)])
        return q

    # timide : la tête baissée et penchée, les épaules rentrées, les mains devant, il se tortille.
    def timide(c):
        q = mains_devant(N())
        _ajoute(q, 'hips', [(Zf, -c * 0.04), (Yu, c * 0.12)], (c * 0.006 * k, -0.004 * k, 0))
        _ajoute(q, 'chest', [(Xl, 0.06), (Zf, c * 0.05)])
        _ajoute(q, 'head', [(Xl, 0.16), (Zf, 0.14), (Yu, -0.1 * c)])
        _ajoute(q, 'tail', [(Yu, -c * 0.3)])
        for n, s in SIDES:
            _ajoute(q, 'ear' + n, [(Zf, s * 0.12)])
        return q
    if 'timide' in voulus:
        out.append(dict(nom='timide', genre='geste', quoi='il est timide : tête baissée, mains devant, il se tortille',
                        images=[(0, N()), (14, timide(0.0)), (30, timide(1.0)), (50, timide(-1.0)), (70, timide(1.0)), (86, timide(0.0)), (104, N())]))

    # rire : plié en avant, les mains devant le ventre, les épaules sautent, la tête part en arrière.
    def rit(c):
        q = mains_devant(N(), pli=aise['timide_pli'] * 0.9)
        _ajoute(q, 'hips', [(Xl, 0.06)], (0, -0.006 * k - 0.004 * k * c, -0.008 * k))
        _ajoute(q, 'chest', [(Xl, 0.16 + 0.07 * c)])
        _ajoute(q, 'head', [(Xl, -0.2 + 0.12 * c), (Zf, 0.06)])
        _ajoute(q, 'tail', [(Yu, 0.3 * c)])
        for n, s in SIDES:
            _ajoute(q, 'ear' + n, [(Zf, -s * 0.08 * c)])
        return q
    # écouter : la main droite en cornet près de l'oreille, la tête penchée pour tendre l'oreille ; un petit
    # hochement quand on a entendu.
    def ecoute(c, hoche=0.0):
        q = leve(N(), 'R', -1.0, aise['ecouter_haut'], aise['ecouter_pli'], vrille=1.35, avant=aise['ecouter_avant'])
        doigts(q, 'R', ouverts=(1, 2, 3), angle=0.35)
        _ajoute(q, 'head', [(Zf, 0.12 * c), (Xl, 0.05 * c + hoche)])
        _ajoute(q, 'chest', [(Zf, 0.03 * c)])
        for n, s in SIDES:
            _ajoute(q, 'ear' + n, [(Zf, -s * 0.15 * c)])
        return q
    if 'ecouter' in voulus:
        out.append(dict(nom='ecouter', genre='geste', quoi='il écoute, la main en cornet près de l\'oreille',
                        images=[(0, N()), (16, ecoute(0.3)), (26, ecoute(1.0)), (52, ecoute(1.0)), (58, ecoute(1.0, 0.07)), (64, ecoute(1.0)), (80, N())]))

    # prévenir : « pas avant la marée haute ! ». L'index levé devant l'épaule fait non de gauche à droite,
    # la tête fait non avec lui, le buste se redresse un peu ; le visage reste aimable.
    def previent(c):
        q = leve(N(), 'R', -1.0, -0.2, aise['expliquer_pli'], vrille=1.35, avant=aise['expliquer_avant'])
        doigts(q, 'R', ouverts=(1,))
        _ajoute(q, 'upperArmR', [(Yu, aise['prevenir_doigt'] * c)])
        _ajoute(q, 'head', [(Yu, 0.1 * c), (Xl, -0.03)])
        _ajoute(q, 'chest', [(Xl, -0.03)])
        return q
    if 'prevenir' in voulus:
        images = [(0, N()), (12, previent(0.0))]
        for i in range(3):
            images += [(18 + 12 * i, previent(1.0)), (24 + 12 * i, previent(-1.0))]
        images += [(56, previent(0.0)), (72, N())]
        out.append(dict(nom='prevenir', genre='geste', quoi='il prévient, l\'index levé qui fait non', images=images))

    # jouer de la flûte (p.tient : la main qui tient la flûte) : cette main monte sous le menton, la flûte
    # debout contre la bouche, l'autre main vient devant la poitrine ; la tête et le buste se balancent en mesure.
    tf = getattr(p, 'tient', None) or 'R'
    sf = 1.0 if tf == 'L' else -1.0
    af = 'L' if tf == 'R' else 'R'

    def flute(c, bal=0.0):
        q = leve(N(), tf, sf, aise['flute_haut'], aise['flute_pli'] * c, vrille=aise['flute_vrille'] * c + 1.35 * (1 - c), avant=aise['flute_avant'] * c)
        _ajoute(q, 'hand' + tf, [(ch[tf], aise['flute_poignet'] * c)])
        leve(q, af, -sf, aise['flute_haut'] + aise['flute_gauche'], aise['flute_pli_gauche'] * c, vrille=1.35, avant=aise['flute_avant_gauche'] * c)
        doigts(q, af, ouverts=(), angle=0.02)
        _ajoute(q, 'head', [(Xl, 0.08 * c), (Zf, 0.07 * bal)])
        _ajoute(q, 'chest', [(Zf, 0.03 * bal), (Xl, 0.02 * c)])
        _ajoute(q, 'hips', [(Zf, -0.015 * bal)])
        for n, s in SIDES:
            _ajoute(q, 'ear' + n, [(Zf, s * 0.06 * c)])
        return q
    if 'flute' in voulus:
        images = [(0, N()), (14, flute(0.6)), (22, flute(1.0))]
        for i in range(4):
            images += [(34 + 24 * i, flute(1.0, 1.0)), (46 + 24 * i, flute(1.0, -1.0))]
        images += [(138, flute(1.0)), (148, flute(0.6)), (162, N())]
        out.append(dict(nom='flute', genre='geste', quoi='il joue de la flûte en se balançant', images=images))

    # se cacher : surpris, il se met en boule (accroupi tout bas, le buste plié sur les genoux, la tête
    # rentrée, les bras serrés devant) ; il reste caché, risque un œil, puis se relève d'un coup pour filer
    # (le déplacement est celui du tableau, pas du geste).
    def boule(c, oeil=0.0):
        q = N()
        L = p.mes['cuisse'] + p.mes['jambe']
        _ajoute(q, 'hips', [(Xl, 0.25 * c)], (0, -aise['boule_bas'] * L * c, 0.1 * L * c))   # le bassin recule : il ne s'assoit pas sur ses talons
        _ajoute(q, 'chest', [(Xl, aise['boule_penche'] * c)])
        _ajoute(q, 'head', [(Xl, (0.45 - 0.55 * oeil) * c), (Yu, 0.15 * oeil)])
        _ajoute(q, 'tail', [(Xl, 0.3 * c)])
        for n, s in SIDES:
            leve(q, n, s, aise['boule_bras'] * c - 1.0 * (1 - c), aise['boule_pli'] * c, vrille=1.35 * c + 0.75 * (1 - c), avant=aise['boule_avant'] * c)
            _ajoute(q, 'ear' + n, [(Zf, s * 0.2 * c)])
            doigts(q, n, ouverts=())
        return q
    def file(c):
        q = N()
        _ajoute(q, 'hips', [(Xl, 0.12 * c)], (0, -0.04 * k * c, 0))
        _ajoute(q, 'chest', [(Xl, 0.2 * c)])
        _ajoute(q, 'head', [(Xl, -0.15 * c)])
        for n, s in SIDES:
            _ajoute(q, 'upperArm' + n, [(Zf, s * 0.3 * c)])      # les bras écartés : il détale
            _ajoute(q, 'foreArm' + n, [(ch[n], 0.3 * c)])
        return q
    if 'cacher' in voulus:
        out.append(dict(nom='cacher', genre='geste', quoi='il se met en boule, risque un œil, puis file',
                        images=[(0, N()), (6, boule(0.3)), (14, boule(1.0)), (50, boule(1.0)), (60, boule(1.0, 1.0)), (80, boule(1.0, 1.0)),
                                (88, boule(1.0)), (100, boule(1.0)), (106, boule(0.7)), (112, boule(0.35)), (120, file(1.0)), (132, file(1.0)), (146, N())]))

    if 'rire' in voulus:
        images = [(0, N()), (10, rit(0.0))]
        for i in range(5):
            images += [(14 + 6 * i, rit(1.0)), (17 + 6 * i, rit(0.0))]
        images.append((60, N()))
        out.append(dict(nom='rire', genre='geste', quoi='il rit, plié en deux', images=images))
    out += gags(p, N, k, voulus)
    out += chantier(p, N, k, ch, aise, leve, doigts, voulus)
    return out


def gags(p, N, k, voulus):
    """Les petits gags sans paroles (22/12, « de l'humour chez les personnages ») : seulement pour qui les
    demande dans p.gestes. Ils ne bougent que le buste, la tête, les oreilles et la queue (jamais les bras) :
    rien ne peut traverser, même assis, plâtré ou une sacoche à l'épaule. Le jeu les enchaîne (src/gags.ts)."""
    out = []
    lacet = min(p.cou['lacet'], 0.5)

    # hmpf : le menton monte, la tête se détourne d'un coup, le buste se gonfle ; puis un coup d'œil en coin
    # vers celui qu'il boude (la tête revient à moitié), et il se remet. Le grognon vexé pour rire.
    def hmpf(u, coin=0.0):
        q = N()
        _ajoute(q, 'chest', [(Xl, -0.07 * u), (Yu, 0.12 * u * (1 - 0.5 * coin))])
        _ajoute(q, 'head', [(Yu, lacet * u * (1 - 0.55 * coin)), (Xl, -0.2 * u * (1 - 0.3 * coin))])
        _ajoute(q, 'tail', [(Yu, 0.35 * u)])
        for n, s in SIDES:
            _ajoute(q, 'ear' + n, [(Zf, -s * 0.12 * u)])
        return q
    if 'hmpf' in voulus:
        out.append(dict(nom='hmpf', genre='geste', quoi='« hmpf ! » : le nez en l\'air, la tête détournée, un coup d\'œil en coin',
                        images=[(0, N()), (6, hmpf(1.05)), (10, hmpf(1.0)), (40, hmpf(1.0)), (48, hmpf(1.0, 1.0)), (62, hmpf(1.0, 1.0)),
                                (68, hmpf(1.0)), (84, hmpf(1.0)), (100, N())]))

    # somnoler (pose dosée) : la tête tombe en avant, le buste s'affaisse, les oreilles retombent. Le jeu la
    # monte lentement, ferme les yeux, puis la lâche d'un coup avec un sursaut : il pique du nez.
    def dort(u):
        q = N()
        _ajoute(q, 'hips', [(Xl, 0.03 * u)], (0, -0.004 * k * u, 0))
        _ajoute(q, 'chest', [(Xl, 0.1 * u), (Zf, 0.03 * u)])
        _ajoute(q, 'head', [(Xl, 0.34 * u), (Zf, 0.1 * u)])
        _ajoute(q, 'tail', [(Xl, 0.3 * u)])
        for n, s in SIDES:
            _ajoute(q, 'ear' + n, [(Zf, s * 0.16 * u)])
        return q
    if 'somnoler' in voulus:
        out.append(dict(nom='somnoler', genre='pose', quoi='il somnole : la tête tombe, les oreilles retombent',
                        images=[(0, N()), (14, dort(0.5)), (30, dort(1.0))]))

    # éternuer : « ah… ah… » la tête part en arrière deux fois, les oreilles se dressent ; « tchoum ! » la tête
    # et le buste plongent d'un coup, la queue fouette ; un petit rebond, et il se remet.
    def ah(u):
        q = N()
        _ajoute(q, 'chest', [(Xl, -0.07 * u)])
        _ajoute(q, 'head', [(Xl, -0.2 * u)])
        _ajoute(q, 'tail', [(Xl, -0.3 * u)])
        for n, s in SIDES:
            _ajoute(q, 'ear' + n, [(Zf, -s * 0.18 * u)])
        return q

    def tchoum(u):
        q = N()
        _ajoute(q, 'hips', [(Xl, 0.05 * u)], (0, -0.006 * k * u, 0))
        _ajoute(q, 'chest', [(Xl, 0.16 * u)])
        _ajoute(q, 'head', [(Xl, 0.3 * u)])
        _ajoute(q, 'tail', [(Xl, 0.5 * u)])
        for n, s in SIDES:
            _ajoute(q, 'ear' + n, [(Zf, s * 0.2 * u)])
        return q
    if 'eternuer' in voulus:
        out.append(dict(nom='eternuer', genre='geste', quoi='« ah… ah… tchoum ! » : il éternue',
                        images=[(0, N()), (10, ah(0.6)), (16, ah(0.35)), (26, ah(1.0)), (32, ah(1.05)), (35, tchoum(1.0)),
                                (40, tchoum(0.85)), (44, ah(0.15)), (50, tchoum(0.2)), (64, N())]))

    # s'ébrouer : il se secoue de la tête à la queue, vite, de gauche à droite, de moins en moins fort
    # (les plumes, les poils mouillés), puis se remet.
    def secoue(c):
        q = N()
        _ajoute(q, 'chest', [(Yu, 0.12 * c), (Zf, 0.06 * c)])
        _ajoute(q, 'head', [(Yu, -0.22 * c), (Zf, -0.12 * c)])
        _ajoute(q, 'tail', [(Yu, 0.5 * c)])
        for n, s in SIDES:
            _ajoute(q, 'ear' + n, [(Zf, -s * 0.15 * abs(c))])
        return q
    if 'ebrouer' in voulus:
        images = [(0, N()), (5, secoue(0.3))]
        for i, c in enumerate((1.0, -1.0, 0.9, -0.85, 0.6, -0.45, 0.25)):
            images.append((9 + 4 * i, secoue(c)))
        images.append((48, N()))
        out.append(dict(nom='ebrouer', genre='geste', quoi='il s\'ébroue : il se secoue de la tête à la queue', images=images))
    return out


# ── Au chantier (les castors au barrage, 21/12, lot T2 du pont) : pour qui les demande dans p.gestes ──────────
AISANCE_CHANTIER = dict(
    ronger_penche=0.32,    # ronger : de combien le buste plonge vers la poutre
    ronger_bras=0.75,      # les bras vont devant, vers le bois (le jeu peut y poser les mains)
    plan_avant=1.05,       # tenir le plan ouvert : de combien les bras passent devant
    plan_pli=0.95,         # le pli des coudes (le plan à hauteur de poitrine)
    plan_ecart=0.05,       # de combien les mains restent écartées (la largeur du plan)
    bouder_avant=0.45,     # bras croisés : de combien les bras passent devant le ventre
    bouder_pli=1.45,       # le pli des coudes (les avant-bras l'un sur l'autre)
    bouder_serre=0.22,     # de combien les bras se referment vers le milieu
)


def chantier(p, N, k, ch, aise, leve, doigts, voulus):
    a = dict(AISANCE_CHANTIER, **aise)
    out = []

    # ronger : penché sur le bois, les bras devant, la tête pique et mordille de côté (les dents taillent).
    def ronge(c, cote=0.0):
        q = N()
        _ajoute(q, 'hips', [(Xl, 0.14)], (0, -0.012 * k, -0.03 * k))
        _ajoute(q, 'chest', [(Xl, a['ronger_penche'])])
        _ajoute(q, 'head', [(Xl, 0.05 + 0.16 * c), (Yu, 0.12 * cote), (Zf, 0.05 * cote)])
        _ajoute(q, 'tail', [(Xl, 0.35), (Yu, 0.15 * cote)])
        for n, s in SIDES:
            _ajoute(q, 'upperArm' + n, [(Xl, -a['ronger_bras']), (Zf, s * 0.1)])
            _ajoute(q, 'foreArm' + n, [(ch[n], 0.45)])
            _ajoute(q, 'ear' + n, [(Zf, s * 0.06 * c)])
        return q
    if 'ronger' in voulus:
        images = [(0, N()), (12, ronge(0.0))]
        for i in range(6):
            cote = (-1.0, 1.0)[i % 2]
            images += [(17 + 10 * i, ronge(1.0, cote)), (22 + 10 * i, ronge(0.2, cote * 0.5))]
        images += [(84, ronge(0.0)), (100, N())]
        out.append(dict(nom='ronger', genre='geste', quoi='il ronge et taille le bois, penché dessus', images=images))

    # diriger : le chef de chantier. Le bras droit montre au loin puis balaie le chantier, la main gauche
    # sur le côté, la tête suit, la queue bat d'entrain.
    def dirige(u):
        q = leve(N(), 'R', -1.0, a['pointer_haut'] + 0.25, 0.12, vrille=1.35, avant=0.6 + 0.8 * u)
        doigts(q, 'R', ouverts=(1,))
        _ajoute(q, 'upperArmL', [(Zf, 0.15)])
        _ajoute(q, 'foreArmL', [(ch['L'], 0.35)])
        _ajoute(q, 'chest', [(Yu, -0.18 + 0.3 * u), (Xl, -0.04)])
        _ajoute(q, 'head', [(Yu, -0.15 + 0.3 * u), (Xl, -0.06)])
        _ajoute(q, 'tail', [(Yu, 0.25 * (u - 0.5))])
        return q
    if 'diriger' in voulus:
        out.append(dict(nom='diriger', genre='geste', quoi='il dirige le chantier : le bras montre, puis balaie',
                        images=[(0, N()), (14, dirige(0.0)), (30, dirige(0.0)), (52, dirige(1.0)), (66, dirige(1.0)), (80, dirige(0.5)), (100, N())]))

    # tenir le plan ouvert : les deux bras devant, à hauteur de poitrine, les mains écartées ; la tête baisse
    # vers le plan. Pose dosée (le jeu pose le plan entre les mains).
    def plan(u):
        q = N()
        for n, s in SIDES:
            leve(q, n, s, -0.45 * u - 1.0 * (1 - u), a['plan_pli'] * u, vrille=0.9 * u, avant=a['plan_avant'] * u)
            _ajoute(q, 'upperArm' + n, [(Yu, s * a['plan_ecart'] * u)])
            _ajoute(q, 'hand' + n, [(ch[n], -0.25 * u)])
        _ajoute(q, 'head', [(Xl, 0.18 * u)])
        _ajoute(q, 'chest', [(Xl, 0.03 * u)])
        return q
    if 'plan' in voulus:
        out.append(dict(nom='plan', genre='pose', quoi='il tient son plan ouvert devant lui et le regarde',
                        images=[(0, N()), (12, plan(0.5)), (24, plan(1.0))]))

    # bouder : bras croisés (le gauche par-dessus), tête basse et détournée, oreilles basses, queue tombée.
    # Le dos tourné se fait au placement (le lacet du tableau), pas ici. Pose dosée.
    def boude(u):
        q = N()
        for n, s in SIDES:
            haut = 0.06 if n == 'L' else -0.06             # le bras gauche passe au-dessus du droit
            _ajoute(q, 'upperArm' + n, [(Xl, -(a['bouder_avant'] + haut) * u), (Zf, -s * 0.05 * u)])
            _ajoute(q, 'foreArm' + n, [(ch[n], (a['bouder_pli'] + haut) * u)])
            _ajoute(q, 'upperArm' + n, [(Yu, s * a['bouder_serre'] * u)])
            doigts(q, n, ouverts=())
            _ajoute(q, 'ear' + n, [(Zf, s * 0.14 * u)])
        _ajoute(q, 'chest', [(Xl, 0.05 * u), (Yu, 0.12 * u)])
        _ajoute(q, 'head', [(Xl, 0.08 * u), (Yu, 0.3 * u)])
        _ajoute(q, 'tail', [(Xl, 0.45 * u)])
        return q
    if 'bouder' in voulus:
        out.append(dict(nom='bouder', genre='pose', quoi='il boude : bras croisés, tête basse et détournée',
                        images=[(0, N()), (12, boude(0.5)), (24, boude(1.0))]))
    return out


# ── Dans l'eau (les castors, 21/12 ; pour tout personnage qui a p.nage = True) ────────────────────
# Règle de l'eau : en nage, la surface passe à y = 0 du personnage (là où étaient ses pieds debout).
# Le tableau pose donc un nageur à la hauteur de l'eau ; le corps est dessous, la tête dehors.
# Ces mouvements ont les pieds libres (`pieds='libres'` : ni la fabrique ni le jeu ne les gardent
# au sol) ; ceux qui partent de la nage le disent (`fond='nager'`) : on les joue par-dessus elle.
NAGE = dict(
    nage_corps=1.25,     # de combien le corps bascule vers l'avant (couché dans l'eau)
    nage_buste=-0.45,    # le buste se relève
    nage_tete=-0.6,      # la tête se relève encore : elle regarde devant, hors de l'eau
    nage_queue=-0.75,    # la queue se rabat pour filer droit derrière
)


def nage(p, N, aise, k, ch):
    a = dict(NAGE, **aise)
    L = p.mes['cuisse'] + p.mes['jambe']
    cou = p.mes['taille'] + p.mes['cou']
    # le bassin descend pour que le cou soit à fleur d'eau, et recule pour que la tête reste au-dessus de la place
    descend = -(p.HIPS[1] + cou * 0.6)
    recul = -cou * 0.55

    def nageur(c=0.0, plus=None):
        """La nage à l'instant c (-1 à 1 : les jambes battent, les pattes avant pagaient un peu)."""
        q = N()
        _ajoute(q, 'hips', [(Xl, a['nage_corps'])], (0, descend + 0.006 * k * c, recul))
        _ajoute(q, 'chest', [(Xl, a['nage_buste'])])
        _ajoute(q, 'head', [(Xl, a['nage_tete'] + 0.03 * c)])
        _ajoute(q, 'tail', [(Xl, a['nage_queue'] + 0.2 * c)])
        for n, s in SIDES:
            e = c if n == 'L' else -c
            _ajoute(q, 'thigh' + n, [(Xl, -0.15 + 0.35 * e)])
            _ajoute(q, 'shin' + n, [(Xl, 0.2 + 0.2 * e)])
            _ajoute(q, 'foot' + n, [(Xl, 1.0)])                  # les pieds palmés tendus dans le fil de la jambe, ils poussent l'eau
            _ajoute(q, 'upperArm' + n, [(Xl, -0.35 + 0.12 * e), (Zf, s * 0.06)])
            _ajoute(q, 'foreArm' + n, [(ch[n], 0.9)])
            _ajoute(q, 'ear' + n, [(Zf, -s * 0.05)])
        for os_, rots in (plus or {}).items():
            _ajoute(q, os_, rots[0], rots[1] if len(rots) > 1 else None)
        return q
    out = []
    images = [(0, nageur(0.0))]
    for i in range(4):
        images.append((8 + 15 * i, nageur(1.0 if i % 2 == 0 else -1.0)))
    images.append((68, nageur(0.0)))
    out.append(dict(nom='nager', genre='boucle', pieds='libres', quoi='il nage, la tête hors de l\'eau',
                    images=images))

    # plonger : depuis la nage, il pique du nez, la queue claque l'eau, il disparaît puis remonte.
    def pique(u, queue, bas):
        return nageur(0.0, {'hips': ([(Xl, 0.75 * u)], (0, descend - bas, recul + 0.25 * k * u)),
                            'head': ([(Xl, 0.45 * u)],), 'tail': ([(Xl, queue)],)})
    out.append(dict(nom='plonger', genre='geste', pieds='libres', fond='nager', quoi='il plonge : la queue claque l\'eau, il disparaît, il remonte',
                    images=[(0, nageur(0.0)), (10, pique(0.5, 0.6, 0.05 * k)), (18, pique(1.0, 1.3, 0.2 * k)), (22, pique(1.0, 0.0, 0.35 * k)),
                            (40, pique(1.0, 0.0, 0.85 * k)), (60, pique(0.4, 0.2, 0.45 * k)), (78, nageur(0.0))]))

    # coup de queue, debout : il lève la queue et la rabat d'un coup sur le sol (l'alerte des castors).
    def queue(h, b=0.0):
        q = N()
        _ajoute(q, 'tail', [(Xl, h)])
        _ajoute(q, 'hips', [(Xl, 0.06 * b)], (0, -0.015 * k * b, 0))
        _ajoute(q, 'chest', [(Xl, 0.05 * b)])
        _ajoute(q, 'head', [(Xl, -0.05 * b)])
        return q
    # caler : il plonge au pied du barrage et pousse des deux pattes vers le fond, trois fois (il cale une pierre,
    # une poutre), puis remonte.
    def cale(c):
        q = pique(1.0, 0.1, 0.8 * k)
        for n, s in SIDES:
            _ajoute(q, 'upperArm' + n, [(Zf, s * (0.3 + 0.2 * c)), (Xl, -0.1 - 0.2 * c)])
            _ajoute(q, 'foreArm' + n, [(ch[n], -0.2 - 0.4 * c)])
        _ajoute(q, 'tail', [(Xl, 0.3 * c)])
        return q
    images = [(0, nageur(0.0)), (10, pique(0.5, 0.6, 0.05 * k)), (18, pique(1.0, 1.3, 0.2 * k)), (24, pique(1.0, 0.0, 0.45 * k)), (34, cale(0.0))]
    for i in range(3):
        images += [(42 + 16 * i, cale(1.0)), (50 + 16 * i, cale(0.0))]
    images += [(96, pique(0.4, 0.2, 0.45 * k)), (114, nageur(0.0))]
    out.append(dict(nom='caler', genre='geste', pieds='libres', fond='nager', quoi='il plonge et cale quelque chose au fond, puis remonte',
                    images=images))

    # pousser : il nage en poussant devant lui ce qu'il tient (une planche repêchée, un fagot) : les bras tendus
    # devant le museau, seules les jambes battent. Boucle.
    def pousse(c):
        q = nageur(c)
        for n, s in SIDES:
            _ajoute(q, 'upperArm' + n, [(Xl, -0.8)])
            _ajoute(q, 'foreArm' + n, [(ch[n], -0.55)])
        return q
    images = [(0, pousse(0.0))]
    for i in range(4):
        images.append((8 + 15 * i, pousse(1.0 if i % 2 == 0 else -1.0)))
    images.append((68, pousse(0.0)))
    out.append(dict(nom='pousser', genre='boucle', pieds='libres', quoi='il nage en poussant quelque chose devant lui', images=images))

    # repêcher : il plonge, ramasse quelque chose au fond et remonte en le tenant devant lui (finit en « pousser »).
    def ramene(u, bas):
        q = pique(u, 0.0, bas)
        for n, s in SIDES:
            _ajoute(q, 'upperArm' + n, [(Xl, -0.8 * (1 - u) - 0.4 * u)])
            _ajoute(q, 'foreArm' + n, [(ch[n], -0.55 * (1 - u))])
        return q
    out.append(dict(nom='repecher', genre='geste', pieds='libres', fond='nager', quoi='il plonge, ramasse quelque chose au fond et remonte en le tenant',
                    images=[(0, nageur(0.0)), (10, pique(0.5, 0.6, 0.05 * k)), (18, pique(1.0, 1.3, 0.2 * k)), (24, pique(1.0, 0.0, 0.45 * k)),
                            (40, pique(1.0, 0.0, 0.85 * k)), (50, ramene(1.0, 0.85 * k)), (70, ramene(0.5, 0.4 * k)), (88, pousse(0.0))]))

    out.append(dict(nom='queue', genre='geste', quoi='coup de queue : il la lève et la rabat d\'un coup sur le sol',
                    images=[(0, N()), (12, queue(1.1, 1.0)), (18, queue(1.15, 1.0)), (21, queue(-0.08, -0.4)), (26, queue(0.05, 0.0)), (44, N())]))
    return out

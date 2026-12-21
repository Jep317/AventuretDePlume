# La boulangerie la nuit de la tempête (lot TB) : ce qui bouge ou se porte autour de la maison de nuit.
#   - volet(…)      : un battant de volet, le gond à l'origine (il tourne autour de y) ; la page l'ouvre, le ferme,
#                     le fait claquer, et un battant arraché pend de travers au matin ;
#   - sac(…)        : un sac de farine fermé, couché, à porter à deux ailes (prises porter.*, comme la planche) ;
#                     mouillé au matin (même forme, toile détrempée, pâte de farine qui coule) ;
#   - charrette()   : la charrette à bras où le meunier a laissé les sacs, six emplacements (place.*), sa bâche ;
#   - palette()     : sous la poulie, où l'on pose un sac pour qu'on le monte à l'étage (place.0) ;
#   - flaque(), debris() : le matin (farine détrempée dans le caniveau, tuiles et branche tombées).
# Aucune écriture n'est peinte (le sac porte un épi, pas un mot).
import numpy as np

from fabrique.base import Bo, C, Cy, E, T, V, Rx, Ry, Rz
from fabrique.ouvrage import Objet
from objets._grenier_bazar import toile_de_sac
from objets._quai import lattes

EP = 0.024


def volet(id, nom, w, h):
    """Un battant : planches verticales, deux barres et une écharpe des deux côtés, deux pentures noires, un crochet
    au bord libre. Repère : le gond à l'origine, le battant de x = 0 à w, y de -h/2 à h/2, z de -EP à 0 (fermé, z = 0
    regarde la rue)."""
    o = Objet(id, nom, image=256, mode='assemble', lisse=False)
    K = o.couleurs(bois='#2F6F6A', joint='#245652', barre='#2A625D', fer='#3D4148')
    o.forme(Bo('battant', None, V(w / 2, 0, -EP / 2), V(w / 2, h / 2, EP / 2), paint=lattes(K['bois'], K['joint'], 0, 0.075, part=0.1), proxy='objet', partie='objet'))
    for i, z in enumerate((0.006, -EP - 0.006)):
        for j, y in enumerate((-h * 0.36, h * 0.36)):
            o.forme(Bo(f'barre{i}{j}', None, V(w / 2, y, z), V(w / 2 - 0.02, 0.03, 0.006), couleur=K['barre']))
        a = np.arctan2(h * 0.72, w - 0.04)
        o.forme(Bo(f'echarpe{i}', None, V(w / 2, 0, z), V(np.hypot(h * 0.72, w - 0.04) / 2, 0.025, 0.006), R=Rz(a), couleur=K['barre']))
    for j, y in enumerate((-h * 0.36, h * 0.36)):
        o.forme(Bo(f'penture{j}', None, V(w * 0.3, y, 0.012), V(w * 0.3, 0.012, 0.003), couleur=K['fer']))
        o.forme(Cy(f'gond{j}', None, V(0, y - 0.03, 0.0), V(0, y + 0.03, 0.0), 0.012, couleur=K['fer'], cotes=8))
    o.forme(C('crochet', None, V(w - 0.02, 0, 0.004), V(w - 0.02, -0.09, 0.01), 0.006, couleur=K['fer'], maille=0.35))
    o.zone('volet', (w / 2, 0, -EP / 2), (w / 2 + 0.02, h / 2 + 0.02, EP / 2 + 0.04))
    o.info['volet'] = dict(largeur=w, hauteur=h)
    return o


L, H, P = 0.34, 0.15, 0.22         # sac couché : longueur (x), hauteur, profondeur (z)
MAINS = 0.1


def sac(id='boulangerie_sac', nom='Sac de farine', mouille=False):
    o = Objet(id, nom, image=256, mode='assemble', lisse=False)
    if mouille:
        K = o.couleurs(sac='#B5AA92', trame='#8E846F', bande='#5A6E86', epi='#9C8550', lien='#8A7A5C', pate='#F2EEE4')
    else:
        K = o.couleurs(sac='#EDE3CC', trame='#C9B996', bande='#3E7DB8', epi='#D9A441', lien='#B79B66', pate='#F2EEE4')
    base = toile_de_sac(K['sac'], K['trame'])

    def toile(P_):
        col = base(P_)
        x, y, z = P_[:, 0], P_[:, 1], P_[:, 2]
        col[np.abs(x) < 0.03] = K['bande']                       # la bande bleue du meunier, au milieu
        epi = (z > 0.05) & (np.abs(x - 0.09) < 0.012) & (np.abs(y - H * 0.55) < 0.05)
        grain = (z > 0.05) & (((x - 0.09) ** 2 / 0.022 ** 2 + (y - H * 0.6 - ((x * 400).astype(int) % 2) * 0.0) ** 2 / 0.012 ** 2) < 1)
        col[epi | grain] = K['epi']
        if mouille:
            # la pâte de farine qui suinte et coule vers le bas, des taches plus sombres
            col[(np.sin(x * 70) * np.sin(z * 55) > 0.55) & (y < H * 0.7)] = K['trame']
            col[(np.sin(x * 38 + 1.0) > 0.8) & (y < H * 0.45)] = K['pate']
        return col
    o.forme(E('sac', None, V(0, H / 2, 0), V(L / 2, H / 2, P / 2), paint=toile, maille=0.6, proxy='objet', partie='objet'))
    for i, s in enumerate((-1, 1)):
        o.forme(E(f'oreille{i}', None, V(s * (L / 2 - 0.005), H * 0.55, 0), V(0.035, 0.04, 0.05), couleur=K['sac'], maille=0.35))
        o.forme(T(f'lien{i}', None, V(s * (L / 2 - 0.03), H * 0.55, 0), 0.04, 0.007, R=Rz(np.pi / 2), couleur=K['lien'], maille=0.35))
    if mouille:
        for k, (x, z) in enumerate(((-0.08, 0.1), (0.05, 0.11), (0.12, -0.09))):
            o.forme(E(f'coulure{k}', None, V(x, 0.02, z), V(0.03, 0.015, 0.025), couleur=K['pate'], maille=0.35))
    for nom_, s in (('porter.L', 1), ('porter.R', -1)):
        o.prise(nom_, 'porter', centre=[s * MAINS, 0.0, P / 2 - 0.03], normale=[0, 1, 0], largeur=P)
    o.accroche('crochet', (0, H, 0), normale=(0, 1, 0), haut=(0, 0, -1))      # où le crochet de la poulie le prend
    o.zone('sac', (0, H / 2, 0), (L / 2 + 0.01, H / 2 + 0.02, P / 2 + 0.01))
    o.info['pose'] = dict(hauteur=0.0)
    return o


CH = 0.46                                  # hauteur du plateau de la charrette
PLACES = [(x, z) for z in (-0.13, 0.13) for x in (-0.37, 0.0, 0.37)]


def charrette():
    """La charrette à bras du meunier, laissée devant la boulangerie : un plateau à ridelles, deux roues, deux
    brancards (vers +x) posés sur une béquille. Six emplacements de sacs sur le plateau (place.0-5), la bâche
    accrochée à la ridelle du fond (accroche « bache », objet boulangerie_bache)."""
    o = Objet('boulangerie_charrette', 'La charrette des sacs de farine', image=512, mode='assemble', lisse=False)
    K = o.couleurs(bois='#9A6B40', joint='#6E4B2F', roue='#7A5230', fer='#3D4148', clair='#B5824E')
    o.forme(Bo('plateau', None, V(0, CH - 0.02, 0), V(0.58, 0.02, 0.33), paint=lattes(K['bois'], K['joint'], 2, 0.11, part=0.08), proxy='meuble'))
    for i, s in enumerate((-1, 1)):
        o.forme(Bo(f'ridelle_z{i}', None, V(0, CH + 0.06, s * 0.32), V(0.58, 0.06, 0.012), paint=lattes(K['clair'], K['joint'], 1, 0.06, part=0.15)))
        o.forme(Bo(f'ridelle_x{i}', None, V(s * 0.57, CH + 0.06, 0), V(0.012, 0.06, 0.32), couleur=K['clair']))
        # les roues de part et d'autre (z), sous le milieu
        z = s * 0.4
        o.forme(T(f'roue{i}', None, V(0, 0.3, z), 0.28, 0.025, R=Rx(np.pi / 2), couleur=K['roue'], maille=0.4))
        o.forme(Cy(f'moyeu{i}', None, V(0, 0.3, s * 0.33), V(0, 0.3, s * 0.45), 0.04, couleur=K['fer'], cotes=10))
        for k in range(6):
            a = k * np.pi / 3
            o.forme(C(f'rayon{i}{k}', None, V(0, 0.3, z), V(0.27 * np.cos(a), 0.3 + 0.27 * np.sin(a), z), 0.012, couleur=K['roue'], maille=0.3))
        o.forme(C(f'brancard{i}', None, V(0.5, CH - 0.05, s * 0.25), V(1.25, 0.33, s * 0.28), 0.025, couleur=K['bois'], maille=0.35))
    o.forme(Cy('essieu', None, V(0, 0.3, -0.42), V(0, 0.3, 0.42), 0.02, couleur=K['fer'], cotes=8))
    o.forme(C('bequille', None, V(1.0, 0.36, 0), V(1.0, 0.0, 0), 0.02, couleur=K['joint'], maille=0.3))
    o.forme(Bo('traverse', None, V(1.0, 0.37, 0), V(0.02, 0.02, 0.28), couleur=K['bois']))
    for k, (x, z) in enumerate(PLACES):
        o.prise(f'place.{k}', 'place', centre=[x, CH, z], long=[1, 0, 0], largeur=P)
    o.appui('plateau', hauteur=CH, largeur=1.1, profondeur=0.6)
    o.accroche('bache', (0, CH + 0.2, -0.33), normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('charrette', (0, CH, 0), (0.6, 0.2, 0.35))
    return o


def bache():
    """La bâche de la charrette, à moitié arrachée par le vent : attachée au bord du fond (origine), elle retombe
    derrière et son coin libre se soulève (la page la fait battre en la tournant autour de x)."""
    o = Objet('boulangerie_bache', 'La bâche de la charrette', image=128, mode='assemble', lisse=False)
    K = o.couleurs(bache='#5E7F4A', pli='#4A663A', corde='#D8BE86')
    o.forme(Bo('bache', None, V(0, 0.01, 0.3), V(0.6, 0.008, 0.3), R=Rx(-0.25), paint=lattes(K['bache'], K['pli'], 0, 0.2, part=0.12)))
    o.forme(E('roulee', None, V(0, 0.0, 0.0), V(0.6, 0.03, 0.04), couleur=K['pli'], maille=0.4))
    for i, x in enumerate((-0.45, 0.45)):
        o.forme(T(f'noeud{i}', None, V(x, 0.0, 0.0), 0.035, 0.008, couleur=K['corde'], maille=0.35))
    return o


def palette():
    """Une palette de bois sous la poulie : on y pose le sac (place.0) que Rosalie monte à l'étage."""
    o = Objet('boulangerie_palette', 'La palette sous la poulie', image=128, mode='assemble', lisse=False)
    K = o.couleurs(bois='#B5824E', joint='#7A5230')
    for k in range(5):
        o.forme(Bo(f'latte{k}', None, V(-0.2 + k * 0.1, 0.11, 0), V(0.04, 0.012, 0.22), couleur=K['bois']))
    for k in range(3):
        o.forme(Bo(f'patin{k}', None, V(0, 0.05, -0.18 + k * 0.18), V(0.24, 0.05, 0.035), couleur=K['joint']))
    o.prise('place.0', 'place', centre=[0, 0.122, 0], long=[1, 0, 0], largeur=P)
    o.appui('dessus', hauteur=0.122, largeur=0.48, profondeur=0.44)
    o.zone('palette', (0, 0.07, 0), (0.25, 0.08, 0.23))
    return o


def flaque():
    """Le matin, si les sacs sont restés dehors : la farine détrempée, une pâte blanche étalée sur le trottoir et
    dans le caniveau, quelques grumeaux."""
    o = Objet('boulangerie_flaque', 'Farine détrempée', image=128, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(pate='#EDE8DC', ombre='#CFC8B8', grumeau='#F7F4EC')
    for k, (x, z, r) in enumerate(((0, 0, 0.32), (0.35, 0.12, 0.22), (-0.3, 0.18, 0.18), (0.62, 0.3, 0.16), (0.1, 0.38, 0.2))):
        o.forme(Cy(f'nappe{k}', None, V(x, 0.0, z), V(x, 0.008, z), r, couleur=K['pate'] if k % 2 == 0 else K['ombre'], cotes=14))
    for k in range(7):
        a = k * 2.1
        o.forme(E(f'grumeau{k}', None, V(0.4 * np.cos(a) * 0.8, 0.012, 0.15 + 0.25 * np.sin(a)), V(0.03, 0.015, 0.025), couleur=K['grumeau'], maille=0.35))
    return o


def debris():
    """Le matin après la tempête : des tuiles tombées du toit, une branche cassée, des feuilles."""
    o = Objet('boulangerie_debris', 'Tuiles et branche tombées', image=128, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(tuile='#C0533A', tuile2='#943C2A', bois='#7A5230', feuille='#4F8A3C', feuille2='#6FA552')
    for k, (x, z, a) in enumerate(((0, 0, 0.3), (0.18, 0.1, 1.4), (-0.15, 0.2, 2.2), (0.3, -0.12, 0.8))):
        o.forme(Bo(f'tuile{k}', None, V(x, 0.012, z), V(0.07, 0.01, 0.05), R=Ry(a) @ Rz(0.08 * (k - 1.5)), couleur=K['tuile'] if k % 2 else K['tuile2']))
    o.forme(C('branche', None, V(-0.9, 0.03, 0.35), V(-0.1, 0.05, 0.55), 0.03, 0.015, couleur=K['bois'], maille=0.35))
    o.forme(C('rameau', None, V(-0.5, 0.04, 0.43), V(-0.45, 0.06, 0.7), 0.012, couleur=K['bois'], maille=0.3))
    for k in range(6):
        o.forme(E(f'feuille{k}', None, V(-0.75 + k * 0.13, 0.04, 0.4 + 0.12 * np.sin(k * 1.7)), V(0.06, 0.02, 0.045), couleur=K['feuille'] if k % 2 else K['feuille2'], maille=0.35))
    return o

# Les petits objets de l'horloge détraquée (lot HD2, chapitre 2 de la fin de l'histoire, 24/12) : montres, roues, clé,
# manivelle, bourse. Le « _ » : ce n'est pas un objet ; chaque horloge_*.py appelle une fonction d'ici.
#
# LES ROUES. Couchées : l'axe est y, la belle face vers +y, le haut vers -z ; elles s'enfilent sur l'axe de la tour par une
# accroche de la tour (origine : le milieu du dessous, contre le mécanisme). Toutes ont le MÊME diamètre : la bonne ne se
# devine pas à sa taille, il faut lire l'étiquette (ou compter les dents) ; et c'est pour cela qu'une mauvaise ne s'emboîte
# pas : ses dents ne tombent pas en face. Le trou est carré, comme le bout de l'axe (AXE).
# LES MONTRES. Couchées, le cadran vers +y, midi vers -z. Elles déclarent ce que demande src/aiguilles.ts : étiquette et
# zone « cadran », accroches « heures » et « minutes » (aiguilles du ponton, « echelle » AIGUILLES).
# Aucun écrit n'est peint : mots, chiffres et nombres de dents sont des étiquettes vierges.
import numpy as np

from fabrique.base import Bo, C, Cy, E, Prisme, T, V, Ry, bruit, hexa
from fabrique.matieres import planche
from fabrique.ouvrage import Objet

HAUT = dict(normale=(0, 1, 0), haut=(0, 0, -1))           # couché : la face au-dessus, le haut du texte vers -z
LAITON, FER = '#C9A243', '#3D4148'


def _objet(ident, nom, image=256, lisse=False):
    return Objet(ident, nom, image=image, mode='assemble', lisse=lisse)


# ── Les roues ────────────────────────────────────────────────────────────────────────────────────────────────────────
DENT, CREUX, EP = 0.15, 0.118, 0.03      # rayon au bout des dents, au fond des creux ; épaisseur
AXE = 0.014                              # le demi-côté du trou carré


def roue(ident, nom, dents, jante, bras, moyeu, cloue=None, irregulier=0.0):
    """Une roue de `dents` dents. jante, bras, moyeu : une peinture ou une couleur (dents comprises dans la jante) ;
    cloue : la couleur des clous ; irregulier : taillée à la main (dents un peu de travers)."""
    o = _objet(ident, nom)
    o.info['dents'] = dents
    peint = lambda c: dict(paint=c) if callable(c) else dict(couleur=c)      # noqa: E731
    y = EP / 2
    n = 24
    r0, r1 = 0.088, CREUX
    for k in range(n):                                    # la jante : des secteurs droits, bord à bord
        a = 2 * np.pi * (k + 0.5) / n
        rm = (r0 + r1) / 2
        o.forme(Bo(f'jante{k}', None, V(rm * np.sin(a), y, -rm * np.cos(a)), V(r1 * np.tan(np.pi / n) + 0.0006, y, (r1 - r0) / 2), R=Ry(-a), proxy='objet', partie='objet', **peint(jante)))
    g = np.random.default_rng(dents)
    pas = 2 * np.pi * CREUX / dents
    for k in range(dents):
        a = 2 * np.pi * k / dents + g.uniform(-1, 1) * irregulier
        # le profil d'une dent, vue du dessus : (le long du bord, vers le dehors)
        l0, l1, h = min(0.26 * pas, 0.021), min(0.17 * pas, 0.014), DENT - CREUX
        # Repère du prisme : x l'épaisseur (axe de la roue), y vers le dehors, z le long du bord.
        dehors, bord = V(np.sin(a), 0, -np.cos(a)), V(np.cos(a), 0, np.sin(a))
        ax = np.cross(dehors, bord)
        o.forme(Prisme(f'dent{k}', None, V(0, y, 0) + dehors * CREUX, [(-l0, -0.008), (l0, -0.008), (l1, h), (-l1, h)], y * 0.98, R=np.stack([ax, dehors, bord], axis=1), **peint(jante)))
        if cloue is not None:
            o.forme(E(f'clou{k}', None, dehors * (CREUX - 0.014) + V(0, EP, 0), V(0.0055, 0.003, 0.0055), couleur=cloue, maille=0.3))
    for k in range(4):                                    # quatre bras, en croix de travers : la place du haut reste libre
        a = np.pi / 4 + k * np.pi / 2
        o.forme(Bo(f'bras{k}', None, V(0.062 * np.sin(a), y, -0.062 * np.cos(a)), V(0.0125, y * 0.7, 0.034), R=Ry(-a), **peint(bras)))
    # le moyeu : quatre côtés autour du trou carré
    e = 0.012
    for k, (x, z, lx, lz) in enumerate(((0, AXE + e, AXE + 2 * e, e), (0, -AXE - e, AXE + 2 * e, e), (AXE + e, 0, e, AXE), (-AXE - e, 0, e, AXE))):
        o.forme(Bo(f'moyeu{k}', None, V(x, y + 0.002, z), V(lx, y + 0.002, lz), **peint(moyeu)))
    for s, nom_ in ((-1, 'gauche'), (1, 'droite')):       # portée à plat, une main de chaque côté, dessous
        o.prise(nom_, 'porter', centre=[s * 0.075, 0.0, 0.07], normale=[0, 1, 0], largeur=2 * DENT)
    o.accroche('etiquette', (0, EP + 0.004, 0.036), **HAUT)
    o.zone('roue', (0, EP / 2, 0), (DENT, EP / 2 + 0.01, DENT))
    o.info['pose'] = dict(hauteur=0.0)
    return o


def _taille(teinte):
    """Du bois frais, taillé au canif : le fil du bois et des coups de gouge un peu plus clairs."""
    fil = planche((0.6, 0, 1), 0.03)

    def f(P):
        col = fil(P) * (1 - 0.35) + teinte * 0.35
        coup = bruit(P, 0.016, 3.0) > 0.68
        col[coup] = np.clip(col[coup] * 1.1, 0, 1)
        return col
    return f


def roue_en_bois(dents, mot):
    teinte = {8: '#D9A867', 10: '#E3BE85', 12: '#CE9A5E'}[dents]
    p = _taille(hexa(teinte))
    return roue(f'horloge_roue_{mot}', f'Une roue en bois ({mot} dents)', dents, p, p, _taille(hexa('#9A6B3F')), irregulier=0.02)


def roue_neuve():
    """Commandée à la gare : du laiton tout neuf, qui brille."""
    clair, moyen = hexa('#F0CF6E'), hexa('#D9AE45')

    def laiton(P):
        r = np.hypot(P[:, 0], P[:, 2])
        a = np.arctan2(P[:, 2], P[:, 0])
        k = (0.5 + 0.5 * np.sin(2 * a + 0.8))[:, None] * 0.8 + 0.1       # deux reflets, comme sur un disque tourné
        col = moyen * (1 - k) + clair * k
        col[np.abs(r - 0.103) < 0.0022] = hexa('#A97F2C')
        return col
    o = roue('horloge_roue_neuve', "La roue d'horloge neuve", 12, laiton, laiton, '#A97F2C', cloue='#FFF1BE')
    o.info['luisant'] = 0.32
    return o


def roue_de_rechange():
    """Celle d'Augustin, au moulin : du vieux bois sombre, les dents clouées, de la farine dans les creux."""
    vieux = planche((1, 0, 0.3), 0.035)

    def bois(P):
        col = vieux(P) * np.array([0.62, 0.55, 0.5])
        farine = (bruit(P, 0.05, 7.0) > 0.6) & (P[:, 1] > EP * 0.6)
        col[farine] = col[farine] * 0.35 + np.array([0.96, 0.94, 0.88]) * 0.65
        return col
    return roue('horloge_roue_de_rechange', 'La roue de rechange du moulin', 12, bois, bois, FER, cloue='#8A8F96')


def etiquette():
    """Une étiquette de carton à ficelle (la roue, la montre du Capitaine, un colis). Origine : le nœud ; couchée, elle
    descend vers +z. Le mot est une étiquette vierge."""
    o = _objet('horloge_etiquette', 'Étiquette à ficelle', 128)
    K = o.couleurs(carton='#F1E4C3', bord='#C9A46A', ficelle='#A8844F', oeillet='#B8432F')
    lx, z0, z1 = 0.088, 0.018, 0.094

    def carton(P):
        col = np.tile(K['carton'], (len(P), 1))
        col[(np.abs(P[:, 0]) > lx - 0.003) | (P[:, 2] < z0 + 0.003) | (P[:, 2] > z1 - 0.003)] = K['bord']
        return col
    o.forme(Bo('carton', None, V(0, 0.0015, (z0 + z1) / 2), V(lx, 0.0015, (z1 - z0) / 2), paint=carton, proxy='objet', partie='objet'))
    o.forme(T('oeillet', None, V(0, 0.003, z0 + 0.0095), 0.004, 0.0017, couleur=K['oeillet'], maille=0.4))
    for s in (-1, 1):
        o.forme(C(f'ficelle{s}', None, V(s * 0.005, 0.003, 0), V(s * 0.001, 0.0045, z0 + 0.009), 0.0013, couleur=K['ficelle'], maille=0.3))
    o.forme(E('noeud', None, V(0, 0.003, 0), V(0.0065, 0.003, 0.0035), couleur=K['ficelle'], maille=0.4))
    o.etiquette('mot', (0, 0.0034, z0 + 0.017 + (z1 - z0 - 0.021) / 2), 2 * lx - 0.012, z1 - z0 - 0.021, **HAUT)
    o.zone('etiquette', (0, 0.002, 0.056), (lx, 0.012, 0.045))
    return o


# ── Les montres ──────────────────────────────────────────────────────────────────────────────────────────────────────
RM, FACE = 0.047, 0.016                  # le rayon du boîtier, la hauteur du cadran
RC = 0.04                                # le rayon du cadran
AIGUILLES = 0.235                        # « echelle » des aiguilles du ponton sur ces montres


def _montre(ident, nom, boite, metal, cadran, trait, fele=False):
    o = _objet(ident, nom, 512)
    o.forme(Cy('fond', None, V(0, 0, 0), V(0, 0.005, 0), RM - 0.007, RM, paint=boite, cotes=36))
    o.forme(Cy('boite', None, V(0, 0.005, 0), V(0, FACE - 0.001, 0), RM, paint=boite, cotes=36))
    # Le volume surveillé : une plaque dans le boîtier (un cylindre serait lu comme une capsule de 47 mm de rayon, bien plus épaisse).
    o.forme(Bo('plaque', None, V(0, FACE / 2 - 0.0002, 0), V(0.033, FACE / 2, 0.033), couleur=metal, proxy='objet', partie='objet'))

    def peint(P):
        col = np.tile(cadran, (len(P), 1))
        x, z = P[:, 0], P[:, 2]
        r = np.hypot(x, z)
        a = np.arctan2(x, -z) / (2 * np.pi) * 60
        d = np.abs(a - np.round(a))
        gros = (np.round(a) % 5) == 0
        col[(r > RC * 0.9) & (r < RC * 0.97) & (d < 0.13) & ~gros] = trait
        col[(r > RC * 0.86) & (r < RC * 0.97) & (d < 0.25) & gros] = trait
        if fele:                                          # le verre fêlé, d'un bord à l'autre, loin des aiguilles à 3 heures
            for (x0, z0), (x1, z1) in (((-0.036, 0.016), (-0.017, 0.012)), ((-0.017, 0.012), (-0.008, 0.026)), ((-0.017, 0.012), (-0.021, -0.004)), ((-0.008, 0.026), (0.002, 0.039))):
                t = np.clip(((x - x0) * (x1 - x0) + (z - z0) * (z1 - z0)) / ((x1 - x0) ** 2 + (z1 - z0) ** 2), 0, 1)
                col[np.hypot(x - x0 - t * (x1 - x0), z - z0 - t * (z1 - z0)) < 0.0006] = trait * 0.5 + cadran * 0.5
        return col
    o.forme(Cy('cadran', None, V(0, FACE - 0.004, 0), V(0, FACE, 0), RC, paint=peint, cotes=36))
    o.forme(T('cercle', None, V(0, FACE, 0), RM - 0.0035, 0.0038, couleur=metal, maille=1.0))
    o.forme(E('axe', None, V(0, FACE + 0.0035, 0), V(0.0022, 0.0012, 0.0022), couleur=metal, maille=0.3))
    # le remontoir et l'anneau, en haut
    o.forme(Cy('remontoir', None, V(0, 0.009, -RM + 0.002), V(0, 0.009, -RM - 0.009), 0.0058, 0.0068, couleur=metal, cotes=12))
    o.forme(T('anneau', None, V(0, 0.009, -RM - 0.018), 0.0115, 0.0022, couleur=metal, maille=0.7))
    o.etiquette('cadran', (0, FACE + 0.0005, 0), 2 * RC * 0.86, 2 * RC * 0.86, **HAUT)
    o.accroche('heures', (0, FACE + 0.0008, 0), **HAUT)
    o.accroche('minutes', (0, FACE + 0.002, 0), **HAUT)
    o.zone('cadran', (0, FACE, 0), (RM, 0.02, RM))
    o.info['cadran'] = dict(centre=[0, FACE, 0], rayon=RC, aiguilles=AIGUILLES)
    # Le dos à plat dans la paume ouverte (src/brandir.ts) : les ailes ne pincent que 5 mm, et la montre en fait 16.
    o.prise('dos', 'paume', centre=[0, 0, 0.02], rayon=0, approche=[0, -1, 0])
    return o


def _argent(P):
    a = np.arctan2(P[:, 2], P[:, 0])
    k = (0.5 + 0.5 * np.sin(3 * a + 1))[:, None]
    return np.array([0.62, 0.66, 0.71]) * (1 - k) + np.array([0.87, 0.9, 0.93]) * k


def montre_hector():
    """La montre du chef de gare : de l'argent bien frotté. Son couvercle est un objet à part, sur la charnière de gauche."""
    o = _montre('horloge_montre_hector', "La montre d'Hector", _argent, hexa('#A9B2BC'), hexa('#FCF8EC'), hexa('#23232B'))
    for z in (-0.007, 0.007):
        o.forme(C(f'charniere{z}', None, V(-RM - 0.002, FACE - 0.002, z - 0.004), V(-RM - 0.002, FACE - 0.002, z + 0.004), 0.0028, couleur='#7F8894', maille=0.4))
    # la chaîne, qui part de l'anneau et suit le bord : posée ou brandie, elle a l'air de pendre
    chaine = [V(0.013 + 0.004 * k, 0.007, -RM - 0.02 + 0.007 * k) for k in range(3)] + [V((RM + 0.007) * np.sin(a), 0.005, -(RM + 0.007) * np.cos(a)) for a in np.arange(0.52, 2.3, 0.115)]
    for k, p in enumerate(chaine):
        o.forme(T(f'maille{k}', None, p, 0.0042, 0.0013, R=Ry(-0.5 * k), couleur='#A9B2BC' if k % 2 else '#D5DBE1', maille=0.35))
    o.accroche('couvercle', (-RM - 0.002, FACE - 0.002, 0), **HAUT)
    return o


def couvercle():
    """Le couvercle de la montre d'Hector, OUVERT à plat : origine sur la charnière, il s'étend vers -x, l'intérieur
    vers +y (l'étiquette « mot »). Le jeu le ferme en le tournant d'un demi-tour autour de z (src/montres.ts)."""
    o = _objet('horloge_montre_couvercle', "Le couvercle de la montre d'Hector", 512)
    K = o.couleurs(papier='#FBF3DC', filet='#2F6B5E', dos='#C9D0D7', etoile='#7F8894')
    c = V(-RM - 0.002, 0, 0)

    def dos(P):
        """Dehors (dessous, ici) : une roue de locomotive gravée."""
        col = _argent(P)
        q = P - c
        r, a = np.hypot(q[:, 0], q[:, 2]), np.arctan2(q[:, 2], q[:, 0])
        sous = P[:, 1] < 0.0008
        col[sous & (np.abs(r - 0.036) < 0.0011)] = K['etoile']
        col[sous & (r < 0.029) & (r > 0.007) & (np.abs(np.sin(4 * a)) * r < 0.0016)] = K['etoile']
        col[sous & (np.abs(r - 0.029) < 0.0014)] = K['etoile']
        return col
    o.forme(Cy('coque', None, c + V(0, 0, 0), c + V(0, 0.004, 0), RM - 0.004, RM, paint=dos, cotes=36, proxy='objet', partie='objet'))
    o.forme(T('bord', None, c + V(0, 0.004, 0), RM - 0.0028, 0.0022, couleur='#A9B2BC', maille=1.0))

    def papier(P):
        col = np.tile(K['papier'], (len(P), 1))
        r = np.hypot(P[:, 0] - c[0], P[:, 2])
        col[np.abs(r - 0.0405) < 0.0006] = K['filet']
        return col
    o.forme(Cy('papier', None, c + V(0, 0.003, 0), c + V(0, 0.0046, 0), 0.0425, paint=papier, cotes=36))
    o.etiquette('mot', (c[0], 0.0051, 0), 0.066, 0.046, **HAUT)
    o.zone('mot', (c[0], 0.004, 0), (RM, 0.012, RM))
    return o


def montre_capitaine():
    """La montre du Capitaine : du laiton qui a vu la mer, verdi par endroits, le verre fêlé. Son étiquette pend dessous."""
    laiton, sombre, vert = hexa('#C39A45'), hexa('#8F6C2C'), hexa('#6FA48E')

    def boite(P):
        b = bruit(P, 0.02, 2.0)
        col = np.where((b > 0.62)[:, None], sombre, laiton)
        col[bruit(P, 0.013, 9.0) > 0.7] = vert
        return col
    o = _montre('horloge_montre_capitaine', 'La montre du Capitaine', boite, hexa('#A88235'), hexa('#EFE2BF'), hexa('#3A2E22'), fele=True)
    # une ficelle de marin : de l'anneau au bas de la montre, en suivant le bord ; l'étiquette se noue au bout
    pts = [V(0.008, 0.009, -RM - 0.019)] + [V((RM + 0.006) * np.sin(a), 0.004, -(RM + 0.006) * np.cos(a)) for a in np.linspace(0.45, np.pi, 9)] + [V(0, 0.003, RM + 0.012)]
    for k, (a, b) in enumerate(zip(pts, pts[1:])):
        o.forme(C(f'ficelle{k}', None, a, b, 0.0019, couleur='#D8C9A0' if k % 2 else '#C2B083', maille=0.35))
    o.accroche('etiquette', (0, 0.002, RM + 0.012), **HAUT)
    return o


# ── Ce qui sert à remonter l'horloge ─────────────────────────────────────────────────────────────────────────────────
BRAS = 0.075                              # la longueur du bras de la manivelle


def manivelle():
    """La manivelle, à part du mécanisme : elle tourne sur son origine autour de z (l'axe entre dans le mécanisme, vers -z),
    la poignée vers +z, en haut au repos. Prise « paume » : la boule de bois."""
    o = _objet('horloge_manivelle', "La manivelle de l'horloge", 128)
    K = o.couleurs(fer=FER, clair='#6B727B', bois='#B5583A', bois2='#8E3F28', laiton=LAITON)
    o.forme(Cy('axe', None, V(0, 0, -0.05), V(0, 0, 0.012), 0.012, couleur=K['clair'], cotes=12))
    o.forme(Cy('moyeu', None, V(0, 0, 0), V(0, 0, 0.02), 0.021, couleur=K['laiton'], cotes=16))
    o.forme(Bo('bras', None, V(0, BRAS / 2, 0.01), V(0.0085, BRAS / 2 + 0.006, 0.005), couleur=K['fer'], proxy='meuble', partie='meuble'))
    o.forme(E('bout', None, V(0, BRAS, 0.01), V(0.015, 0.015, 0.0055), couleur=K['fer'], maille=0.5))
    o.forme(Cy('tige', None, V(0, BRAS, 0.01), V(0, BRAS, 0.083), 0.0055, couleur=K['clair'], cotes=8))
    o.forme(E('poignee', None, V(0, BRAS, 0.095), V(0.019, 0.019, 0.021), couleur=K['bois'], maille=0.6, doux=True, proxy='objet', partie='meuble'))
    o.forme(T('cercle', None, V(0, BRAS, 0.095), 0.0186, 0.0016, R=np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float), couleur=K['bois2'], maille=0.5))
    o.prise('poignee', 'paume', centre=[0, BRAS, 0.095], rayon=0.0195)
    o.zone('manivelle', (0, 0, 0.03), (BRAS + 0.03, BRAS + 0.03, 0.06))
    o.info['tourne'] = dict(axe=[0, 0, 1], rayon=BRAS)
    return o


def cle():
    """La grosse clé de Boulon, la mâchoire sur l'écrou : elle tourne sur son origine autour de z, le manche en haut au repos.
    Prise « paume » : la boule au bout du manche."""
    o = _objet('horloge_cle', 'La clé de Boulon', 128)
    K = o.couleurs(acier='#8FA0B2', clair='#C3CFDA', rouge='#D9534A', ecrou=LAITON)
    long = 0.1
    o.forme(Cy('ecrou', None, V(0, 0, -0.012), V(0, 0, 0.018), 0.0165, couleur=K['ecrou'], cotes=6))
    for k in range(9):                                    # la mâchoire : une pince ouverte vers le bas
        a0, a1 = [np.pi / 2 + (j / 9 - 0.5) * 4.6 for j in (k, k + 1)]
        o.forme(C(f'machoire{k}', None, V(0.024 * np.cos(a0), 0.024 * np.sin(a0), 0.006), V(0.024 * np.cos(a1), 0.024 * np.sin(a1), 0.006), 0.0068, couleur=K['clair'], maille=0.4))
    o.forme(Bo('manche', None, V(0, 0.028 + (long - 0.028) / 2, 0.006), V(0.0085, (long - 0.028) / 2 + 0.002, 0.0048), couleur=K['acier'], proxy='meuble', partie='meuble'))
    o.forme(Cy('tige', None, V(0, long, 0.006), V(0, long, 0.05), 0.0055, couleur=K['acier'], cotes=8))
    o.forme(E('boule', None, V(0, long, 0.06), V(0.02, 0.02, 0.02), couleur=K['rouge'], maille=0.6, doux=True, proxy='objet', partie='meuble'))
    o.prise('boule', 'paume', centre=[0, long, 0.06], rayon=0.0205)
    o.zone('cle', (0, 0.04, 0.03), (0.05, 0.09, 0.06))
    o.info['tourne'] = dict(axe=[0, 0, 1], rayon=long)
    return o


def bourse():
    """La bourse des courses de Barnabé : du cuir, un cordon bleu de facteur, trois gemmes qui dépassent."""
    o = _objet('horloge_bourse', 'La bourse des courses de Barnabé', 256, True)
    K = o.couleurs(cuir='#9A6238', sombre='#6F4325', fil='#F0D9A8', cordon='#2F5D9A', gemme='#3FB6C9', gemme2='#7ED9E3', piece='#C98A4B')

    def cuir(P):
        col = np.tile(K['cuir'], (len(P), 1))
        col[bruit(P, 0.03, 4.0) > 0.62] = K['cuir'] * 0.92
        q = np.maximum(np.abs(P[:, 0] - 0.026), np.abs(P[:, 1] - 0.036))              # une pièce recousue
        devant = P[:, 2] > 0.02
        col[devant & (q < 0.0165)] = K['piece']
        col[devant & (np.abs(q - 0.0165) < 0.0013) & (np.sin((P[:, 0] + P[:, 1]) * 700) > -0.2)] = K['fil']
        col[P[:, 1] < 0.006] = K['sombre']
        return col
    o.forme(E('ventre', None, V(0, 0.04, 0), V(0.062, 0.042, 0.05), coupe=0.0, paint=cuir, proxy='objet', partie='objet'))
    o.forme(C('cou', None, V(0, 0.07, 0), V(0, 0.092, 0), 0.036, 0.02, couleur=K['cuir'], maille=0.8))
    for k in range(9):                                    # le haut froncé, ouvert en corolle
        a = 2 * np.pi * k / 9
        o.forme(C(f'fronce{k}', None, V(0.017 * np.cos(a), 0.094, 0.017 * np.sin(a)), V(0.036 * np.cos(a), 0.116, 0.034 * np.sin(a)), 0.0085, 0.0095, couleur=K['cuir'] if k % 2 else K['sombre'], maille=0.45))
    o.forme(T('cordon', None, V(0, 0.095, 0), 0.0235, 0.0042, couleur=K['cordon'], maille=0.7))
    for s in (-1, 1):
        o.forme(C(f'bout{s}', None, V(s * 0.005, 0.094, 0.024), V(s * 0.019, 0.064, 0.051), 0.0032, couleur=K['cordon'], maille=0.4))
        o.forme(E(f'gland{s}', None, V(s * 0.02, 0.06, 0.053), V(0.006, 0.008, 0.006), couleur=K['cordon'], maille=0.4))
    for k, (x, y, z, a) in enumerate(((-0.011, 0.114, 0.004, 0.3), (0.012, 0.117, 0.002, 1.2), (0.0, 0.112, -0.012, 2.0))):
        for s in (-1, 1):                                 # une gemme : deux pointes accolées
            o.forme(Cy(f'gemme{k}{s}', None, V(x, y, z), V(x, y + s * 0.014, z), 0.0115, 0.002 if s < 0 else 0.006, couleur=K['gemme2'] if (k + (s > 0)) % 2 else K['gemme'], cotes=6))
    o.prise('paume', 'paume', centre=[0, 0.04, 0], rayon=0.05)
    o.zone('bourse', (0, 0.06, 0), (0.07, 0.065, 0.06))
    o.info['pose'] = dict(hauteur=0.0)
    return o


# ── Le pain de Rosalie ───────────────────────────────────────────────────────────────────────────────────────────────
def pain(brule):
    """Le même gros pain : tout noir le matin, doré quand Mirabou est de nouveau à l'heure."""
    o = _objet('horloge_pain_brule' if brule else 'horloge_pain_dore', 'Le pain brûlé' if brule else 'Le pain doré', 256, True)
    K = o.couleurs(dessus='#2A2320' if brule else '#C27A33', flanc='#43342B' if brule else '#DE9A48', dessous='#1D1917' if brule else '#B9702F',
                   entaille='#5B4334' if brule else '#F6DDA6', poudre='#6E655E' if brule else '#FBF1DC')

    def croute(P):
        k = np.clip(P[:, 1] / 0.1, 0, 1)[:, None]
        col = K['flanc'] * (1 - k) + K['dessus'] * k
        col[P[:, 1] < 0.008] = K['dessous']
        # trois entailles en travers, la mie dedans ; autour, de la farine (ou de la cendre)
        u = P[:, 0] + P[:, 2] * 0.55
        for c in (-0.062, 0.0, 0.062):
            col[(np.abs(u - c) < 0.0085) & (np.abs(P[:, 2]) < 0.052) & (P[:, 1] > 0.045)] = K['entaille']
        col[(bruit(P, 0.011, 5.0) > 0.76) & (P[:, 1] > 0.04)] = K['poudre']
        return col
    o.forme(E('miche', None, V(0, 0.048, 0), V(0.135, 0.055, 0.082), coupe=0.0, paint=croute, proxy='objet', partie='objet'))
    if brule:                                             # il a gonflé de travers, puis durci : des cloques et des éclats
        for k, (x, y, z, r) in enumerate(((-0.075, 0.085, 0.026, 0.021), (0.03, 0.096, -0.026, 0.025), (0.096, 0.072, 0.022, 0.018), (-0.03, 0.092, -0.044, 0.016))):
            o.forme(E(f'cloque{k}', None, V(x, y, z), V(r, r * 0.6, r), couleur=K['dessus'] if k % 2 else K['flanc'], maille=0.5))
    for s, nom_ in ((-1, 'gauche'), (1, 'droite')):
        o.prise(nom_, 'porter', centre=[s * 0.07, 0.0, 0.05], normale=[0, 1, 0], largeur=0.16)
    o.accroche('fumee', (0, 0.1, 0), **HAUT)
    o.zone('pain', (0, 0.05, 0), (0.14, 0.06, 0.09))
    o.info['pose'] = dict(hauteur=0.0)
    return o

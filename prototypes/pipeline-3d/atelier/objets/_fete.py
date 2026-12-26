# Les objets de la fête de la Grande Lanterne (lot FD3, chapitre de la fête, 24/12) : ce qu'on charge sur la place, ce
# qu'on monte au sommet, ce qu'on y pose. Un petit fichier par objet (fete_*.py) appelle la fonction d'ici.
# Ce qui les tient ensemble :
#   - les couleurs de la fête (celles du village : rouge des toits, crème, or, vert, bleu) ; le violet reste à la tarte ;
#   - bois et planches de la charte (fabrique/matieres.py) ;
#   - les trois lumières au choix (lentille, miroir, lucioles) ont la même origine (le milieu du dessous), à peu près la
#     même taille et les mêmes prises (`lumiere`) : elles se posent au même endroit dans la Lanterne, et aucune ne
#     paraît meilleure qu'une autre ;
#   - rien n'est écrit : des étiquettes vierges, que le jeu remplit avec les fiches.
# La clochette des gardiens est celle de Mamie (src/echo.ts, `clochette`), la tarte violette boulangerie_tarte_mures.
# Ce qui brille, vole ou vacille se fait dans la page (src/fete-objets.ts). Le préfixe « _ » : ce n'est pas un objet.
import math

import numpy as np

from fabrique.base import Bo, C, Cy, E, Prisme, Rx, Ry, Rz, T, V, Zf
from fabrique.matieres import bois, planche, ton
from fabrique.ouvrage import Objet
from objets._enquete import papier
from objets.lettre import prises_cotes

ROUGE, CREME, VERT, OR, BLEU = '#C0533A', '#F7EFE0', '#4F8A3C', '#E0A93C', '#3E7DB8'
COUL = dict(rouge=ROUGE, creme=CREME, vert=VERT, or_=OR, bleu=BLEU, laiton='#C9A04A', laiton2='#9C7A32', fer='#3D4148',
            corde='#C9B386', fraise='#D8343C', mie='#EBC98C', dore='#DE9A48', rose='#F2A7BC', rose2='#F9D3DD', feuille='#5E9C4B')


def objet(nom, titre, image=512, lisse=False):
    o = Objet(f'fete_{nom}', titre, image=image, mode='assemble', lisse=lisse)
    return o, o.couleurs(**COUL)


# ─── Monter au sommet : la charrette, la chaise à porteurs, les caisses ──────────────────────────────────────────
# Barnabé y monte avec sa patte plâtrée : les mêmes mesures qu'au fauteuil de la poste (assise à 17,5 cm du plancher où
# il a les pieds, le talon plâtré sur un repose-pied de 15 cm, 39,5 cm devant).
ASSISE, REPOSE, DEVANT = 0.175, 0.15, 0.395
PLANCHER, CHAR_L, CHAR_P = 0.36, 0.95, 0.46       # la charrette : hauteur du plancher, demi-longueur (x), demi-largeur (z)
ROUE_R = 0.25
ESSIEUX = (-0.55, 0.55)
PLACES_CAISSES = [(x, z) for x in (0.32, 0.64) for z in (-0.21, 0.21)]
CX, CY, CZ = 0.38, 0.22, 0.27                     # une caisse : largeur, hauteur, profondeur


def siege(o, K, base, ou, repose):
    """Un siège rouge à dossier, à la taille de Barnabé assis (il regarde +z), et son repose-pied ; `ou` : passe du
    repère du siège à celui de l'objet (V -> V), `base` : la hauteur du plancher sous ses pieds."""
    p, R = ou
    f = lambda *a: p + R @ V(*a) + V(0, base, 0)
    o.forme(Bo('assise', None, f(0, ASSISE / 2 - 0.02, -0.11), V(0.3, ASSISE / 2 - 0.02, 0.17), R=R, paint=planche(), proxy='meuble', partie='meuble'))
    o.forme(E('coussin', None, f(0, ASSISE - 0.035, -0.1), V(0.31, 0.034, 0.18), R=R, couleur=K['rouge'], doux=True))
    o.forme(Bo('dossier', None, f(0, 0.4, -0.335), V(0.33, 0.24, 0.022), R=R, paint=planche((0, 1, 0)), proxy='meuble', partie='meuble'))
    o.forme(E('dossier_rond', None, f(0, 0.64, -0.335), V(0.33, 0.1, 0.022), R=R, paint=planche((0, 1, 0))))
    o.forme(E('dossier_coussin', None, f(0, 0.42, -0.31), V(0.26, 0.2, 0.03), R=R, couleur=K['rouge'], doux=True))
    if repose:
        o.forme(Bo('repose', None, f(-0.11, REPOSE / 2 - 0.012, DEVANT), V(0.09, REPOSE / 2 - 0.012, 0.09), R=R, paint=planche(), proxy='meuble', partie='meuble'))
        o.forme(E('repose_coussin', None, f(-0.11, REPOSE - 0.024, DEVANT), V(0.1, 0.024, 0.1), R=R, couleur=K['bleu'], doux=True))
        c = p + R @ V(-0.105, 0, DEVANT)
        o.appui('repose', hauteur=base + REPOSE, largeur=0.2, profondeur=0.2, centre=(c[0], c[2]))


def fanions(o, K, nom, a, b, n, creux=0.06, taille=0.075, sens=Zf):
    """Une corde de petits drapeaux de a à b, qui pend de `creux` au milieu ; les drapeaux sont dans le plan de la corde."""
    u = (b - a) / np.linalg.norm(b - a)
    pts = [a + (b - a) * (k / n) - V(0, creux * (1 - (2 * k / n - 1) ** 2), 0) for k in range(n + 1)]
    couleurs = ('rouge', 'creme', 'or_', 'vert', 'bleu')
    R = np.stack([sens, V(0, 1, 0), np.cross(sens, V(0, 1, 0))], axis=1)       # l'épaisseur (x du prisme) le long de `sens`
    for k in range(n):
        o.forme(C(f'{nom}_corde{k}', None, pts[k], pts[k + 1], 0.005, couleur=K['corde'], maille=0.4))
        m, l = (pts[k] + pts[k + 1]) / 2, float(np.linalg.norm(b - a)) / n * 0.42
        o.forme(Prisme(f'{nom}{k}', None, m, [(-l, 0), (l, 0), (0, -taille * 1.35)], 0.003, R=R, couleur=K[couleurs[k % 5]]))
    return u


def charrette():
    """La charrette de la fête : elle avance vers +x. À l'arrière, le siège de Barnabé (place « barnabe », tourné vers
    l'avant) ; à l'avant, quatre places de caisses (« place.0-3 ») et, par-dessus, celle du gâteau (accroche
    « gateau »). Les roues sont à part (fete_roue, accroches « roue.0-3 ») : la page les fait tourner (src/fete-objets.ts)."""
    o, K = objet('charrette', 'La charrette de la fête', 1024)
    L, P, H = CHAR_L, CHAR_P, PLANCHER
    o.forme(Bo('plateau', None, V(0, H - 0.025, 0), V(L, 0.025, P), paint=planche(), proxy='meuble', partie='meuble'))
    for i, s in enumerate((-1, 1)):
        o.forme(Bo(f'longeron{i}', None, V(0, H - 0.075, s * 0.3), V(L - 0.05, 0.03, 0.035), paint=bois((1, 0, 0))))
        # Les ridelles : une lisse posée sur quatre montants ; on voit le chargement entre eux.
        for k, x in enumerate((-L + 0.03, -0.3, 0.3, L - 0.03)):
            o.forme(Bo(f'montant{i}{k}', None, V(x, H + 0.085, s * (P - 0.02)), V(0.02, 0.085, 0.018), paint=bois()))
        # À gauche (z+), entre les deux roues, la ridelle s'ouvre : c'est par là qu'un petit oiseau pose une caisse (prise « charger »).
        bouts = [(-L, L, 11)] if s < 0 else [(-L, -0.28, 4), (0.28, L, 4)]
        for j, (x0, x1, n) in enumerate(bouts):
            o.forme(Bo(f'lisse{i}{j}', None, V((x0 + x1) / 2, H + 0.17, s * (P - 0.02)), V((x1 - x0) / 2, 0.02, 0.022), couleur=K['rouge'], proxy='meuble', partie='meuble'))
            fanions(o, K, f'fanion{i}{j}', V(x0 + 0.05, H + 0.15, s * (P + 0.012)), V(x1 - 0.05, H + 0.15, s * (P + 0.012)), n, creux=0.03, sens=V(0, 0, s))
    for i, x in enumerate(ESSIEUX):
        o.forme(Cy(f'essieu{i}', None, V(x, ROUE_R, -P - 0.12), V(x, ROUE_R, P + 0.12), 0.022, couleur=K['fer'], cotes=8))
        o.forme(Bo(f'sellette{i}', None, V(x, ROUE_R + 0.04, 0), V(0.035, 0.035, 0.32), paint=bois((0, 0, 1))))
        for j, s in enumerate((-1, 1)):
            o.accroche(f'roue.{2 * i + j}', [x, ROUE_R, s * (P + 0.08)], normale=(0, 0, s), haut=(0, 1, 0))
    o.forme(Bo('avant', None, V(L - 0.015, H + 0.06, 0), V(0.015, 0.06, P - 0.04), paint=planche((0, 0, 1))))
    # Le timon et sa barre : on tire des deux côtés.
    o.forme(C('timon', None, V(L - 0.1, H - 0.09, 0), V(L + 0.72, 0.36, 0), 0.026, paint=bois((1, 0, 0)), maille=0.5))
    o.forme(C('barre', None, V(L + 0.72, 0.36, -0.3), V(L + 0.72, 0.36, 0.3), 0.02, couleur=K['rouge'], maille=0.5))
    for i, s in enumerate((-1, 1)):
        o.prise('tirer.' + 'RL'[i], 'porter', centre=[L + 0.72, 0.34, s * 0.2], normale=[0, 1, 0])
    # Deux petites lanternes, aux coins de devant.
    for i, s in enumerate((-1, 1)):
        x, z = L - 0.03, s * (P - 0.02)
        o.forme(Cy(f'pique{i}', None, V(x, H + 0.17, z), V(x, H + 0.4, z), 0.012, couleur=K['fer'], cotes=6))
        o.forme(E(f'globe{i}', None, V(x, H + 0.45, z), V(0.045, 0.055, 0.045), couleur='#FFE3A0', maille=0.45, doux=True))
        o.forme(Cy(f'chapeau{i}', None, V(x, H + 0.49, z), V(x, H + 0.535, z), 0.045, 0.008, couleur=K['fer'], cotes=8))
    siege(o, K, H, (V(-0.55, 0, 0), Ry(math.pi / 2)), True)
    o.place('barnabe', (-0.55, 0.0), math.pi / 2, assise=ASSISE, y=H)
    for k, (x, z) in enumerate(PLACES_CAISSES):
        o.prise(f'place.{k}', 'place', centre=[x, H, z], long=[0, 0, 1], largeur=CZ)
        o.accroche(f'caisse.{k}', [x, H, z], normale=(0, 1, 0), haut=(-1, 0, 0))
        o.zone(f'place.{k}', [x, H + CY / 2, z], [CZ / 2, CY / 2, CX / 2])
    o.prise('charger', 'place', centre=[0.12, H, 0.27], long=[1, 0, 0], largeur=CZ)       # par l'ouverture ; puis on la pousse à sa place
    o.accroche('gateau', [0.48, H + CY + 0.004, 0], normale=(0, 1, 0), haut=(0, 0, -1))
    o.appui('plateau', hauteur=H, largeur=0.72, profondeur=2 * P - 0.1, centre=(0.52, 0))
    o.zone('charrette', [0, H + 0.1, 0], [L, 0.3, P])
    return o


def roue():
    """Une roue de la charrette, couchée (l'axe est y, le moyeu vers le haut : le dehors) ; origine au milieu."""
    o, K = objet('roue', 'Une roue de la charrette', 256)
    o.forme(T('jante', None, V(0, 0, 0), ROUE_R - 0.026, 0.026, couleur=K['rouge'], maille=0.7))
    o.forme(Cy('moyeu', None, V(0, -0.045, 0), V(0, 0.055, 0), 0.05, 0.042, paint=bois(), cotes=12))
    o.forme(E('clou', None, V(0, 0.055, 0), V(0.024, 0.014, 0.024), couleur=K['or_'], maille=0.4))
    for k in range(8):
        a = k * math.pi / 4
        o.forme(C(f'rayon{k}', None, V(0.03 * math.cos(a), 0, 0.03 * math.sin(a)), V(0.21 * math.cos(a), 0, 0.21 * math.sin(a)), 0.014, couleur=K['creme'], maille=0.4))
    return o


BRAS_Y, BRAS_X, PORTEURS = 0.33, 0.25, (1.14, -0.86)   # la chaise : hauteur et écart des bras, où se tiennent les porteurs (z)


def chaise_porteurs():
    """La chaise à porteurs des castors (sans pont, c'est eux qui montent Barnabé) : deux longs bras de bois, le siège
    au-dessus, un marchepied dessous. Elle avance vers +z. Les castors marchent entre les bras, un devant, un derrière
    (places « porteur.avant » et « porteur.arriere ») ; origine au sol : posée, elle tient sur ses quatre pieds."""
    o, K = objet('chaise_porteurs', 'La chaise à porteurs', 1024)
    base = BRAS_Y + 0.07 - ASSISE + 0.02
    for i, s in enumerate((-1, 1)):
        o.forme(C(f'bras{i}', None, V(s * BRAS_X, BRAS_Y, -1.12), V(s * BRAS_X, BRAS_Y, 1.4), 0.022, paint=bois((0, 0, 1)), maille=0.6, proxy='meuble', partie='meuble'))
        for j, z in enumerate((-1.12, 1.4)):
            o.forme(E(f'bout{i}{j}', None, V(s * BRAS_X, BRAS_Y, z), V(0.034, 0.034, 0.034), couleur=K['rouge'], maille=0.4))
        for j, z in enumerate((-0.3, 0.52)):
            o.forme(Bo(f'pied{i}{j}', None, V(s * BRAS_X, BRAS_Y / 2, z), V(0.022, BRAS_Y / 2, 0.022), paint=bois()))
        for j, (z, nom) in enumerate(zip(PORTEURS, ('avant', 'arriere'))):
            o.prise(f'{nom}.' + 'RL'[i], 'porter', centre=[s * BRAS_X, BRAS_Y - 0.02, z + 0.06], normale=[0, 1, 0])
    for j, z in enumerate((-0.3, 0.02)):
        o.forme(C(f'traverse{j}', None, V(-BRAS_X, BRAS_Y + 0.02, z), V(BRAS_X, BRAS_Y + 0.02, z), 0.02, paint=bois((1, 0, 0)), maille=0.4))
    o.forme(Bo('marchepied', None, V(0, base - 0.015, 0.34), V(BRAS_X - 0.03, 0.015, 0.2), paint=planche(), proxy='meuble', partie='meuble'))
    for i, s in enumerate((-1, 1)):
        for j, z in enumerate((0.16, 0.52)):
            o.forme(C(f'suspente{i}{j}', None, V(s * (BRAS_X - 0.03), base - 0.01, z), V(s * BRAS_X, BRAS_Y, z), 0.009, couleur=K['corde'], maille=0.4))
    siege(o, K, base, (V(0, 0, 0), np.eye(3)), True)
    # Une guirlande de feuilles et de fleurs sur le dossier : c'est jour de fête.
    for k in range(9):
        a = math.pi * k / 8
        p = V(0.33 * math.cos(a), base + 0.62 + 0.12 * math.sin(a), -0.32)
        o.forme(E(f'feuille{k}', None, p, V(0.045, 0.032, 0.03), R=Rz(a), couleur=K['feuille'], maille=0.35))
        if k % 2 == 0:
            o.forme(E(f'fleur{k}', None, p + V(0, 0.012, 0.03), V(0.026, 0.026, 0.016), couleur=K[('or_', 'rouge', 'creme')[(k // 2) % 3]], maille=0.4))
    o.place('barnabe', (0.0, 0.0), 0.0, assise=ASSISE, y=base)
    for z, nom in zip(PORTEURS, ('avant', 'arriere')):
        o.place(f'porteur.{nom}', (0.0, z), 0.0, y=0.0)
    return o


def brancard():
    """Le brancard des castors (sans pont, ils portent aussi les caisses) : une civière de planches entre deux bras, sur
    quatre pieds courts. Elle avance vers +x ; trois caisses côte à côte (« place.0-2 »), posées depuis z+."""
    o, K = objet('brancard', 'Le brancard des castors', 512)
    H, L, P = 0.2, 0.64, 0.17
    for k in range(7):
        o.forme(Bo(f'planche{k}', None, V(-0.54 + 0.18 * k, H - 0.012, 0), V(0.082, 0.012, P + 0.03), paint=planche((0, 0, 1)), proxy='meuble', partie='meuble'))
    for i, s in enumerate((-1, 1)):
        z = s * P
        o.forme(C(f'bras{i}', None, V(-L - 0.42, H - 0.046, z), V(L + 0.42, H - 0.046, z), 0.022, paint=bois((1, 0, 0)), maille=0.6, proxy='meuble', partie='meuble'))
        for j, t in enumerate((-1, 1)):
            o.forme(E(f'bout{i}{j}', None, V(t * (L + 0.42), H - 0.046, z), V(0.034, 0.034, 0.034), couleur=K['rouge'], maille=0.4))
            o.forme(Bo(f'pied{i}{j}', None, V(t * (L - 0.1), (H - 0.05) / 2, z), V(0.022, (H - 0.05) / 2, 0.022), paint=bois()))
            o.forme(T(f'corde{i}{j}', None, V(t * (L - 0.02), H - 0.046, z), 0.026, 0.009, R=Rz(math.pi / 2), couleur=K['corde'], maille=0.35))
            o.prise(('arriere.', 'avant.')[j] + 'RL'[i], 'porter', centre=[t * (L + 0.3), H - 0.066, z], normale=[0, 1, 0])
    for k in range(3):
        x = (k - 1) * (CX + 0.03)
        o.prise(f'place.{k}', 'place', centre=[x, H, 0], long=[1, 0, 0], largeur=CZ)
        o.accroche(f'caisse.{k}', [x, H, 0], normale=(0, 1, 0), haut=(0, 0, -1))
    o.appui('plateau', hauteur=H, largeur=2 * L, profondeur=2 * P, centre=(0, 0))
    o.zone('brancard', [0, 0.25, 0], [L + 0.1, 0.27, P + 0.1])
    return o


def _caisse(nom, titre):
    """Une caisse ouverte, à porter à deux mains : cotes et prises communes, une étiquette vierge devant (« nom »)."""
    o, K = objet(f'caisse_{nom}', titre, 512)
    x, y, z = CX / 2, CY, CZ / 2
    o.forme(Bo('fond', None, V(0, 0.012, 0), V(x - 0.012, 0.012, z - 0.012), paint=planche()))
    for i, s in enumerate((-1, 1)):
        for j, yy in enumerate((0.045, 0.108, 0.171)):
            k = 0.029 if j < 2 else 0.03
            o.forme(Bo(f'long{i}{j}', None, V(0, yy, s * (z - 0.008)), V(x, k, 0.008), paint=planche((1, 0, 0))))
            o.forme(Bo(f'court{i}{j}', None, V(s * (x - 0.008), yy, 0), V(0.008, k, z - 0.016), paint=planche((0, 0, 1))))
        for j, t in enumerate((-1, 1)):
            o.forme(Bo(f'coin{i}{j}', None, V(s * (x - 0.024), y / 2 - 0.006, t * (z - 0.024)), V(0.012, y / 2 - 0.006, 0.012), paint=bois()))
    o.forme(Bo('volume', None, V(0, 0.1, 0), V(x - 0.02, 0.09, z - 0.02), couleur='#7E5E40', proxy='objet', partie='objet'))
    o.forme(Bo('carton', None, V(0, 0.108, z + 0.001), V(0.125, 0.046, 0.002), couleur=K['creme']))
    o.etiquette('nom', [0, 0.108, z + 0.0035], 0.235, 0.08)
    o.prise('cotes', 'deux-mains', centre=[0, 0.11, 0], ecart=CX, largeur=CX, hauteur=CY, profondeur=CZ,
            mains=dict(L=dict(point=[x, 0.11, 0], paume=[-1, 0, 0]), R=dict(point=[-x, 0.11, 0], paume=[1, 0, 0])))
    for n, s in (('porter.L', 1), ('porter.R', -1)):
        o.prise(n, 'porter', centre=[s * 0.15, 0.0, z - 0.02], normale=[0, 1, 0], largeur=CZ)
    o.appui('dessus', hauteur=CY, largeur=CX, profondeur=CZ)
    return o, K


def caisse_vaisselle():
    o, K = _caisse('vaisselle', 'La caisse de vaisselle')
    for k in range(5):
        o.forme(Cy(f'assiette{k}', None, V(-0.09 + k * 0.022, 0.2, -0.03), V(-0.082 + k * 0.022, 0.2, -0.03), 0.075, couleur=K[('creme', 'bleu')[k % 2]], cotes=18))
    for k, (x, z) in enumerate(((0.08, -0.06), (0.13, 0.02), (0.07, 0.05))):
        o.forme(Cy(f'gobelet{k}', None, V(x, 0.18, z), V(x, 0.25, z), 0.024, 0.031, couleur=K[('or_', 'rouge', 'or_')[k]], cotes=12))
    o.forme(E('torchon', None, V(-0.05, 0.195, 0.07), V(0.12, 0.022, 0.045), couleur=K['rouge'], maille=0.5, doux=True))
    return o


def caisse_instruments():
    o, K = _caisse('instruments', 'La caisse des instruments')
    # Un tambour, une trompette qui dépasse, deux maracas.
    o.forme(Cy('tambour', None, V(-0.09, 0.17, 0.0), V(-0.09, 0.26, 0.0), 0.078, couleur=K['rouge'], cotes=18))
    o.forme(Cy('peau', None, V(-0.09, 0.26, 0.0), V(-0.09, 0.266, 0.0), 0.076, couleur=K['creme'], cotes=18))
    for k, y in enumerate((0.2, 0.258)):
        o.forme(T(f'cercle{k}', None, V(-0.09, y, 0), 0.079, 0.006, couleur=K['or_'], maille=0.5))
    a, b = V(0.02, 0.16, -0.05), V(0.13, 0.36, -0.03)
    o.forme(C('tuyau', None, a, b, 0.012, couleur=K['laiton'], maille=0.5))
    o.forme(Cy('pavillon', None, b, b + (b - a) * 0.28, 0.014, 0.055, couleur=K['laiton'], cotes=16))
    for k, (x, z) in enumerate(((0.09, 0.06), (0.14, 0.03))):
        o.forme(C(f'manche{k}', None, V(x, 0.15, z), V(x + 0.02, 0.25, z + 0.01), 0.008, couleur=K['mie'], maille=0.4))
        o.forme(E(f'maraca{k}', None, V(x + 0.026, 0.28, z + 0.012), V(0.03, 0.038, 0.03), couleur=K[('vert', 'bleu')[k]], maille=0.5, doux=True))
    return o


def caisse_decorations():
    o, K = _caisse('decorations', 'La caisse des décorations')
    # Des lanternes de papier pliées, une corde de fanions qui déborde, un rouleau de ruban.
    for k, (x, z, c) in enumerate(((-0.11, -0.04, 'or_'), (-0.02, -0.05, 'rouge'), (0.08, -0.04, 'vert'))):
        o.forme(E(f'lampion{k}', None, V(x, 0.215, z), V(0.046, 0.055, 0.046), couleur=K[c], maille=0.5, doux=True))
        o.forme(Cy(f'cercle{k}', None, V(x, 0.265, z), V(x, 0.275, z), 0.018, couleur=K['fer'], cotes=10))
    pts = [V(-0.13, 0.2, 0.05), V(-0.04, 0.225, 0.09), V(0.05, 0.215, 0.12), V(0.1, 0.18, 0.15)]
    for k in range(3):
        o.forme(C(f'corde{k}', None, pts[k], pts[k + 1], 0.005, couleur=K['corde'], maille=0.4))
        o.forme(Prisme(f'fanion{k}', None, (pts[k] + pts[k + 1]) / 2 + V(0, 0, 0.004), [(-0.032, 0), (0.032, 0), (0, -0.07)], 0.003, R=Ry(-math.pi / 2), couleur=K[('bleu', 'creme', 'rouge')[k]]))
    o.forme(T('ruban', None, V(0.125, 0.2, 0.045), 0.03, 0.017, R=Rx(0.9), couleur=K['bleu'], maille=0.6))
    return o


# ─── La table ────────────────────────────────────────────────────────────────────────────────────────────────────
TH, TL, TP = 0.5, 1.5, 0.42


def table():
    """La table de la fête, nappe mise, vide : l'enfant la dresse. Accroches : « couvert.0-7 » (le long des deux côtés),
    « gateau » au milieu, « tarte », « corbeille », « plat.0-1 » (la gourmandise la plus offerte), « bouquet.0-1 »."""
    o, K = objet('table', 'La table de la fête', 1024)
    o.forme(Bo('plateau', None, V(0, TH - 0.025, 0), V(TL, 0.02, TP), paint=planche(), proxy='meuble', partie='meuble'))
    for i, s in enumerate((-1, 1)):
        for j, d in enumerate((-1, 1)):
            o.forme(C(f'pied{i}{j}', None, V(s * (TL - 0.2), 0.02, d * (TP - 0.1)), V(s * (TL - 0.26), TH - 0.04, d * (TP - 0.18)), 0.034, paint=bois(), maille=0.5))

    def nappe(P):
        col = np.tile(K['creme'], (len(P), 1))
        bord = (np.abs(P[:, 2]) > TP - 0.075) & (np.abs(P[:, 2]) < TP - 0.045) | (np.abs(P[:, 0]) > TL - 0.075) & (np.abs(P[:, 0]) < TL - 0.045)
        col[bord] = K['rouge']
        return col
    o.forme(Bo('nappe', None, V(0, TH - 0.002, 0), V(TL + 0.012, 0.004, TP + 0.012), paint=nappe))
    # Le tombant : une bande, puis des pointes de couleur tout autour (comme les fanions).
    def tombant(nom, c, demi, n, axe):
        R = np.eye(3) if axe == 'x' else Ry(math.pi / 2)
        o.forme(Bo(nom, None, c, V(demi, 0.06, 0.004), R=R, couleur=K['creme']))
        for k in range(n):
            m = c + R @ V(-demi + (k + 0.5) * 2 * demi / n, -0.058, 0)
            o.forme(Prisme(f'{nom}{k}', None, m, [(-demi / n, 0), (demi / n, 0), (0, -0.09)], 0.0038, R=R @ Ry(math.pi / 2), couleur=K[('rouge', 'or_', 'vert', 'bleu')[k % 4]]))
    for i, s in enumerate((-1, 1)):
        tombant(f'tombe_z{i}', V(0, TH - 0.062, s * (TP + 0.01)), TL + 0.012, 20, 'x')
        tombant(f'tombe_x{i}', V(s * (TL + 0.01), TH - 0.062, 0), TP + 0.012, 6, 'z')
    y = TH + 0.003
    for i, d in enumerate((1, -1)):
        for j, x in enumerate((-1.12, -0.42, 0.42, 1.12)):
            o.accroche(f'couvert.{4 * i + j}', [x, y, d * 0.3], normale=(0, 1, 0), haut=(0, 0, -d))
    for nom, x in (('gateau', 0.0), ('tarte', -0.55), ('corbeille', 0.55), ('plat.0', -0.86), ('plat.1', 0.86), ('bouquet.0', -1.3), ('bouquet.1', 1.3)):
        o.accroche(nom, [x, y, 0.0], normale=(0, 1, 0), haut=(0, 0, -1))
    o.appui('dessus', hauteur=y, largeur=2 * TL, profondeur=2 * TP)
    o.zone('table', [0, TH, 0], [TL, 0.2, TP])
    return o


def couvert():
    """Une assiette, un gobelet et une serviette pliée ; origine sous l'assiette, le convive est vers +z."""
    o, K = objet('couvert', 'Un couvert', 256, lisse=True)
    o.forme(Cy('assiette', None, V(0, 0, 0), V(0, 0.014, 0), 0.062, 0.092, couleur=K['creme'], cotes=24))
    o.forme(T('filet', None, V(0, 0.014, 0), 0.089, 0.005, couleur=K['bleu'], maille=0.6))
    o.forme(Cy('gobelet', None, V(0.125, 0, -0.06), V(0.125, 0.075, -0.06), 0.026, 0.034, couleur=K['or_'], cotes=14))
    o.forme(Cy('jus', None, V(0.125, 0.07, -0.06), V(0.125, 0.0762, -0.06), 0.029, couleur=K['fraise'], cotes=14))
    o.forme(Prisme('serviette', None, V(-0.13, 0.0, 0), [(-0.05, 0), (0.05, 0), (0, 0.075)], 0.012, R=Ry(0.5), couleur=K['rouge']))
    return o


def gobelet():
    """Le gobelet du couvert, seul : celui qu'on lève (src/gestes-fete.ts, `Gobelet`) ; origine sous le fond."""
    o, K = objet('gobelet', 'Un gobelet', 256, lisse=True)
    o.forme(Cy('gobelet', None, V(0, 0, 0), V(0, 0.075, 0), 0.026, 0.034, couleur=K['or_'], cotes=14))
    o.forme(Cy('jus', None, V(0, 0.07, 0), V(0, 0.0762, 0), 0.029, couleur=K['fraise'], cotes=14))
    return o


def corbeille():
    """La corbeille : des petits pains ronds et des fruits."""
    o, K = objet('corbeille', 'La corbeille de pains et de fruits', 256, lisse=True)
    o.forme(Cy('panier', None, V(0, 0, 0), V(0, 0.065, 0), 0.085, 0.12, paint=planche((1, 0, 0), 0.02), cotes=20))
    for k, y in enumerate((0.022, 0.044, 0.066)):
        o.forme(T(f'tresse{k}', None, V(0, y, 0), 0.093 + 0.0125 * k, 0.009, paint=planche((1, 0, 0), 0.02), maille=0.6))
    for k in range(5):
        a = k * 2 * math.pi / 5
        c = [('dore', 0.05), ('fraise', 0.038), ('dore', 0.05), ('or_', 0.036), ('vert', 0.036)][k]
        o.forme(E(f'chose{k}', None, V(0.066 * math.cos(a), 0.083, 0.066 * math.sin(a)), V(c[1], c[1] * 0.86, c[1]), couleur=K[c[0]], maille=0.5))
    o.forme(E('pain', None, V(0, 0.118, 0), V(0.056, 0.042, 0.05), couleur=K['dore'], maille=0.6))
    o.forme(E('fente', None, V(0, 0.151, 0), V(0.034, 0.01, 0.009), couleur=K['mie'], maille=0.4))
    return o


def bouquet():
    """Un pichet bleu et des fleurs des champs."""
    o, K = objet('bouquet', 'Le bouquet', 256, lisse=True)
    o.forme(Cy('bas', None, V(0, 0, 0), V(0, 0.07, 0), 0.036, 0.055, couleur=K['bleu'], cotes=16))
    o.forme(Cy('haut', None, V(0, 0.07, 0), V(0, 0.13, 0), 0.055, 0.036, couleur=K['bleu'], cotes=16))
    o.forme(T('col', None, V(0, 0.13, 0), 0.037, 0.007, couleur=K['creme'], maille=0.5))
    for k in range(9):
        a, r = k * 2.4, 0.03 + 0.085 * math.sqrt(k / 9)
        p = V(r * math.cos(a), 0.29 - 0.5 * r + 0.015 * (k % 2), r * math.sin(a))
        o.forme(C(f'tige{k}', None, V(0.25 * p[0], 0.12, 0.25 * p[2]), p, 0.004, couleur=K['feuille'], maille=0.35))
        c = ('rouge', 'or_', 'creme')[k % 3]
        for j in range(5):
            b = j * 2 * math.pi / 5 + k
            o.forme(E(f'petale{k}{j}', None, p + V(0.019 * math.cos(b), 0.002, 0.019 * math.sin(b)), V(0.015, 0.007, 0.012), R=Ry(-b), couleur=K[c], maille=0.17))
        o.forme(E(f'coeur{k}', None, p + V(0, 0.006, 0), V(0.01, 0.008, 0.01), couleur=K['dore' if c != 'or_' else 'rouge'], maille=0.2))
    for k in range(6):
        a = k * math.pi / 3 + 0.4
        o.forme(E(f'feuille{k}', None, V(0.06 * math.cos(a), 0.165, 0.06 * math.sin(a)), V(0.036, 0.008, 0.018), R=Ry(-a) @ Rz(0.5), couleur=K['feuille'], maille=0.35))
    return o


def gateau():
    """Le grand gâteau de Rosalie (sa recette, le lait de Gisèle) : trois étages, des coulées de crème, des fraises, et
    tout en haut une petite Lanterne en sucre. Origine sous le plat."""
    o, K = objet('gateau', 'Le grand gâteau de la fête', 512, lisse=True)
    o.forme(Cy('plat', None, V(0, 0, 0), V(0, 0.02, 0), 0.17, 0.225, couleur=K['creme'], cotes=28))
    o.forme(T('bord', None, V(0, 0.02, 0), 0.22, 0.007, couleur=K['bleu'], maille=0.9))
    y = 0.02
    for i, (r, h, n) in enumerate(((0.18, 0.12, 14), (0.128, 0.105, 10), (0.08, 0.09, 7))):
        def couches(P, y=y, h=h):
            u = (P[:, 1] - y) / h
            col = np.tile(K['mie'], (len(P), 1))
            col[np.abs(u - 0.42) < 0.09] = K['fraise']
            col[u > 0.72] = K['creme']
            return col
        o.forme(Cy(f'etage{i}', None, V(0, y, 0), V(0, y + h, 0), r, paint=couches, cotes=32))
        for k in range(n):
            a = 2 * math.pi * (k + 0.5 * i) / n
            c, s = math.cos(a), math.sin(a)
            l = 0.03 + 0.022 * ((k * 7 + i) % 3)
            o.forme(C(f'coulee{i}{k}', None, V(r * c, y + h - 0.012, r * s), V(r * c, y + h - 0.012 - l, r * s), 0.0145, 0.012, couleur=K['creme'], maille=0.35))
            # Une rosette, puis une fraise, tout autour du bord.
            q = V((r - 0.018) * c, y + h, (r - 0.018) * s)
            if k % 2:
                o.forme(E(f'rosette{i}{k}', None, q + V(0, 0.006, 0), V(0.019, 0.016, 0.019), couleur=K['rose2'], maille=0.35))
            else:
                o.forme(E(f'fraise{i}{k}', None, q + V(0, 0.014, 0), V(0.017, 0.022, 0.017), couleur=K['fraise'], maille=0.4))
                o.forme(E(f'queue{i}{k}', None, q + V(0, 0.034, 0), V(0.012, 0.004, 0.012), couleur=K['feuille'], maille=0.3))
        y += h
    # La Lanterne en sucre : un socle, quatre montants, un cristal jaune, un toit bleu.
    o.forme(Cy('sucre_socle', None, V(0, y, 0), V(0, y + 0.02, 0), 0.042, 0.036, couleur=K['creme'], cotes=12))
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        o.forme(Cy(f'sucre_montant{k}', None, V(0.03 * math.cos(a), y + 0.02, 0.03 * math.sin(a)), V(0.03 * math.cos(a), y + 0.092, 0.03 * math.sin(a)), 0.004, couleur=K['laiton2'], cotes=6))
    o.forme(E('sucre_cristal', None, V(0, y + 0.055, 0), V(0.02, 0.032, 0.02), couleur='#FFE27A', maille=0.4))
    o.forme(Cy('sucre_toit', None, V(0, y + 0.09, 0), V(0, y + 0.135, 0), 0.044, 0.004, couleur='#3E5B73', cotes=12))
    o.forme(E('sucre_boule', None, V(0, y + 0.138, 0), V(0.008, 0.008, 0.008), couleur=K['or_'], maille=0.3))
    for n, s in (('porter.L', 1), ('porter.R', -1)):
        o.prise(n, 'porter', centre=[s * 0.15, 0.0, 0.13], normale=[0, 1, 0])
    return o


# ─── Les lumières de la Lanterne ─────────────────────────────────────────────────────────────────────────────────
def lumiere(o, rayon, hauteur):
    """Ce que les lumières au choix ont en commun : les prises (portée devant soi à deux mains, ou les paumes sur les
    côtés) et la zone qu'on touche, de la même taille pour toutes."""
    for n, s in (('porter.L', 1), ('porter.R', -1)):
        o.prise(n, 'porter', centre=[s * 0.09, 0.0, 0.07], normale=[0, 1, 0])
    m = hauteur * 0.45
    o.prise('cotes', 'deux-mains', centre=[0, m, 0], ecart=2 * rayon, largeur=2 * rayon, hauteur=hauteur, profondeur=2 * rayon,
            mains=dict(L=dict(point=[rayon, m, 0], paume=[-1, 0, 0]), R=dict(point=[-rayon, m, 0], paume=[1, 0, 0])))
    o.zone('lumiere', [0, 0.25, 0], [0.2, 0.25, 0.2])
    o.info['luisant'] = 0.35
    return o


def lentille():
    """La lentille du vieux phare : exactement celle de la remise du port (port_lentille.py), avec de quoi la porter."""
    from objets.port_lentille import decrire
    o = decrire()
    o.id, o.nom = 'fete_lentille', 'La lentille du vieux phare, prête à porter'
    o.info.pop('decor', None)
    return lumiere(o, 0.16, 0.51)


def miroir_rose():
    """Le petit miroir rose d'Anatole : un disque de verre rose dans un cadre de bois comme ses grands miroirs, sur un
    pied de laiton. Il regarde +z."""
    o, K = objet('miroir', 'Le miroir rose d\'Anatole', 256)
    r, c = 0.175, V(0, 0.29, 0)
    o.forme(Cy('socle', None, V(0, 0, 0), V(0, 0.035, 0), 0.12, 0.1, couleur=K['laiton2'], cotes=16))
    o.forme(Cy('pied', None, V(0, 0.035, 0), V(0, 0.1, 0), 0.035, 0.022, couleur=K['laiton'], cotes=12))
    o.forme(Cy('dos', None, c - V(0, 0, 0.022), c + V(0, 0, 0.004), r + 0.012, paint=planche(), cotes=32))
    o.forme(T('cadre', None, c, r + 0.008, 0.021, R=Rx(math.pi / 2), paint=planche((1, 0, 0)), maille=0.9))

    def verre(P):
        x, y = P[:, 0] - c[0], P[:, 1] - c[1]
        col = np.tile(K['rose'], (len(P), 1))
        d = x + 0.7 * y
        col[(d > 0.03) & (d < 0.085)] = K['rose2']
        col[(d > 0.105) & (d < 0.12)] = K['rose2']
        return col
    o.forme(Cy('verre', None, c, c + V(0, 0, 0.012), r, paint=verre, cotes=32))
    for i, s in enumerate((-1, 1)):
        o.forme(E(f'vis{i}', None, c + V(s * (r + 0.022), 0, 0.012), V(0.014, 0.014, 0.014), couleur=K['laiton'], maille=0.4))
    o.forme(E('etoile', None, c + V(0, r + 0.03, 0), V(0.022, 0.022, 0.016), couleur=K['laiton'], maille=0.4))
    return lumiere(o, 0.19, 0.5)


BOCAL_R, BOCAL_B, BOCAL_H = 0.13, 0.03, 0.4       # le verre du bocal : rayon, bas, haut (src/fete-objets.ts le pose)


def lucioles():
    """Le bocal de lucioles de Pépin : un fond de mousse, deux brins et un champignon, un couvercle de tissu noué. Le
    verre (transparent) et les lucioles sont posés par la page (src/fete-objets.ts), d'après l'accroche « bocal »."""
    o, K = objet('lucioles', 'Le bocal de lucioles', 256)
    r = BOCAL_R
    o.forme(Cy('fond', None, V(0, 0, 0), V(0, BOCAL_B, 0), r * 0.94, r + 0.004, couleur='#BFD8D2', cotes=24))
    o.forme(E('mousse', None, V(0, BOCAL_B, 0), V(r * 0.93, 0.04, r * 0.93), couleur='#5C864C', maille=0.6))
    for k, (x, z, h, p) in enumerate(((-0.05, 0.0, 0.26, -0.03), (0.04, -0.03, 0.3, 0.03), (0.0, 0.05, 0.19, 0.045))):
        o.forme(C(f'brin{k}', None, V(x, 0.05, z), V(x + p, h, z), 0.006, 0.004, couleur='#7A5230', maille=0.4))
        for j in range(3):
            y = 0.12 + j * 0.055
            if y < h - 0.02:
                o.forme(E(f'feuille{k}{j}', None, V(x + p * (y - 0.05) / (h - 0.05) + 0.018 * (-1) ** j, y, z), V(0.022, 0.006, 0.012), R=Rz(0.5 * (-1) ** j), couleur=K['feuille'], maille=0.35))
    o.forme(C('champignon_pied', None, V(0.05, 0.06, 0.05), V(0.05, 0.09, 0.05), 0.01, couleur=K['creme'], maille=0.4))
    o.forme(E('champignon', None, V(0.05, 0.098, 0.05), V(0.028, 0.018, 0.028), couleur=K['rouge'], maille=0.45))
    # Le col, le tissu à carreaux noué d'une ficelle.
    o.forme(T('col', None, V(0, BOCAL_H, 0), r - 0.006, 0.01, couleur='#BFD8D2', maille=0.7))

    def carreaux(P):
        a, q = np.arctan2(P[:, 2], P[:, 0]), np.hypot(P[:, 0], P[:, 2])
        col = np.tile(K['creme'], (len(P), 1))
        col[(np.floor(a / (math.pi / 8)) % 2 == 0) ^ (np.floor(q / 0.045) % 2 == 0)] = K['vert']
        return col
    o.forme(Cy('jupe', None, V(0, BOCAL_H - 0.045, 0), V(0, BOCAL_H + 0.01, 0), r + 0.028, r + 0.006, paint=carreaux, cotes=24))
    o.forme(E('dessus', None, V(0, BOCAL_H + 0.008, 0), V(r + 0.006, 0.03, r + 0.006), paint=carreaux, maille=0.8))
    o.forme(T('ficelle', None, V(0, BOCAL_H + 0.002, 0), r + 0.012, 0.007, couleur=K['corde'], maille=0.7))
    for i, s in enumerate((-1, 1)):
        o.forme(T(f'boucle{i}', None, V(s * 0.024, BOCAL_H + 0.002, r + 0.024), 0.02, 0.005, R=Rx(math.pi / 2), couleur=K['corde'], maille=0.5))
    o.accroche('bocal', [0, BOCAL_B, 0], normale=(0, 1, 0), haut=(0, 0, -1))
    return lumiere(o, r, BOCAL_H + 0.05)


def lampe():
    """La coupelle de laiton où brûle la flamme des gardiens (fete_flamme, accroche « flamme »)."""
    o, K = objet('lampe', 'La coupelle des gardiens', 256, lisse=True)
    o.forme(Cy('socle', None, V(0, 0, 0), V(0, 0.02, 0), 0.085, 0.07, couleur=K['laiton2'], cotes=20))
    o.forme(Cy('pied', None, V(0, 0.02, 0), V(0, 0.075, 0), 0.03, 0.024, couleur=K['laiton'], cotes=14))
    o.forme(T('bague', None, V(0, 0.05, 0), 0.03, 0.009, couleur=K['laiton2'], maille=0.5))
    o.forme(Cy('coupe', None, V(0, 0.075, 0), V(0, 0.125, 0), 0.04, 0.115, couleur=K['laiton'], cotes=24))
    o.forme(T('levre', None, V(0, 0.125, 0), 0.113, 0.008, couleur=K['laiton2'], maille=0.8))
    o.forme(Cy('huile', None, V(0, 0.12, 0), V(0, 0.1262, 0), 0.105, couleur='#5E4430', cotes=24))
    # Trois étoiles en relief autour de la coupe : une par gardien.
    for k in range(3):
        a = k * 2 * math.pi / 3 + math.pi / 2
        o.forme(E(f'etoile{k}', None, V(0.088 * math.cos(a), 0.102, 0.088 * math.sin(a)), V(0.013, 0.013, 0.013), couleur='#F1D58A', maille=0.4))
    o.accroche('flamme', [0, 0.122, 0], normale=(0, 1, 0), haut=(0, 0, -1))
    for n, s in (('porter.L', 1), ('porter.R', -1)):
        o.prise(n, 'porter', centre=[s * 0.05, 0.0, 0.05], normale=[0, 1, 0])
    o.info['luisant'] = 0.45
    return o


def flamme():
    """La flamme des gardiens : une grande goutte orangée, un cœur jaune, deux langues plus petites. La page l'allume et la
    fait vaciller autour de son pied (src/fete-objets.ts). Origine au pied."""
    o, K = objet('flamme', 'La flamme des gardiens', 128, lisse=True)

    def feu(P):
        u = np.clip(P[:, 1] / 0.2, 0, 1)[:, None]
        return np.array([1.0, 0.86, 0.42]) * (1 - u) + np.array([0.98, 0.5, 0.18]) * u
    for nom, x, z, r, h in (('grande', 0, 0, 0.05, 0.21), ('gauche', -0.045, 0.008, 0.028, 0.11), ('droite', 0.045, -0.006, 0.03, 0.135)):
        o.forme(E(nom, None, V(x, r * 0.95, z), V(r, r * 1.05, r), paint=feu, maille=0.6))
        o.forme(C(nom + '_pointe', None, V(x, r * 1.1, z), V(x * 0.7, h, z), r * 0.9, 0.004, paint=feu, maille=0.6))
    return o


# ─── Décorer : guirlandes et banderole ───────────────────────────────────────────────────────────────────────────
def corde_pendue(o, K, demi, creux, n):
    """La corde d'une guirlande, de (-demi, 0) à (demi, 0) ; rend ses points. On met les guirlandes bout à bout."""
    pts = [V(-demi + 2 * demi * k / n, -creux * (1 - (2 * k / n - 1) ** 2), 0) for k in range(n + 1)]
    for k in range(n):
        o.forme(C(f'corde{k}', None, pts[k], pts[k + 1], 0.0045, couleur=K['corde'], maille=0.4))
    for nom, x in (('debut', -demi), ('fin', demi)):
        o.accroche(nom, [x, 0, 0])
    return pts


def guirlande_eclats():
    """Un mètre de guirlande faite des éclats des miroirs d'Anatole : des morceaux de verre au bout d'un fil. La page les
    fait scintiller (src/fete-objets.ts, d'après les accroches « eclat.* »). Origine au milieu des deux attaches."""
    o, K = objet('guirlande_eclats', 'La guirlande d\'éclats', 256)
    pts = corde_pendue(o, K, 0.5, 0.09, 10)
    g = np.random.default_rng(5)
    for k in range(1, 10):
        l, s = 0.045 + 0.05 * (k % 3) / 2, g.uniform(0.026, 0.038)
        c = pts[k] - V(0, l + s, 0)
        o.forme(C(f'fil{k}', None, pts[k], c + V(0, s * 0.8, 0), 0.0022, couleur=K['laiton2'], maille=0.3))
        profil = [(s * 0.1, s), (s * g.uniform(0.6, 0.9), s * g.uniform(-0.1, 0.4)), (s * g.uniform(-0.1, 0.4), -s * g.uniform(1.0, 1.4)), (-s * g.uniform(0.6, 0.9), -s * g.uniform(0.0, 0.4))]
        o.forme(Prisme(f'eclat{k}', None, c, profil, 0.004, R=Ry(math.pi / 2 + g.uniform(-0.5, 0.5)), couleur=('#DCE7EC', '#F4F8FA', '#F6C3D2')[k % 3]))
        o.accroche(f'eclat.{k}', c)
    o.info['luisant'] = 0.2
    return o


def guirlande_fanions():
    """Un mètre et demi de fanions de toutes les couleurs. Origine au milieu des deux attaches."""
    o, K = objet('guirlande_fanions', 'La guirlande de fanions', 256)
    fanions(o, K, 'fanion', V(-0.75, 0, 0), V(0.75, 0, 0), 9, creux=0.14, taille=0.12)
    for nom, x in (('debut', -0.75), ('fin', 0.75)):
        o.accroche(nom, [x, 0, 0])
    return o


def banderole():
    """La banderole de la fête, tendue entre deux mâts : le jeu y écrit (étiquette « texte »). Tout le monde passe dessous."""
    o, K = objet('banderole', 'La banderole de la fête', 512)
    X, H, l, h = 1.3, 2.05, 1.06, 0.19
    for i, s in enumerate((-1, 1)):
        o.forme(Cy(f'mat{i}', None, V(s * X, 0, 0), V(s * X, H + 0.12, 0), 0.034, 0.028, couleur=K['bleu'], cotes=10))
        for k in range(4):
            o.forme(Cy(f'bague{i}{k}', None, V(s * X, 0.4 + 0.42 * k, 0), V(s * X, 0.5 + 0.42 * k, 0), 0.0365, couleur=K['creme'], cotes=10))
        o.forme(E(f'boule{i}', None, V(s * X, H + 0.16, 0), V(0.06, 0.06, 0.06), couleur=K['or_'], maille=0.5, doux=True))
        o.forme(E(f'pied{i}', None, V(s * X, 0.02, 0), V(0.14, 0.07, 0.14), couleur=ton('pierre', 1.6), maille=0.4))
        for j, y in enumerate((H + 0.02, H - 2 * h + 0.02)):
            o.forme(C(f'lien{i}{j}', None, V(s * l, H - 0.02 - j * (2 * h - 0.04), 0), V(s * X, y, 0), 0.007, couleur=K['corde'], maille=0.4))

    def toile(P):
        col = np.tile(K['creme'], (len(P), 1))
        y = np.abs(P[:, 1] - (H - h))
        col[(y > h - 0.045) & (y < h - 0.02)] = K['rouge']
        return col
    o.forme(Bo('toile', None, V(0, H - h, 0), V(l, h, 0.006), paint=toile))
    n = 12
    for k in range(n):
        x = -l + (k + 0.5) * 2 * l / n
        o.forme(Prisme(f'pointe{k}', None, V(x, H - 2 * h, 0), [(-l / n, 0), (l / n, 0), (0, -0.085)], 0.0055, R=Ry(math.pi / 2), couleur=K[('rouge', 'or_', 'vert', 'bleu')[k % 4]]))
    o.etiquette('texte', [0, H - h, 0.0075], 1.9, 0.27)
    for nom, x in (('gauche', -X), ('droite', X)):
        o.accroche(nom, [x, H - 0.1, 0])
    return o


# ─── Les invitations et la carte postale ─────────────────────────────────────────────────────────────────────────
def carton():
    """Un carton d'invitation : une grande place vierge (« texte »), un liseré rouge, une petite Lanterne dessinée en haut.
    Couché, comme toutes les lettres ; pris en pince par le bord ou par les côtés."""
    larg, haut = 0.21, 0.15
    K = dict(papier='#FFFAEC', dos='#EAD9B4', bord=OR, rouge=ROUGE, bleu='#3E5B73', jaune='#FFD970', trait='#9C7A32')

    def dessin(P, col, dessus):
        x, z = P[:, 0], P[:, 2]
        d = np.maximum(np.abs(x) - (larg / 2 - 0.012), np.abs(z) - (haut / 2 - 0.012))
        col[dessus & (np.abs(d) < 0.0016)] = K['rouge']
        # La Lanterne : un toit, un cristal, un socle.
        v = z + haut / 2 - 0.031
        blanc = dessus & (np.abs(x) < 0.022) & (np.abs(z + haut / 2 - 0.012) < 0.004)
        col[blanc] = K['papier']
        col[dessus & (v > -0.024) & (v < -0.012) & (np.abs(x) < (v + 0.024) * 1.1 + 0.001)] = K['bleu']
        col[dessus & (np.abs(x) / 0.0075 + np.abs(v) / 0.011 < 1)] = K['jaune']
        col[dessus & (np.abs(np.abs(x) - 0.0105) < 0.0013) & (np.abs(v) < 0.012)] = K['trait']
        col[dessus & (v > 0.011) & (v < 0.0155) & (np.abs(x) < 0.014)] = K['trait']
    o = papier('fete_carton', 'Un carton d\'invitation', larg, haut, K, dessin, marge=0.018)
    o.image = 512
    e = o.info['etiquettes'][0]
    e['centre'], e['hauteur'], e['largeur'] = [0, e['centre'][1], 0.018], 0.082, 0.176
    o.prise('bord', 'pince', centre=[0, 0.0006, haut / 2 - 0.012], axe=[0, 1, 0], epaisseur=0.0012, profondeur=0.012, approche=[0, 0, 1], largeur=larg, hauteur=haut)
    prises_cotes(o, larg, haut, 0.0012)
    return o


CARTE_L, CARTE_H = 0.25, 0.175                    # la carte postale du jeu annexe 18 (src/cartes-murales.ts)


def _cadre(nom, titre):
    """Un cadre de la carte postale de la fête : l'image se pose sur l'étiquette « image » (src/fete-objets.ts,
    `encadrer`). Même ouverture et même épaisseur pour les trois. Il regarde +z ; origine au milieu du dos."""
    o, K = objet(f'cadre_{nom}', titre, 256, lisse=False)
    o.forme(Bo('dos', None, V(0, 0, 0.006), V(CARTE_L / 2 + 0.012, CARTE_H / 2 + 0.012, 0.006), couleur=K['creme']))
    o.etiquette('image', [0, 0, 0.0126], CARTE_L, CARTE_H)
    x, y, e = CARTE_L / 2 + 0.014, CARTE_H / 2 + 0.014, 0.016
    return o, K, [('haut', V(0, y, 0.014), V(x + e, e, 0.013), (1, 0, 0)), ('bas', V(0, -y, 0.014), V(x + e, e, 0.013), (1, 0, 0)),
                  ('gauche', V(-x, 0, 0.014), V(e, y - e, 0.013), (0, 1, 0)), ('droite', V(x, 0, 0.014), V(e, y - e, 0.013), (0, 1, 0))]


def _coins():
    x, y = CARTE_L / 2 + 0.014, CARTE_H / 2 + 0.014
    return [V(sx * x, sy * y, 0.03) for sx in (-1, 1) for sy in (-1, 1)]


def cadre_bois():
    o, K, cotes = _cadre('bois', 'Le cadre de bois')
    for nom, c, r, axe in cotes:
        o.forme(Bo(nom, None, c, r, paint=planche(axe, 0.02)))
    # Aux coins, un petit sapin de la montagne.
    for k, c in enumerate(_coins()):
        o.forme(Cy(f'tronc{k}', None, c + V(0, -0.026, 0), c + V(0, -0.012, 0), 0.005, couleur=ton('bois', 1), cotes=6))
        for j, (yy, r) in enumerate(((-0.014, 0.022), (0.002, 0.017), (0.016, 0.012))):
            o.forme(Cy(f'sapin{k}{j}', None, c + V(0, yy, 0), c + V(0, yy + 0.02, 0), r, 0.001, couleur=ton('sapin', 1 + 0.6 * j), cotes=9))
    return o


def cadre_fleurs():
    o, K, cotes = _cadre('fleurs', 'Le cadre de fleurs')
    for nom, c, r, _ in cotes:
        o.forme(Bo(nom, None, c, V(r[0], r[1], 0.009), couleur=K['feuille']))
    x, y, k = CARTE_L / 2 + 0.014, CARTE_H / 2 + 0.014, 0
    tour = [V(-x + 2 * x * i / 5, s * y, 0.026) for s in (-1, 1) for i in range(6)] + [V(s * x, -y + 2 * y * i / 4, 0.026) for s in (-1, 1) for i in (1, 2, 3)]
    for k, p in enumerate(tour):
        c = ('rouge', 'or_', 'creme')[k % 3]
        for j in range(5):
            b = j * 2 * math.pi / 5 + 0.3 * k
            o.forme(E(f'petale{k}{j}', None, p + V(0.011 * math.cos(b), 0.011 * math.sin(b), 0), V(0.0095, 0.0075, 0.005), R=Rz(b), couleur=K[c], maille=0.17))
        o.forme(E(f'coeur{k}', None, p + V(0, 0, 0.004), V(0.006, 0.006, 0.005), couleur=K['dore' if c != 'or_' else 'rouge'], maille=0.2))
    return o


def cadre_etoiles():
    o, K, cotes = _cadre('etoiles', 'Le cadre d\'étoiles')
    for nom, c, r, _ in cotes:
        o.forme(Bo(nom, None, c, r, couleur='#2F4A6B'))

    def etoile(nom, c, r):
        for j in range(5):
            a = math.pi / 2 + j * 2 * math.pi / 5
            o.forme(C(f'{nom}{j}', None, c, c + r * V(math.cos(a), math.sin(a), 0), r * 0.42, r * 0.1, plat=0.5, face=Zf, couleur=K['or_'], maille=0.35))
    for k, c in enumerate(_coins()):
        etoile(f'coin{k}', c, 0.024)
    x, y = CARTE_L / 2 + 0.014, CARTE_H / 2 + 0.014
    for k, p in enumerate([V(-0.07, y, 0.028), V(0.0, y, 0.028), V(0.07, y, 0.028), V(-0.07, -y, 0.028), V(0.0, -y, 0.028), V(0.07, -y, 0.028), V(-x, 0, 0.028), V(x, 0, 0.028)]):
        etoile(f'petite{k}', p, 0.012 if k % 3 != 1 else 0.017)
    return o


def carnet():
    """Le carnet de la fête de Barnabé, ouvert : quatre cases dessinées (une lumière, un gâteau, de la musique, des
    invités), jamais un mot (la page montre les vraies cases en grand). Couché : la face regarde +y, le haut vers -z."""
    o, K = objet('carnet', 'Le carnet de la fête', 512)
    lx, lz = 0.16, 0.125
    cx, cz, rx, rz = 0.082, (-0.058, 0.056), 0.056, 0.042           # une page : son milieu, deux cases l'une sous l'autre
    for s in (-1, 1):
        def page(P, s=s):
            col = np.tile(K['creme'], (len(P), 1))
            x, z = P[:, 0], P[:, 2]
            for i, c in enumerate(cz):
                u, v = x - s * cx, z - c
                dans = (np.abs(u) < rx) & (np.abs(v) < rz)
                col[dans] = K['mie'] * 0.35 + K['creme'] * 0.65
                col[(np.abs(u) < rx + 0.004) & (np.abs(v) < rz + 0.004) & ~dans] = K['or_']
                q = (0 if s < 0 else 1) + 2 * i
                if q == 0:                                      # une lumière : un rond et ses rayons
                    d, a = np.hypot(u, v), np.arctan2(v, u)
                    col[(d < 0.015) | ((d > 0.02) & (d < 0.032) & (np.abs(np.sin(4 * a)) < 0.35))] = K['or_']
                elif q == 1:                                    # un gâteau : deux étages, une cerise
                    col[(np.abs(u) < 0.032) & (v > 0.006) & (v < 0.028)] = K['dore']
                    col[(np.abs(u) < 0.022) & (v > -0.014) & (v <= 0.006)] = K['rose']
                    col[np.hypot(u, v + 0.021) < 0.008] = K['fraise']
                elif q == 2:                                    # de la musique : deux notes liées
                    for t in (-1, 1):
                        col[np.hypot((u - t * 0.017 + 0.006) * 0.8, v - 0.018) < 0.0085] = K['bleu']
                        col[(np.abs(u - t * 0.017) < 0.0028) & (v > -0.024) & (v < 0.018)] = K['bleu']
                    col[(np.abs(u) < 0.0195) & (v > -0.026) & (v < -0.017)] = K['bleu']
                else:                                           # des invités : trois têtes
                    for t, k in ((-0.027, 'vert'), (0.0, 'rouge'), (0.027, 'bleu')):
                        col[np.hypot(u - t, v + 0.008) < 0.011] = K[k]
                        col[(np.hypot(u - t, v - 0.024) < 0.016) & (v < 0.024)] = K[k]
            return col
        o.forme(Bo(f'couverture{s}', None, V(s * (lx / 2 + 0.003), 0.003, 0), V(lx / 2 + 0.005, 0.003, lz + 0.007), couleur=K['rouge']))
        o.forme(Bo(f'page{s}', None, V(s * (lx / 2 + 0.003), 0.011, 0), V(lx / 2, 0.005, lz), paint=page, proxy='objet', partie='objet'))
    o.forme(Bo('signet', None, V(0.0, 0.0165, 0.02), V(0.006, 0.0008, lz + 0.02), couleur=K['bleu']))
    o.zone('carnet', (0, 0.03, 0), (lx + 0.02, 0.05, lz + 0.03))
    return o

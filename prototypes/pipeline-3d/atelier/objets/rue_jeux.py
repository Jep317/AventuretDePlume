# Décor de la rue de Mirabou : l'aire de jeux des enfants du village, dans le creux entre les maisons
# d'Hector et de Milo (le tilleul y fait de l'ombre, dans le coin du fond). Objets rue_jeux_* : la
# balançoire (portique + siège accroché, que la page balance), le toboggan, le bac à sable, la clôture
# basse à portillon ouvert, le muret du fond. Tout à la taille des petits habitants (porte = 1,35).
import numpy as np

from fabrique.base import Bo, C, Cy, E, Rx, Rz, V
from fabrique.ouvrage import Objet

ROUGE, JAUNE, BLEU, VERT, BOIS = '#D9534A', '#F2C14E', '#4A86C5', '#5E9E4A', '#B5824E'
PH, PL = 1.15, 0.55          # portique : hauteur de la poutre, demi-largeur


def balancoire():
    o = Objet('rue_jeux_balancoire', 'Balançoire', image=128, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(bois=BOIS, rouge=ROUGE, fer='#3D4148')
    for s in (-1, 1):
        for d in (-1, 1):
            o.forme(C(f'pied{s}{d}', None, V(s * (PL + 0.05), 0, d * 0.32), V(s * PL, PH, 0), 0.035, couleur=K['bois']))
    o.forme(C('poutre', None, V(-PL - 0.08, PH, 0), V(PL + 0.08, PH, 0), 0.045, couleur=K['rouge']))
    o.accroche('siege', [0, PH - 0.03, 0], normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('balancoire', [0, 0.6, 0], [0.6, 0.62, 0.38])
    return o


def siege():
    o = Objet('rue_jeux_siege', 'Siège de la balançoire', image=64, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(corde='#D8C9A8', siege=JAUNE)
    for s in (-1, 1):
        o.forme(C(f'corde{s}', None, V(s * 0.17, 0, 0), V(s * 0.17, -0.82, 0), 0.008, couleur=K['corde']))
    o.forme(Bo('siege', None, V(0, -0.84, 0), V(0.2, 0.018, 0.08), couleur=K['siege']))
    return o


def toboggan():
    o = Objet('rue_jeux_toboggan', 'Toboggan', image=128, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(bleu=BLEU, rouge=ROUGE, jaune=JAUNE, fer='#9AA3AD')
    H = 0.85
    # L'échelle (derrière, -x) et la plateforme, puis la glissière jaune vers +x.
    for s in (-1, 1):
        o.forme(C(f'montant{s}', None, V(-0.45, 0, s * 0.16), V(-0.32, H + 0.3, s * 0.16), 0.022, couleur=K['bleu']))
        o.forme(C(f'poteau{s}', None, V(0.0, 0, s * 0.16), V(0.0, H + 0.3, s * 0.16), 0.022, couleur=K['bleu']))
    for k in range(1, 6):
        y = k * H / 6
        o.forme(C(f'barreau{k}', None, V(-0.45 + 0.13 * y / H, y, -0.16), V(-0.45 + 0.13 * y / H, y, 0.16), 0.012, couleur=K['fer']))
    o.forme(Bo('plateforme', None, V(-0.16, H, 0), V(0.2, 0.025, 0.19), couleur=K['rouge']))
    o.forme(Bo('toit', None, V(-0.16, H + 0.32, 0), V(0.24, 0.03, 0.22), couleur=K['rouge']))
    a = np.arctan2(H - 0.1, 1.15)
    R = Rz(-a)
    mil = V(0.04 + 0.575, (H + 0.1) / 2 + 0.02, 0)
    o.forme(Bo('glissiere', None, mil, V(0.62, 0.015, 0.14), R=R, couleur=K['jaune']))
    for s in (-1, 1):
        o.forme(Bo(f'rebord{s}', None, mil + V(0, 0.04, s * 0.14), V(0.62, 0.045, 0.012), R=R, couleur=K['jaune']))
    o.forme(Bo('sortie', None, V(1.17, 0.05, 0), V(0.12, 0.012, 0.14), couleur=K['jaune']))
    # Là-haut, sur la plateforme, l'ourson en peluche qui attend de glisser (la page le fait descendre).
    o.accroche('haut', [-0.12, H + 0.025, 0], normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('toboggan', [0.35, 0.55, 0], [0.9, 0.62, 0.25])
    return o


def sable():
    o = Objet('rue_jeux_sable', 'Bac à sable', image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(bois=BOIS, sable='#E8D49A', sable2='#D9C07F', seau=ROUGE, pelle=BLEU, pate=JAUNE)

    def grains(P):
        col = np.tile(K['sable'], (len(P), 1))
        col[(np.sin(P[:, 0] * 41) * np.sin(P[:, 2] * 37)) > 0.6] = K['sable2']
        return col
    L = 0.45
    o.forme(Bo('sable', None, V(0, 0.06, 0), V(L, 0.04, L), paint=grains))
    for i, (x, z, lx, lz) in enumerate(((0, L, L + 0.05, 0.05), (0, -L, L + 0.05, 0.05), (L, 0, 0.05, L), (-L, 0, 0.05, L))):
        o.forme(Bo(f'bord{i}', None, V(x, 0.07, z), V(lx, 0.07, lz), couleur=K['bois']))
    # Un seau, une pelle et un pâté de sable (moulé au seau).
    o.accroche('seau', [0.18, 0.1, 0.12], normale=(0, 1, 0), haut=(0, 0, -1))
    o.forme(C('pelle_manche', None, V(-0.25, 0.12, 0.2), V(-0.05, 0.2, 0.05), 0.01, couleur=K['pelle']))
    o.forme(Bo('pelle', None, V(-0.28, 0.11, 0.23), V(0.05, 0.008, 0.04), R=Rx(0.2), couleur=K['pelle']))
    o.forme(Cy('pate', None, V(-0.12, 0.1, -0.18), V(-0.12, 0.18, -0.18), 0.075, 0.055, couleur=K['sable2'], cotes=12))
    o.forme(E('balle', None, V(0.25, 0.15, -0.22), V(0.05, 0.05, 0.05), couleur=K['pate'], maille=0.4))
    o.zone('sable', [0, 0.1, 0], [0.5, 0.15, 0.5])
    return o


def cloture(nom, long_, couleurs=(ROUGE, JAUNE, BLEU, VERT)):
    """Une clôture basse de piquets peints (alternés), le long de x, de 0 à `long_`."""
    o = Objet(nom, 'Clôture de l\'aire de jeux', image=64, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(bois=BOIS, **{f'c{i}': c for i, c in enumerate(couleurs)})
    n = int(long_ / 0.13)
    for k in range(n + 1):
        x = k * long_ / n
        o.forme(Bo(f'piquet{k}', None, V(x, 0.24, 0), V(0.035, 0.24, 0.014), couleur=K[f'c{k % len(couleurs)}']))
        o.forme(Bo(f'pointe{k}', None, V(x, 0.49, 0), V(0.025, 0.025, 0.013), R=Rz(np.pi / 4), couleur=K[f'c{k % len(couleurs)}']))
    for y in (0.12, 0.36):
        o.forme(Bo(f'lisse{y}', None, V(long_ / 2, y, -0.02), V(long_ / 2 + 0.03, 0.025, 0.01), couleur=K['bois']))
    return o


def muret():
    """Le mur du fond de l'aire de jeux : pierre et lierre, assez haut pour fermer, assez bas pour voir la maison derrière."""
    o = Objet('rue_jeux_muret', 'Muret du fond', image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(pierre='#B5AC9C', pierre2='#A49A88', joint='#8F887B', lierre='#4F8A3C', lierre2='#6AA64A', chaperon='#9E9A92')
    L, H = 2.05, 0.85

    def pierres(P):
        x, y = P[:, 0], P[:, 1]
        rang = np.floor(y / 0.14)
        u = x / 0.24 + (rang % 2) * 0.5
        col = np.where(((np.floor(u) + rang) % 3 == 0)[:, None], K['pierre2'], K['pierre'])
        col[((y / 0.14) % 1 < 0.1) | (u % 1 < 0.05)] = K['joint']
        # du lierre qui retombe par plaques
        lierre = (np.sin(x * 2.3 + 1) * 0.25 + 0.55 < y / H) & (np.sin(x * 9) * np.sin(y * 11) > -0.3)
        col[lierre] = np.where((np.sin(x * 31) * np.sin(y * 29) > 0)[lierre][:, None], K['lierre'], K['lierre2'])
        return col
    o.forme(Bo('mur', None, V(0, H / 2, -0.09), V(L, H / 2, 0.09), paint=pierres))
    o.forme(Bo('chaperon', None, V(0, H + 0.03, -0.09), V(L + 0.03, 0.03, 0.12), couleur=K['chaperon']))
    return o


def seau():
    """Le seau du bac à sable, à part : touché, il saute, fait la culbute et retombe."""
    o = Objet('rue_jeux_seau', 'Seau', image=64, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(seau=ROUGE, anse='#3D4148')
    o.forme(Cy('seau', None, V(0, 0, 0), V(0, 0.13, 0), 0.06, 0.078, couleur=K['seau'], cotes=12))
    o.forme(C('anse', None, V(-0.07, 0.12, 0), V(0.07, 0.12, 0), 0.006, couleur=K['anse']))
    return o


def ballon():
    """Un ballon à quartiers de couleur, posé dans l'aire de jeux : touché, il rebondit."""
    o = Objet('rue_jeux_ballon', 'Ballon', image=128, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(a=ROUGE, b='#FBF6EC', c=BLEU)

    def quartiers(P):
        a = np.floor((np.arctan2(P[:, 2], P[:, 0]) + np.pi) / (np.pi / 3)).astype(int) % 3
        return np.array([K['a'], K['b'], K['c']])[a]
    o.forme(E('ballon', None, V(0, 0.11, 0), V(0.11, 0.11, 0.11), paint=quartiers))
    o.zone('ballon', [0, 0.11, 0], [0.16, 0.16, 0.16])
    return o


def ourson():
    """L'ourson en peluche du toboggan (assis, regarde +x, vers la glissière)."""
    o = Objet('rue_jeux_ourson', 'Ourson en peluche', image=64, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(poil='#B07A48', clair='#E2C29A', noir='#2B1E16', noeud=ROUGE)
    o.forme(E('corps', None, V(0, 0.09, 0), V(0.07, 0.09, 0.075), couleur=K['poil'], maille=0.4))
    o.forme(E('ventre', None, V(0.04, 0.08, 0), V(0.04, 0.06, 0.05), couleur=K['clair'], maille=0.4))
    o.forme(E('tete', None, V(0.01, 0.22, 0), V(0.065, 0.06, 0.065), couleur=K['poil'], maille=0.4))
    o.forme(E('museau', None, V(0.065, 0.21, 0), V(0.025, 0.02, 0.025), couleur=K['clair'], maille=0.3))
    o.forme(E('truffe', None, V(0.088, 0.218, 0), V(0.01, 0.008, 0.01), couleur=K['noir'], maille=0.3))
    for s in (-1, 1):
        o.forme(E(f'oreille{s}', None, V(0.0, 0.275, s * 0.05), V(0.022, 0.022, 0.014), couleur=K['poil'], maille=0.3))
        o.forme(E(f'oeil{s}', None, V(0.058, 0.235, s * 0.022), V(0.008, 0.009, 0.008), couleur=K['noir'], maille=0.3))
        o.forme(E(f'patte{s}', None, V(0.07, 0.03, s * 0.045), V(0.05, 0.028, 0.03), couleur=K['poil'], maille=0.3))
        o.forme(E(f'bras{s}', None, V(0.03, 0.12, s * 0.075), V(0.025, 0.05, 0.022), couleur=K['poil'], maille=0.3))
    o.forme(E('noeud', None, V(0.05, 0.165, 0), V(0.015, 0.018, 0.04), couleur=K['noeud'], maille=0.3))
    return o


def escargot():
    """Un escargot qui se promène sur le muret ; touché, il rentre dans sa coquille (la page le fait)."""
    o = Objet('rue_jeux_escargot', 'Escargot', image=64, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(corps='#C9B48A', coquille='#D9874A', spirale='#8C4A2A', noir='#2B1E16')

    def spirale(P):
        a = np.arctan2(P[:, 1] - 0.06, P[:, 0])
        r = np.hypot(P[:, 1] - 0.06, P[:, 0])
        col = np.tile(K['coquille'], (len(P), 1))
        col[np.abs(((r / 0.012 - a / (2 * np.pi)) % 1) - 0.5) < 0.12] = K['spirale']
        return col
    o.forme(E('pied', None, V(0.01, 0.012, 0), V(0.075, 0.014, 0.02), couleur=K['corps'], maille=0.4))
    o.forme(E('tete', None, V(0.07, 0.03, 0), V(0.02, 0.022, 0.017), couleur=K['corps'], maille=0.3))
    for s in (-1, 1):
        o.forme(C(f'corne{s}', None, V(0.075, 0.045, s * 0.006), V(0.09, 0.075, s * 0.014), 0.003, couleur=K['corps']))
        o.forme(E(f'oeil{s}', None, V(0.09, 0.077, s * 0.014), V(0.005, 0.005, 0.005), couleur=K['noir'], maille=0.3))
    o.forme(E('coquille', None, V(-0.005, 0.06, 0), V(0.045, 0.045, 0.026), paint=spirale, maille=0.4))
    o.zone('escargot', [0, 0.05, 0], [0.12, 0.08, 0.08])
    return o

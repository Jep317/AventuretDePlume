# Les objets des farces au toucher du port et de la poste (lot F1 du chantier des farces, 22/12 ; demande de
# Jérémie : « dans tous les tableaux rajouter des éléments optionnels cliquables d'animation marrante »). Chacun
# est AJOUTÉ au décor de son lieu (scene/<lieu>.decor.json), aucun objet existant n'est déplacé ; la farce se
# déclare dans le même fichier (« farces », src/farces.ts). Petits, un peu plus gros que nature pour qu'un doigt
# d'enfant les trouve. Le préfixe « _ » : ce n'est pas un objet, `fabriquer.py tout` le saute.
import math

import numpy as np

from fabrique.base import Bo, C, Cy, E, T, V, Rx, Ry, Rz, hexa
from fabrique.ouvrage import Objet
from objets._petites_betes import doux, fond, meler, net, oeil, pattes_coccinelle, tache, tete_coccinelle


def _bas(o, maille=0.35):
    """Des formes rondes de petite taille : peu de triangles (la page en a beaucoup)."""
    for p in o.parts():
        if p.k != 'b':
            p.maille = maille


# ─── La poste ──────────────────────────────────────────────────────────────────────────────────────────────────
def coucou():
    """L'horloge à coucou, accrochée au mur du fond : un petit chalet de bois, son cadran, deux pommes de pin
    au bout de leurs chaînes, un balancier. La petite porte sous le toit cache l'oiseau (accroche « oiseau »).
    Origine contre le mur, au milieu du bas du chalet ; elle regarde +z."""
    o = Objet('poste_coucou', 'Horloge à coucou', image=256, mode='assemble', lisse=False)
    K = o.couleurs(bois='#8A5A34', fonce='#5E3A20', toit='#6E4426', cadran='#FBF3DE', chiffre='#3B2A1E', porte='#2A1A10',
                   pomme='#7A4A22', chaine='#C9A040', feuille='#4E8A3E')
    L, H, P = 0.12, 0.26, 0.09
    o.forme(Bo('chalet', None, V(0, H / 2, P / 2), V(L, H / 2, P / 2), couleur=K['bois']))
    # Le toit à deux pans, qui dépasse un peu.
    for s in (-1, 1):
        o.forme(Bo(f'pan{s}', None, V(s * 0.072, H + 0.045, P / 2 + 0.01), V(0.09, 0.012, P / 2 + 0.03), R=Rz(-s * 0.62), couleur=K['toit']))
    o.forme(Bo('faite', None, V(0, H + 0.098, P / 2 + 0.01), V(0.014, 0.012, P / 2 + 0.03), couleur=K['fonce']))
    # Le cadran (chiffres en petits traits, aucun texte) et ses aiguilles.
    yc = 0.115

    def cadran(Q):
        col = np.tile(K['cadran'], (len(Q), 1))
        a = np.arctan2(Q[:, 1] - yc, Q[:, 0])
        r = np.hypot(Q[:, 1] - yc, Q[:, 0])
        col[(r > 0.052) & (np.abs(((a / (np.pi / 6)) % 1) - 0.5) > 0.42)] = K['chiffre']
        return col
    o.forme(Cy('cadran', None, V(0, yc, P), V(0, yc, P + 0.008), 0.068, paint=cadran, cotes=20))
    o.forme(Bo('petite', None, V(0, yc + 0.02, P + 0.011), V(0.005, 0.022, 0.002), couleur=K['chiffre']))
    o.forme(Bo('grande', None, V(0.022, yc + 0.012, P + 0.013), V(0.032, 0.004, 0.002), R=Rz(0.35), couleur=K['chiffre']))
    # La porte du coucou, sous le toit, et ses deux feuilles sculptées.
    o.forme(Bo('porte', None, V(0, 0.225, P + 0.002), V(0.026, 0.024, 0.003), couleur=K['porte']))
    for s in (-1, 1):
        o.forme(E(f'feuille{s}', None, V(s * 0.06, 0.225, P + 0.004), V(0.022, 0.009, 0.004), R=Rz(s * 0.5), couleur=K['feuille']))
    # Les deux pommes de pin au bout de leurs chaînes, et le balancier.
    for i, (x, y) in enumerate(((-0.045, -0.2), (0.04, -0.15))):
        o.forme(Cy(f'chaine{i}', None, V(x, 0.0, P / 2), V(x, y + 0.05, P / 2), 0.003, couleur=K['chaine'], cotes=5))
        o.forme(C(f'pomme{i}', None, V(x, y + 0.05, P / 2), V(x, y, P / 2), 0.016, 0.011, couleur=K['pomme']))
    o.forme(Cy('tige', None, V(0, 0.0, P / 2 + 0.01), V(0, -0.12, P / 2 + 0.01), 0.003, couleur=K['chaine'], cotes=5))
    o.forme(Cy('lentille', None, V(0, -0.13, P / 2 + 0.006), V(0, -0.13, P / 2 + 0.016), 0.022, couleur=K['chaine'], cotes=12))
    # L'oiseau sort ici (son dessus vers la pièce : il regarde devant lui).
    o.accroche('oiseau', (0, 0.222, P + 0.035), normale=(0, 0, 1), haut=(0, 1, 0))
    _bas(o)
    return o


def _vers_porte(x, y, z):
    """Le repère de l'oiseau du coucou : dessiné bec vers +z et tête vers +y, puis tourné pour que son « dessus »
    (+y de l'objet accroché) pointe vers la pièce et sa tête (-z) vers le haut (src/decor.ts, accroches)."""
    return V(x, z, -y)


def coucou_oiseau():
    """Le coucou : un petit oiseau jaune et brun au bec ouvert. Origine au milieu de son corps."""
    o = Objet('poste_coucou_oiseau', 'Coucou', image=256, voxel=0.0013, tris=1100, mode='fondu', lisse=True)
    p = _vers_porte

    def plumage(P):
        x, av, h = np.abs(P[:, 0]), P[:, 1], -P[:, 2]                      # av : vers la pièce ; h : la hauteur
        col = meler(fond(P, '#F5C83A'), '#E0A02C', doux(h - 0.5 * av, 0.016, 0.03))
        col = meler(col, '#FFE9A6', (1 - doux(x, 0.009, 0.015)) * doux(av - 0.7 * h, 0.012, 0.02) * (1 - doux(h, 0.002, 0.008)))
        return meler(col, '#F2917F', 0.75 * (1 - doux(np.hypot(x - 0.0165, h - 0.0145), 0.0015, 0.0052)) * doux(av, 0.02, 0.026))

    def plumes(P):
        h, av = -P[:, 2], P[:, 1]
        col = fond(P, '#B06E30')
        for i, b in enumerate((0.006, -0.004, -0.014)):                          # trois rangs de plumes, en festons
            f = b - 0.003 * np.abs(np.sin((av + 0.004 * i) * np.pi / 0.011))
            col = meler(col, '#7A4620', 1 - doux(np.abs(h - f), 0.0006, 0.0016))
        return col
    k = dict(paint=plumage)
    o.forme(E('corps', None, p(0, -0.004, -0.012), V(0.024, 0.032, 0.0225), **k))
    o.forme(E('tete', None, p(0, 0.021, 0.018), V(0.022, 0.0215, 0.021), **k))
    net(o)
    # le bec grand ouvert (il chante) : le dedans rouge entre les deux moitiés
    o.forme(C('bec_haut', None, p(0, 0.022, 0.035), p(0, 0.027, 0.056), 0.0068, 0.0014, couleur='#EE8A32', maille=0.5), 'net')
    o.forme(C('bec_bas', None, p(0, 0.0155, 0.035), p(0, 0.009, 0.051), 0.0055, 0.0014, couleur='#D9742A', maille=0.5), 'net')
    o.forme(E('gorge', None, p(0, 0.019, 0.0385), V(0.0042, 0.0045, 0.0042), couleur='#B23A32', maille=0.4), 'net')
    for s in (-1, 1):
        oeil(o, f'oeil{s}', p(s * 0.0125, 0.0275, 0.0305), 0.0068, p(s * 0.55, 0.12, 1), haut=p(0, 1, 0))
        o.forme(E(f'aile{s}', None, p(s * 0.0225, -0.003, -0.016), V(0.0055, 0.025, 0.0165), paint=plumes, maille=0.6), 'net')
    for i, (av, h) in enumerate(((0.02, 0.053), (0.011, 0.052), (0.003, 0.047))):       # la huppe
        o.forme(C(f'huppe{i}', None, p(0, 0.038, 0.017 - 0.004 * i), p(0, h, av - 0.006), 0.0038, 0.0012, couleur='#B06E30', maille=0.4), 'net')
    for s in (-1, 0, 1):
        o.forme(C(f'queue{s}', None, p(0.003 * s, 0.0, -0.036), p(0.011 * s, 0.008, -0.064), 0.006, 0.0055, plat=0.35, face=p(0, 1, 0.3), couleur='#8A5226' if s else '#B06E30', maille=0.5), 'net')
    return o


def boule_papier():
    """Une boule de papier froissé, en haut de la corbeille : touchée, elle saute et retombe dedans."""
    o = Objet('poste_boule_papier', 'Boule de papier', image=64, mode='assemble', lisse=False)
    K = o.couleurs(papier='#F7F1E1', pli='#D9CFB6', encre='#7A8CA8')

    def froisse(P):
        q = P / 0.04
        n = np.sin(q[:, 0] * 7 + q[:, 1] * 3) + np.sin(q[:, 1] * 9 - q[:, 2] * 5) + np.sin(q[:, 2] * 8 + q[:, 0] * 4)
        col = np.tile(K['papier'], (len(P), 1))
        col[n > 1.2] = K['pli']
        col[np.abs(np.sin(q[:, 1] * 14 + q[:, 0] * 2)) < 0.08] = K['encre']
        return col
    o.forme(E('boule', None, V(0, 0.04, 0), V(0.045, 0.04, 0.042), paint=froisse))
    for i, (d, r) in enumerate((((0.03, 0.06, 0.01), 0.018), ((-0.028, 0.05, 0.02), 0.016), ((0.0, 0.03, -0.035), 0.017))):
        o.forme(E(f'bosse{i}', None, V(*d), V(r, r * 0.8, r), paint=froisse))
    _bas(o, 0.4)
    return o


def coccinelle():
    """Une coccinelle (grosse comme un bouton, un peu plus grosse que nature) : rouge à points noirs. Elle
    regarde +x. Origine sous ses pattes."""
    o = Objet('poste_coccinelle', 'Coccinelle', image=256, mode='assemble', lisse=True)

    def points(P):
        Q = np.stack([P[:, 0], P[:, 1], np.abs(P[:, 2])], axis=1)
        col = meler(fond(P, '#DB352D'), '#F0604A', 0.6 * doux(P[:, 1], 0.02, 0.031))
        for c, r in (((0.008, 0.0225, 0.0125), 0.0052), ((-0.0125, 0.0245, 0.0095), 0.0056), ((-0.007, 0.0125, 0.0205), 0.0045), ((0.013, 0.0265, 0.0), 0.0045)):
            col = meler(col, '#231F24', tache(Q, c, r, 0.12))
        return meler(col, '#231F24', (1 - doux(Q[:, 2], 0.0006, 0.0013)) * doux(P[:, 1], 0.01, 0.012))
    o.forme(E('dos', None, V(-0.003, 0.0105, 0), V(0.0245, 0.0195, 0.0215), coupe=0.005, paint=points, maille=0.8))
    o.forme(E('ventre', None, V(-0.002, 0.006, 0), V(0.023, 0.0045, 0.019), couleur='#231F24', maille=0.5))
    net(o)
    tete_coccinelle(o, 0.0215, 0.0125)
    pattes_coccinelle(o, 0.006, 0.0195)
    return o


# ─── Le quai et le bout du quai ────────────────────────────────────────────────────────────────────────────────
def crabe():
    """Un petit crabe rouge, pinces levées : touché, il file de côté (anim « filer »). Il regarde +z ; ses pattes
    sont de part et d'autre, le long de x. Origine au sol."""
    o = Objet('quai_crabe', 'Crabe', image=64, mode='assemble', lisse=True)
    K = o.couleurs(carapace='#D9533A', clair='#F08A5A', oeil='#1E1E24', blanc='#FBF6EC')
    o.forme(E('carapace', None, V(0, 0.035, 0), V(0.06, 0.026, 0.045), couleur=K['carapace']))
    o.forme(E('ventre', None, V(0, 0.026, 0.005), V(0.05, 0.016, 0.04), couleur=K['clair']))
    for s in (-1, 1):
        # Les yeux sur leurs tiges.
        o.forme(C(f'tige{s}', None, V(s * 0.018, 0.05, 0.03), V(s * 0.022, 0.075, 0.036), 0.004, couleur=K['carapace']))
        o.forme(E(f'blanc{s}', None, V(s * 0.022, 0.08, 0.037), V(0.009, 0.009, 0.009), couleur=K['blanc']))
        o.forme(E(f'oeil{s}', None, V(s * 0.022, 0.081, 0.044), V(0.004, 0.004, 0.003), couleur=K['oeil']))
        # Les pinces levées, de chaque côté de la bouche.
        o.forme(C(f'bras{s}', None, V(s * 0.04, 0.035, 0.03), V(s * 0.07, 0.06, 0.05), 0.008, couleur=K['carapace']))
        o.forme(E(f'pince{s}', None, V(s * 0.078, 0.075, 0.055), V(0.016, 0.022, 0.012), R=Rz(s * 0.3), couleur=K['carapace']))
        o.forme(E(f'doigt{s}', None, V(s * 0.09, 0.098, 0.058), V(0.006, 0.012, 0.006), R=Rz(-s * 0.4), couleur=K['clair']))
        # Trois pattes de chaque côté.
        for k in range(3):
            z = -0.025 + k * 0.022
            o.forme(C(f'patte{s}{k}', None, V(s * 0.05, 0.03, z), V(s * 0.085, 0.0, z - 0.008), 0.005, 0.003, couleur=K['carapace']))
    _bas(o, 0.3)
    return o


def poisson():
    """Un poisson argenté couché en haut d'un panier de poissons : touché, il saute et retombe (culbute).
    Il regarde +x ; origine sous son ventre."""
    o = Objet('quai_poisson', 'Poisson', image=64, mode='assemble', lisse=True)
    K = o.couleurs(dos='#5F8DB0', ventre='#D6E3EC', nageoire='#E8A040', oeil='#1E1E24', blanc='#FBF6EC')

    def ecailles(P):
        col = np.tile(K['ventre'], (len(P), 1))
        col[P[:, 2] > 0.004] = K['dos']
        return col
    # Couché sur le flanc : le dos vers +z, le ventre vers -z ; il est posé à plat.
    o.forme(E('corps', None, V(0, 0.022, 0), V(0.09, 0.022, 0.036), paint=ecailles))
    o.forme(C('queue', None, V(-0.08, 0.02, 0), V(-0.13, 0.02, 0), 0.006, 0.03, plat=0.25, face=V(0, 1, 0), couleur=K['nageoire']))
    o.forme(E('nageoire', None, V(0.0, 0.025, 0.035), V(0.03, 0.006, 0.014), couleur=K['nageoire']))
    o.forme(E('blanc', None, V(0.06, 0.04, 0.008), V(0.009, 0.006, 0.009), couleur=K['blanc']))
    o.forme(E('oeil', None, V(0.063, 0.045, 0.009), V(0.004, 0.003, 0.004), couleur=K['oeil']))
    _bas(o, 0.4)
    return o


def canne():
    """Une canne à pêche calée au bord de la jetée dans un seau de bois, penchée au-dessus de l'eau (+z). Le fil
    pend du bout (accroche « bout » : le fil, quai_canne_fil, et ce qui mord, quai_botte). Origine au sol, au pied
    du seau."""
    o = Objet('quai_canne', 'Canne à pêche', image=128, mode='assemble', lisse=False)
    K = o.couleurs(seau='#8A5A34', cercle='#3D4148', canne='#B8874E', poignee='#5E3A20', moulinet='#9AA4AE', bouchon='#D9443A')
    o.forme(Cy('seau', None, V(0, 0, 0), V(0, 0.16, 0), 0.08, 0.09, couleur=K['seau'], cotes=12))
    for y in (0.03, 0.13):
        o.forme(Cy(f'cercle{y}', None, V(0, y, 0), V(0, y + 0.012, 0), 0.087, couleur=K['cercle'], cotes=12))
    pied, bout = V(0, 0.08, -0.05), V(0, 1.05, 0.95)
    d = (bout - pied) / np.linalg.norm(bout - pied)
    o.forme(C('poignee', None, pied, pied + d * 0.3, 0.018, 0.014, couleur=K['poignee']))
    o.forme(C('canne', None, pied + d * 0.3, bout, 0.011, 0.004, couleur=K['canne']))
    o.forme(E('moulinet', None, pied + d * 0.24 + V(0, -0.03, 0), V(0.025, 0.025, 0.012), R=Ry(math.pi / 2), couleur=K['moulinet']))
    o.accroche('bout', tuple(bout), normale=(0, 1, 0), haut=(0, 0, -1))
    _bas(o, 0.3)
    return o


def canne_fil():
    """Le fil de la canne, d'un mètre de long, pendu sous son origine (la page l'allonge ou le raccourcit)."""
    o = Objet('quai_canne_fil', 'Fil de pêche', image=64, mode='assemble', lisse=False)
    K = o.couleurs(fil='#EDEDE6')
    o.forme(Cy('fil', None, V(0, 0, 0), V(0, -1.0, 0), 0.0035, couleur=K['fil'], cotes=5))
    return o


def botte():
    """La vieille botte que la canne remonte, pendue par son tirant au bout du fil. Origine en haut, au tirant ;
    la pointe vers +z. Une algue y pend."""
    o = Objet('quai_botte', 'Vieille botte', image=64, mode='assemble', lisse=True)
    K = o.couleurs(botte='#3E5A46', semelle='#2A2A2A', algue='#6DB85A', tirant='#8A5A34')
    o.forme(Cy('tige', None, V(0, -0.2, 0), V(0, -0.03, 0), 0.045, 0.05, couleur=K['botte'], cotes=12))
    o.forme(E('pied', None, V(0, -0.2, 0.04), V(0.048, 0.035, 0.085), couleur=K['botte']))
    o.forme(Bo('semelle', None, V(0, -0.232, 0.04), V(0.046, 0.008, 0.09), couleur=K['semelle']))
    o.forme(T('tirant', None, V(0, -0.012, -0.02), 0.018, 0.005, R=Ry(math.pi / 2), couleur=K['tirant']))
    o.forme(C('algue', None, V(0.03, -0.05, 0.03), V(0.05, -0.16, 0.05), 0.012, 0.004, plat=0.3, face=V(1, 0, 0), couleur=K['algue']))
    _bas(o, 0.4)
    return o


def mouette_pique():
    """Une mouette qui plane au-dessus de l'eau, au bout du quai : touchée, elle pique dans l'eau et remonte
    (anim « piquer »). La même que la mouette au loin (quai_mouette_loin), un peu plus grande, sous un autre nom :
    le décor fait tourner les mouettes lointaines, celle-ci est menée par sa farce. Elle vole vers +x."""
    o = Objet('quai_mouette_pique', 'Mouette qui pêche', image=64, mode='assemble', lisse=False)
    K = o.couleurs(blanc='#FFFFFF', gris='#B9C2CC', bec='#F2B13A', bout='#3D4148', oeil='#1E1E24')
    o.forme(E('corps', None, V(0, 0, 0), V(0.14, 0.045, 0.045), couleur=K['blanc']))
    o.forme(E('tete', None, V(0.13, 0.02, 0), V(0.04, 0.035, 0.035), couleur=K['blanc']))
    o.forme(Bo('bec', None, V(0.18, 0.015, 0), V(0.025, 0.006, 0.006), couleur=K['bec']))
    for s in (-1, 1):
        o.forme(E(f'oeil{s}', None, V(0.15, 0.03, s * 0.025), V(0.006, 0.006, 0.004), couleur=K['oeil']))
    for i, s in enumerate((1, -1)):
        epaule, coude, bout = V(0.0, 0.02, s * 0.03), V(-0.02, 0.1, s * 0.25), V(-0.06, 0.13, s * 0.42)
        o.forme(C(f'aile{i}', None, epaule, coude, 0.05, 0.04, plat=0.2, face=V(0, 1, 0), couleur=K['gris']))
        o.forme(C(f'bout{i}', None, coude, bout, 0.04, 0.015, plat=0.2, face=V(0, 1, 0), couleur=K['bout']))
    o.forme(C('queue', None, V(-0.12, 0.0, 0), V(-0.2, 0.01, 0), 0.03, 0.02, plat=0.25, face=V(0, 1, 0), couleur=K['gris']))
    _bas(o)
    return o


# ─── La boulangerie ────────────────────────────────────────────────────────────────────────────────────────────
def store():
    """Le store rayé de la maison rose, au-dessus de l'étal : il claque au vent quand on le touche. Origine à sa
    charnière, contre le mur ; il s'avance vers +z en penchant. Festons en bas."""
    o = Objet('boulangerie_store', 'Store rayé', image=128, mode='assemble', lisse=False)
    K = o.couleurs(vert='#3E8A5A', blanc='#F7EFE0', fer='#3D4148')
    L, A, pente = 0.55, 0.5, 0.45

    def raye(P):
        col = np.tile(K['blanc'], (len(P), 1))
        col[((P[:, 0] + L) / 0.11) % 2 < 1] = K['vert']
        return col
    c = V(0, -math.sin(pente) * A / 2, math.cos(pente) * A / 2)
    o.forme(Bo('toile', None, c, V(L, 0.008, A / 2), R=Rx(pente), paint=raye))
    bas = V(0, -math.sin(pente) * A, math.cos(pente) * A)
    for k in range(10):
        x = -L + 0.055 + k * 0.11
        o.forme(Bo(f'feston{k}', None, bas + V(x, -0.04, 0.0), V(0.05, 0.04, 0.005), couleur=K['vert'] if k % 2 == 0 else K['blanc']))
    o.forme(Cy('barre', None, V(-L - 0.02, 0, 0.02), V(L + 0.02, 0, 0.02), 0.014, couleur=K['fer'], cotes=8))
    return o


def potence():
    """La potence de fer forgé de l'enseigne de la maison bleue : un bras qui sort du mur (+z), une volute
    dessous. Origine contre le mur, à la hauteur du bras ; l'enseigne pend à son bout (boulangerie_cle)."""
    o = Objet('boulangerie_potence', 'Potence d\'enseigne', image=64, mode='assemble', lisse=False)
    K = o.couleurs(fer='#2F3A3A')
    o.forme(Cy('bras', None, V(0, 0, 0), V(0, 0, 0.5), 0.012, couleur=K['fer'], cotes=8))
    o.forme(Bo('platine', None, V(0, -0.05, 0.005), V(0.04, 0.08, 0.005), couleur=K['fer']))
    o.forme(C('jambe', None, V(0, -0.12, 0.01), V(0, -0.005, 0.26), 0.009, couleur=K['fer']))
    o.forme(T('volute', None, V(0, -0.06, 0.12), 0.04, 0.006, R=Ry(math.pi / 2), couleur=K['fer']))
    o.forme(T('anneau', None, V(0, -0.012, 0.36), 0.012, 0.004, R=Ry(math.pi / 2), couleur=K['fer']))
    _bas(o, 0.25)
    return o


def cle():
    """L'enseigne de la maison bleue : une grosse clé dorée (l'enseigne d'un serrurier, sans un mot) pendue à la
    potence par deux chaînettes qui partent d'un même anneau (à 36 cm du mur). Dessinée dans le plan yz, la tige le long de z : la page la pose de profil
    (lacet d'un quart de tour), elle se voit alors de face depuis la rue et se balance autour du bras. Origine au
    bras de la potence."""
    o = Objet('boulangerie_cle', 'Enseigne en forme de clé', image=64, mode='assemble', lisse=False)
    K = o.couleurs(or_='#D9A93A', fonce='#9A6E1E', chaine='#3D4148')
    y = -0.2
    for i, z in enumerate((-0.12, 0.12)):
        o.forme(Cy(f'chaine{i}', None, V(0, -0.012, 0), V(0, y + 0.02, z), 0.004, couleur=K['chaine'], cotes=5))
    o.forme(T('anneau', None, V(0, y, -0.15), 0.075, 0.02, R=Rz(math.pi / 2), couleur=K['or_']))
    o.forme(Cy('tige', None, V(0, y, -0.075), V(0, y, 0.2), 0.02, couleur=K['or_'], cotes=10))
    o.forme(Bo('panneton1', None, V(0, y - 0.05, 0.17), V(0.012, 0.04, 0.018), couleur=K['or_']))
    o.forme(Bo('panneton2', None, V(0, y - 0.035, 0.12), V(0.012, 0.025, 0.014), couleur=K['or_']))
    o.forme(Cy('bague', None, V(0, y, -0.07), V(0, y, -0.05), 0.026, couleur=K['fonce'], cotes=10))
    _bas(o, 0.3)
    return o


def baguette():
    """Une baguette de plus, posée sur les autres au bord de l'étal : touchée, elle roule et tombe sur les sacs
    de farine, puis revient d'un bond. Couchée le long de x ; origine sous son milieu."""
    o = Objet('boulangerie_baguette', 'Baguette', image=64, mode='assemble', lisse=True)
    K = o.couleurs(pain='#D9964A', croute='#B8702F')

    def entailles(P):
        col = np.tile(K['pain'], (len(P), 1))
        col[(P[:, 1] > 0.03) & ((((P[:, 0] + P[:, 2] * 1.5) / 0.07) % 1) < 0.22)] = K['croute']
        return col
    o.forme(C('baguette', None, V(-0.24, 0.022, 0), V(0.24, 0.022, 0), 0.024, paint=entailles))
    _bas(o, 0.45)
    return o

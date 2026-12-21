# L'île vue du bateau, pour l'ouverture en mer : les GRANDES FORMES du plan de l'île (schéma de l'île, 21/12),
# sans détail, celles qui ne bougeront plus. Vue de la mer (elle regarde +z, vers le bateau ; l'ouest est à gauche) :
#   - à gauche, le port : une jetée de pierre, le petit quai de bois, deux barques, les maisons du bord de l'eau ;
#     derrière, la colline des grottes ;
#   - au centre, le village (Mirabou) sur sa pente, la poste un peu plus grande ;
#   - à l'est du village, la rivière : née au flanc ouest de la montagne (une cascade), elle descend dans son vallon
#     et se jette dans la mer à l'est du port (l'embouchure, sur la plage) ;
#   - à droite, la rive est boisée puis la montagne, la Grande Lanterne au sommet ;
#   - des collines à plusieurs hauteurs derrière, jamais de plaine (règle du relief).
# Le phare n'est PAS ici : il est sur son îlot au large, à gauche de l'île (quai_phare, posé à part dans
# scene/quai.decor.json). Esquisse provisoire : la vraie vue de l'île viendra quand l'île sera précisée.
# Origine à la hauteur du quai, la plage au niveau de l'eau (EAU). Faite pour être vue de 20 à 45 m :
# environ 24 m de large et 10 m de haut. Aucun texte.
import numpy as np

from fabrique.base import Bo, Cy, E, V
from fabrique.ouvrage import Objet
from objets._quai import maison
from objets.quai import EAU


def _ruban(o, nom, points, largeur, couleur, epais=0.06):
    """Un ruban d'eau posé le long d'une suite de points (segments plats, bout à bout)."""
    for i in range(len(points) - 1):
        a, b = np.asarray(points[i], float), np.asarray(points[i + 1], float)
        d = b - a
        n = float(np.linalg.norm(d))
        x = d / n
        cote = np.cross(x, [0.0, 1.0, 0.0])
        cote /= np.linalg.norm(cote)
        haut = np.cross(cote, x)
        R = np.column_stack([x, haut, cote])
        w = largeur[i] if isinstance(largeur, (list, tuple)) else largeur
        o.forme(Bo(f'{nom}{i}', None, V(*((a + b) / 2)), V(n / 2 + w * 0.35, epais, w / 2), R=R, couleur=couleur, maille=0.25))


def decrire():
    o = Objet('quai_ile', 'L\'île vue du bateau', image=1024, mode='assemble', lisse=False)
    K = o.couleurs(sable='#EBD9A8', herbe='#86B65E', herbe2='#6A9E4A', herbe3='#9CC46E', foret='#4C8A4C', foret2='#3F7A45',
                   roche='#9A968E', roche2='#B5AFA3', roche3='#857E74', pierre='#A8A296', tronc='#6E4B2F', pin='#3E7A4A',
                   bois='#8E6A42', planche='#B98F62', toit='#C0533A', toit2='#943C2A', eau='#7FC4E0', ecume='#EEF8FC',
                   coque='#C8453A', coque2='#3F8FA8', tour='#E8E1D2', feu='#FFD86B', vitre='#5E8FB0',
                   mur1='#F3E3C3', mur2='#E9C7A0', mur3='#BFD8E0', mur4='#F2D16B', mur5='#E6B8B0')
    m = dict(maille=0.4)
    g = np.random.default_rng(7)

    # ─── Le fond : des collines à plusieurs hauteurs, d'un bout à l'autre ───
    for i, (x, z, rx, h, c) in enumerate(((-7.5, -5.5, 4.0, 3.4, 'herbe2'), (-2.5, -6.5, 4.6, 4.6, 'foret2'), (2.5, -7.0, 4.0, 5.4, 'herbe2'),
                                          (-4.8, -3.4, 3.4, 2.8, 'herbe'), (0.2, -3.8, 3.8, 3.4, 'herbe3'))):
        o.forme(E(f'fond{i}', None, V(x, EAU, z), V(rx, h, 2.8), couleur=K[c], **m))
    # La plage, tout le long du devant (le port à gauche, l'embouchure à droite).
    o.forme(E('plage', None, V(1.0, EAU, 2.6), V(11.5, 0.32, 2.6), couleur=K['sable'], **m))

    # ─── À gauche : la colline des grottes, derrière le port ───
    o.forme(E('grottes', None, V(-6.6, EAU, -0.8), V(2.8, 2.4, 2.4), couleur=K['herbe'], **m))
    o.forme(E('grottes_roc', None, V(-7.4, EAU + 0.6, 0.9), V(1.1, 1.0, 0.7), couleur=K['roche3'], **m))
    # ─── Au centre : la pente du village ───
    o.forme(E('pente', None, V(-1.4, EAU, -0.2), V(3.8, 2.3, 3.2), couleur=K['herbe'], **m))

    # ─── Le port : jetée de pierre, petit quai de bois, deux barques ───
    o.forme(Bo('jetee', None, V(-7.4, EAU + 0.1, 4.2), V(0.28, 0.2, 1.8), couleur=K['pierre']))
    o.forme(Bo('jetee_bout', None, V(-7.4, EAU + 0.12, 6.0), V(0.4, 0.24, 0.35), couleur=K['pierre']))
    o.forme(Bo('quai', None, V(-5.2, EAU + 0.22, 4.6), V(1.5, 0.06, 0.45), couleur=K['planche']))
    for i, x in enumerate((-6.5, -5.2, -3.9)):
        o.forme(Cy(f'pieu{i}', None, V(x, EAU - 0.2, 5.02), V(x, EAU + 0.36, 5.02), 0.06, couleur=K['bois'], cotes=6))
    for i, (x, z, c) in enumerate(((-6.0, 5.6, 'coque'), (-4.4, 5.7, 'coque2'))):
        o.forme(E(f'barque{i}', None, V(x, EAU + 0.05, z), V(0.55, 0.2, 0.22), couleur=K[c], maille=0.3))
        o.forme(Cy(f'mat{i}', None, V(x, EAU, z), V(x, EAU + 1.0, z), 0.03, couleur=K['bois'], cotes=5))

    # ─── Le village : les maisons du port au bord de l'eau, puis la pente (maison commune : objets/_quai.py) ───
    maisons = (
        # le port
        (-6.4, 3.2, 0.25, 0.4, 0.32, 0.55, 'mur1', 'toit', 0.1), (-5.3, 3.4, 0.22, 0.32, 0.3, 0.5, 'mur3', 'toit2', -0.05),
        (-4.2, 3.3, 0.25, 0.38, 0.3, 0.5, 'mur5', 'toit', 0.05),
        # Mirabou, au centre, sur la pente
        (-2.9, 2.6, 0.3, 0.55, 0.38, 0.7, 'mur4', 'toit', 0.0),       # la poste, un peu plus grande
        (-1.7, 2.6, 0.32, 0.35, 0.3, 0.55, 'mur2', 'toit2', 0.12), (-0.6, 2.3, 0.45, 0.38, 0.3, 0.5, 'mur1', 'toit', -0.1),
        (0.5, 2.1, 0.5, 0.32, 0.28, 0.5, 'mur3', 'toit2', 0.05),
        (-2.4, 1.0, 1.25, 0.35, 0.3, 0.5, 'mur5', 'toit', 0.15), (-1.1, 0.8, 1.5, 0.38, 0.3, 0.55, 'mur2', 'toit2', -0.1),
        (0.1, 0.4, 1.7, 0.32, 0.28, 0.5, 'mur4', 'toit', 0.05), (-1.8, -0.6, 2.0, 0.34, 0.3, 0.5, 'mur1', 'toit2', 0.0),
    )
    for n, (x, z, y, lx, lz, h, mur, toit, lacet) in enumerate(maisons):
        maison(o, n, (x, EAU + y, z), lx, lz, h, K[mur], K[toit], lacet, vitre=K['vitre'], porte=K['bois'])

    # ─── À droite : la rive est boisée et la montagne, la Grande Lanterne au sommet ───
    o.forme(E('mont_base', None, V(8.6, EAU, -4.6), V(5.4, 3.6, 3.8), couleur=K['foret2'], **m))
    o.forme(Cy('mont_pente', None, V(8.4, EAU + 1.0, -4.4), V(8.2, EAU + 5.0, -4.8), 4.2, 1.9, couleur=K['foret'], cotes=7, **m))
    o.forme(Cy('mont_roc', None, V(8.2, EAU + 3.4, -5.0), V(8.0, EAU + 7.6, -5.4), 2.6, 0.45, couleur=K['roche'], cotes=7, **m))
    o.forme(Cy('mont_roc2', None, V(11.0, EAU + 2.4, -5.8), V(11.3, EAU + 5.0, -6.1), 2.0, 0.6, couleur=K['roche2'], cotes=7, **m))
    s = EAU + 7.45
    o.forme(Cy('lanterne_tour', None, V(8.0, s - 0.1, -5.4), V(8.0, s + 0.9, -5.4), 0.26, 0.2, couleur=K['tour'], cotes=8))
    o.forme(E('lanterne_feu', None, V(8.0, s + 1.08, -5.4), V(0.24, 0.24, 0.24), couleur=K['feu'], maille=0.2))
    o.forme(E('rive_est', None, V(7.2, EAU, 0.2), V(3.0, 1.7, 2.8), couleur=K['herbe2'], **m))
    o.forme(E('foret_est', None, V(7.4, EAU + 1.2, -1.2), V(2.4, 1.3, 1.8), couleur=K['foret'], **m))
    o.forme(E('cap_est', None, V(11.0, EAU, 1.0), V(2.0, 1.3, 2.0), couleur=K['herbe'], **m))
    for i, (x, z, r, h) in enumerate(((12.0, 2.6, 1.3, 1.1), (10.2, 3.4, 0.8, 0.6), (-9.2, 2.2, 1.0, 0.8))):
        o.forme(E(f'roche{i}', None, V(x, EAU, z), V(r, h, r * 0.8), couleur=K['roche' if i % 2 == 0 else 'roche2'], **m))

    # ─── La rivière : la cascade au flanc ouest de la montagne, le vallon, l'embouchure à l'est du port ───
    # (entre la pente du village et la rive est ; sa ligne passe au-dessus des formes du terrain)
    lit = [(5.6, EAU + 3.0, -3.2), (4.9, EAU + 2.2, -2.0), (4.0, EAU + 1.45, -0.7), (3.3, EAU + 0.85, 0.6),
           (3.0, EAU + 0.42, 1.8), (3.2, EAU + 0.26, 3.1), (3.5, EAU + 0.06, 4.6), (3.7, EAU - 0.02, 5.6)]
    o.forme(E('vallon', None, V(3.7, EAU, -0.4), V(1.6, 1.0, 3.0), couleur=K['herbe3'], **m))
    _ruban(o, 'riviere', lit, [0.5, 0.55, 0.6, 0.65, 0.75, 0.9, 1.1], K['eau'], epais=0.1)
    # La cascade, plaquée au flanc ouest de la montagne, penchée vers le bas de la pente.
    _ruban(o, 'cascade', [(6.3, EAU + 4.7, -4.2), (5.9, EAU + 3.4, -3.5)], 0.5, K['eau'], epais=0.08)
    o.forme(E('cascade_ecume', None, V(5.75, EAU + 3.15, -3.3), V(0.45, 0.16, 0.28), couleur=K['ecume'], maille=0.2))
    for i, (x, y, z) in enumerate(((4.45, 1.9, -1.35), (3.15, 0.66, 1.2), (3.35, 0.2, 3.85))):
        o.forme(E(f'ecume{i}', None, V(x, EAU + y + 0.1, z), V(0.2, 0.04, 0.1), couleur=K['ecume'], maille=0.2))

    # ─── Des pins sur les collines et la rive est ───
    pins = ((-7.4, -1.4, 2.0, 1.0), (-5.8, -2.0, 2.2, 1.1), (-3.6, -3.2, 2.6, 1.0), (1.8, -2.6, 2.9, 1.2), (5.2, 0.6, 1.4, 1.0),
            (6.0, -0.2, 1.8, 1.1), (7.6, 0.4, 1.4, 1.0), (8.0, -1.4, 2.2, 1.2), (5.6, -1.8, 2.4, 1.1), (9.4, -0.6, 1.8, 1.1))
    for i, (x, z, y, h) in enumerate(pins):
        b = EAU + y
        o.forme(Cy(f'tronc{i}', None, V(x, b - 0.3, z), V(x, b + 0.2, z), 0.07, couleur=K['tronc'], cotes=6))
        o.forme(Cy(f'pin{i}', None, V(x, b, z), V(x, b + h, z), 0.4 * h, 0.03, couleur=K['pin'], cotes=8))
    del g
    return o

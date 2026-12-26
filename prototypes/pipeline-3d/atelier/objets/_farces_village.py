# Les farces de la place et de la rue (lot F2 du chantier des farces, 22/12 ; demande de Jérémie : « dans tous les
# tableaux rajouter des éléments optionnels cliquables d'animation marrante »). Des petites choses AJOUTÉES au décor
# (on n'en déplace aucune) que la page fait bouger quand on les touche (src/farces.ts, déclarées dans
# scene/place.decor.json et scene/rue.decor.json). Rien d'utile à l'histoire, aucun mot écrit.
#   place : l'abeille du pot de fleurs (ailes à part), l'affiche collée au mur de la poste, le volet de l'auberge ;
#   rue   : le linge sur son fil, l'arrosoir, le nichoir et sa mésange (cachée dedans au repos).
import numpy as np

from fabrique.base import Bo, C, Cy, E, Rx, Rz, V, poil_sur
from fabrique.ouvrage import Objet
from objets._village import ETAGE, REZ, planches
from objets._petites_betes import doux, fond, meler, net, oeil, trait


def abeille():
    """Une abeille ronde (dessin d'enfant, 5 cm), posée sur les fleurs ; elle regarde +x. Ailes : accroches aile.g/d."""
    o = Objet('place_abeille', 'Abeille', image=256, voxel=0.0012, tris=1100, mode='fondu', lisse=True)

    def robe(P):
        x = P[:, 0]
        col = fond(P, '#F7C843')
        col = meler(col, '#FFE08A', 1 - doux(P[:, 1], 0.006, 0.014))
        bande = np.abs(((x + 0.0265) / 0.0165 + 0.5) % 1 - 0.5) * 0.0165       # la distance à la bande la plus proche
        col = meler(col, '#33292B', (1 - doux(bande, 0.0036, 0.0048)) * (1 - doux(x, 0.012, 0.0125)))
        col = poil_sur(col, P, pas=0.0011, force=0.1, axe=(1, 0, 0))
        return meler(col, '#F2957A', 0.6 * (1 - doux(np.hypot(P[:, 1] - 0.0225, np.abs(P[:, 2]) - 0.0125), 0.001, 0.0042)) * doux(x, 0.032, 0.036))
    k = dict(paint=robe)
    o.forme(E('corps', None, V(-0.003, 0.022, 0), V(0.029, 0.0195, 0.0195), **k))
    o.forme(E('tete', None, V(0.03, 0.027, 0), V(0.0165, 0.016, 0.017), **k))
    net(o)
    for s in (-1, 1):
        oeil(o, f'oeil{s}', (0.0385, 0.0315, 0.0085 * s), 0.0066, (1, 0.12, 0.45 * s), iris='#3A2A22', clair='#6E4C34', large=0.66)
        c = (0.0475, 0.0545, 0.0125 * s)
        trait(o, f'antenne{s}', ((0.033, 0.041, 0.005 * s), (0.0385, 0.0505, 0.009 * s), c), 0.001, '#33292B')
        o.forme(E(f'boule{s}', None, V(*c), V(0.0024, 0.0024, 0.0024), couleur='#33292B', maille=0.35), 'net')
        for i, x in enumerate((0.012, 0.0, -0.012)):
            trait(o, f'patte{s}{i}', ((x, 0.008, 0.01 * s), (x + 0.001, 0.0012, 0.0145 * s)), 0.0014, '#33292B')
    trait(o, 'bouche', [(0.03 + 0.0167 * np.sqrt(1 - (dy / 0.016) ** 2 - (z / 0.017) ** 2), 0.027 + dy, z)
                        for z, dy in ((-0.005, -0.0045), (-0.0026, -0.0062), (0, -0.0068), (0.0026, -0.0062), (0.005, -0.0045))], 0.0007, '#33292B')
    o.forme(C('dard', None, V(-0.03, 0.021, 0), V(-0.0385, 0.02, 0), 0.0028, 0.0005, couleur='#33292B', maille=0.4), 'net')
    # Comme l'hirondelle : le +x de l'aile va vers l'extérieur, un peu vers l'arrière. (Avant, les deux ailes partaient du même côté.)
    for nom, s in (('aile.g', 1), ('aile.d', -1)):
        o.accroche(nom, [0.002, 0.0385, 0.005 * s], normale=(0, 1, 0), haut=(0.87 * s, 0, 0.5))
    return o


def abeille_aile():
    """Une aile d'abeille, claire et nervurée ; origine à l'épaule, elle s'étend vers +x, un peu relevée. La même sert des deux
    côtés : elle est donc pareille devant et derrière, c'est l'accroche qui la penche vers l'arrière."""
    o = Objet('place_abeille_aile', "Aile d'abeille", image=128, mode='assemble', lisse=True)

    def voile(P):
        a, r = np.arctan2(P[:, 2], P[:, 0]), np.hypot(P[:, 0], P[:, 2])
        nervure = 1 - doux(np.abs(((a + 0.18) / 0.36) % 1 - 0.5) * 0.36 * r, 0.0002, 0.0007)
        return meler(meler(fond(P, '#EAF5FB'), '#B4D3E4', nervure * doux(r, 0.003, 0.008)), '#FFFFFF', 0.6 * doux(r, 0.024, 0.032))
    o.forme(E('aile', None, V(0.0165, 0.0055, 0), V(0.0185, 0.0016, 0.0115), R=Rz(0.3), paint=voile, maille=0.6))
    return o


def affiche():
    """Une affiche de fête collée au mur (un soleil, des fanions, un poisson : aucun mot). Origine au milieu du bord
    du haut (là où elle tient) ; elle pend vers -y, face +z. La farce la décolle du bas et la recolle."""
    o = Objet('place_affiche', 'Affiche', image=128, mode='assemble', lisse=False)
    K = o.couleurs(papier='#F6EBD2', bord='#D9534A', soleil='#F4C542', bleu='#4A86C5', vert='#5E9E4A', rouge='#D9534A')
    L, Hh = 0.19, 0.27

    def dessin(P):
        x, y = P[:, 0], P[:, 1] + 2 * Hh
        col = np.tile(K['papier'], (len(P), 1))
        col[(np.abs(x) > L - 0.02) | (y < 0.02) | (y > 2 * Hh - 0.02)] = K['bord']
        col[np.hypot(x + 0.07, y - 0.4) < 0.055] = K['soleil']
        # les fanions : des triangles sous un fil
        f = ((x + L) / 0.06) % 1
        col[(y < 0.47) & (y > 0.47 - 0.05 * (1 - np.abs(f - 0.5) * 2)) & (np.abs(x) < L - 0.03)] = K['rouge']
        # un poisson bleu qui saute d'une vague verte
        col[np.hypot((x - 0.05) / 1.8, y - 0.2) < 0.04] = K['bleu']
        col[(np.abs(x - 0.13 + (y - 0.2) * 0.0) < 0.03) & (np.abs(y - 0.2) < 0.035 - np.abs(x - 0.13))] = K['bleu']
        col[(y < 0.09 + 0.02 * np.sin(x * 40)) & (y > 0.03)] = K['vert']
        return col
    o.forme(Bo('papier', None, V(0, -Hh, 0.004), V(L, Hh, 0.003), paint=dessin))
    for s in (-1, 1):
        o.forme(E(f'punaise{s}', None, V(s * (L - 0.025), -0.025, 0.009), V(0.008, 0.008, 0.004), couleur=K['rouge'], maille=0.3))
    return o


def volet(couleur):
    """Un volet de l'auberge, à part (sa façade le laisse de côté : facade(volet_mobile=…)) : origine sur la charnière,
    côté fenêtre, au milieu de la hauteur ; ouvert, il s'étend vers +x contre le mur. La farce le ferme d'un coup."""
    o = Objet('place_volet', "Volet de l'auberge", image=64, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(volet=couleur)
    l, hf = 0.26, 0.34
    vv = planches(K['volet'], K['volet'] * 0.75, axe=1, pas=0.07, part=0.18)
    o.forme(Bo('volet', None, V(l / 2, 0, 0), V(l / 2, hf + 0.03, 0.012), paint=lambda P: vv(P)))
    for j, y in enumerate((-hf * 0.6, hf * 0.6)):
        o.forme(Bo(f'penture{j}', None, V(l / 2, y, 0.014), V(l / 2 - 0.02, 0.012, 0.003), couleur='#2B2F36'))
    return o


def linge():
    """Le linge qui sèche sur un fil, entre deux crochets du mur : un drap, une chemise, une chaussette rayée. Origine
    au milieu du fil ; le fil va le long de x, le linge pend vers -y, devant le mur (+z). La farce le gonfle de vent."""
    o = Objet('rue_linge', 'Linge sur un fil', image=128, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(fil='#E8E2D0', drap='#F7F4EC', bleu='#7FB2E0', rouge='#D9534A', blanc='#FFFFFF', pince='#C99466')
    D = 0.55
    o.forme(C('fil', None, V(-D, 0, 0), V(D, 0, 0), 0.004, couleur=K['fil']))
    for s in (-1, 1):
        o.forme(C(f'crochet{s}', None, V(s * D, 0, 0), V(s * D, 0, -0.12), 0.008, couleur='#3D4148'))
    o.forme(Bo('drap', None, V(-0.25, -0.2, 0), V(0.2, 0.2, 0.006), couleur=K['drap']))
    bleu = lambda P: np.where((((P[:, 1]) / 0.05) % 1 < 0.3)[:, None], K['blanc'], K['bleu'])
    o.forme(Bo('chemise', None, V(0.18, -0.15, 0), V(0.1, 0.13, 0.006), paint=bleu))
    for s in (-1, 1):
        o.forme(Bo(f'manche{s}', None, V(0.18 + s * 0.13, -0.07, 0), V(0.035, 0.05, 0.005), R=Rz(s * 0.5), paint=bleu))
    rayee = lambda P: np.where((((P[:, 1]) / 0.03) % 1 < 0.5)[:, None], K['rouge'], K['blanc'])
    o.forme(Bo('chaussette', None, V(0.42, -0.08, 0), V(0.025, 0.07, 0.008), paint=rayee))
    o.forme(Bo('pied', None, V(0.445, -0.15, 0), V(0.045, 0.022, 0.008), paint=rayee))
    for j, x in enumerate((-0.42, -0.08, 0.1, 0.26, 0.42)):
        o.forme(Bo(f'pince{j}', None, V(x, -0.01, 0.006), V(0.006, 0.018, 0.005), couleur=K['pince']))
    return o


def arrosoir():
    """Un arrosoir de zinc vert posé au pied du mur ; le bec regarde +x. Origine au sol, sous le milieu."""
    o = Objet('rue_arrosoir', 'Arrosoir', image=64, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(zinc='#5E9E7A', fonce='#3F7363', pomme='#B8C4C9')
    o.forme(Cy('cuve', None, V(0, 0, 0), V(0, 0.16, 0), 0.075, 0.068, couleur=K['zinc'], cotes=14))
    o.forme(C('bec', None, V(0.05, 0.04, 0), V(0.17, 0.17, 0), 0.012, 0.009, couleur=K['zinc']))
    o.forme(Cy('pomme', None, V(0.165, 0.165, 0), V(0.185, 0.19, 0), 0.016, 0.026, couleur=K['pomme'], cotes=10))
    o.forme(C('anse', None, V(-0.07, 0.14, 0), V(-0.11, 0.22, 0), 0.01, couleur=K['fonce']))
    o.forme(C('anse2', None, V(-0.11, 0.22, 0), V(0.03, 0.2, 0), 0.01, couleur=K['fonce']))
    return o


def nichoir():
    """Un nichoir de bois au toit rouge, accroché au mur ; le trou regarde +z. Origine au trou (la mésange y est
    accrochée, « trou » : sortie, sa tête dépasse du trou). Planche de dos contre le mur, à 0,125 m derrière le trou."""
    o = Objet('rue_nichoir', 'Nichoir', image=64, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(bois='#B5824E', toit='#C0533A', noir='#2B1E16', perchoir='#8C5A2E')
    o.forme(Bo('boite', None, V(0, -0.02, -0.065), V(0.07, 0.1, 0.06), couleur=K['bois']))
    o.forme(Bo('toit', None, V(0, 0.1, -0.05), V(0.09, 0.012, 0.08), R=Rx(-0.25), couleur=K['toit']))
    o.forme(Cy('trou', None, V(0, 0, -0.01), V(0, 0, 0.002), 0.025, couleur=K['noir'], cotes=16))
    o.forme(C('perchoir', None, V(0, -0.05, -0.01), V(0, -0.05, 0.04), 0.006, couleur=K['perchoir']))
    o.accroche('trou', [0, 0, 0.0], normale=(0, 0, 1), haut=(0, 1, 0))
    return o


def mesange():
    """Une mésange bleue qui pointe la tête hors du nichoir : couchée le long de son +y (le nichoir l'accroche le +y vers
    dehors, son -z vers le haut), le bec au bout du +y, la calotte bleue vers -z (le haut, une fois sortie)."""
    o = Objet('rue_mesange', 'Mésange', image=256, voxel=0.0012, tris=1100, mode='fondu', lisse=True)

    def plumage(P):
        x, y, h = np.abs(P[:, 0]), P[:, 1], -P[:, 2]                       # h : la hauteur, une fois sortie
        tete = doux(y, 0.034, 0.038)
        col = meler(fond(P, '#F4D24C'), '#7C9A5C', doux(h, 0.004, 0.012))      # ventre jaune, dos vert-gris
        col = meler(col, '#4C86C8', doux(h, -0.004, 0.0) * doux(x, 0.013, 0.017))      # l'aile bleue, de chaque côté
        masque = fond(P, '#FFFDF4')
        masque = meler(masque, '#3F7FC4', doux(h + 0.12 * (0.06 - y), 0.0125, 0.0145))      # la calotte
        masque = meler(masque, '#27304A', 1 - doux(np.abs(h - 0.0035 - 0.08 * (y - 0.06)), 0.0014, 0.0028))      # le trait de l'œil
        masque = meler(masque, '#27304A', (1 - doux(x, 0.004, 0.0065)) * doux(-h, 0.003, 0.0055))      # la bavette
        masque = meler(masque, '#27304A', 1 - doux(y + 0.25 * h, 0.0375, 0.0405))      # le collier
        return col * (1 - tete[:, None]) + masque * tete[:, None]
    k = dict(paint=plumage)
    o.forme(E('corps', None, V(0, 0.016, 0.003), V(0.0225, 0.032, 0.0215), **k))
    o.forme(E('tete', None, V(0, 0.058, 0), V(0.0235, 0.0235, 0.0225), **k))
    net(o)
    for s in (-1, 1):
        oeil(o, f'oeil{s}', (0.0145 * s, 0.0695, -0.0045), 0.0066, (0.75 * s, 0.75, -0.1), haut=(0, 0, -1))
    o.forme(C('bec_haut', None, V(0, 0.078, -0.0015), V(0, 0.0925, 0.0005), 0.0048, 0.001, couleur='#4A4A5C', maille=0.5), 'net')
    o.forme(C('bec_bas', None, V(0, 0.077, 0.0015), V(0, 0.089, 0.002), 0.0038, 0.0009, couleur='#33333F', maille=0.5), 'net')
    return o

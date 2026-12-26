# Les petites bêtes et les petites choses de la nature qui font une farce quand on les touche (lot F4 du chantier des
# farces, 22/12 : la halte de la rive est, la lisière, l'entrée des grottes, le ponton et la crique). Chacune est un
# objet du décor comme les autres, ajouté sans rien déplacer ; l'animation est commune (src/farces.ts), déclarée dans
# le fichier de décor du lieu (« farces »). Elles sont un peu plus grosses que nature (dessin d'enfant, et on doit les
# voir sur un téléphone) ; rien n'est écrit dessus.
import numpy as np

from fabrique.base import Bo, C, Cy, E, Rx, Ry, Rz, V
from fabrique.ouvrage import Objet


def hirondelle():
    """Une hirondelle posée au bord de son nid : origine sous les pattes, elle regarde +x ; ailes à part (accroches
    « aile.g » et « aile.d », comme le moineau de la place)."""
    o = Objet('nature_hirondelle', 'Hirondelle', image=64, mode='assemble', lisse=True)
    K = o.couleurs(dos='#23324F', ventre='#F3EEE4', gorge='#B8442E', bec='#1E1E24', oeil='#111114', patte='#3B3A48')
    o.forme(E('corps', None, V(0, 0.05, 0), V(0.06, 0.032, 0.03), couleur=K['dos'], maille=0.5))
    o.forme(E('ventre', None, V(0.008, 0.043, 0), V(0.045, 0.024, 0.026), couleur=K['ventre'], maille=0.5))
    o.forme(E('tete', None, V(0.055, 0.075, 0), V(0.026, 0.024, 0.024), couleur=K['dos'], maille=0.5))
    o.forme(E('gorge', None, V(0.072, 0.064, 0), V(0.012, 0.012, 0.016), couleur=K['gorge'], maille=0.3))
    for s in (-1, 1):
        o.forme(E(f'oeil{s}', None, V(0.07, 0.082, 0.017 * s), V(0.005, 0.005, 0.004), couleur=K['oeil'], maille=0.3))
        o.forme(C(f'patte{s}', None, V(0.0, 0.025, 0.01 * s), V(0.004, 0.0, 0.01 * s), 0.003, couleur=K['patte']))
        # la queue fourchue, deux longues pointes
        o.forme(C(f'queue{s}', None, V(-0.05, 0.055, 0.004 * s), V(-0.13, 0.065, 0.022 * s), 0.012, 0.003, couleur=K['dos'], plat=0.3, face=V(0, 1, 0)))
    o.forme(C('bec', None, V(0.078, 0.077, 0), V(0.093, 0.074, 0), 0.006, 0.0015, couleur=K['bec']))
    # L'aile s'étend le long de son +x : l'accroche met ce +x vers l'extérieur (±z de l'oiseau), si bien que l'anim
    # « envoler » (qui tourne les ailes autour de leur z) les fait battre de haut en bas.
    o.accroche('aile.g', [0.0, 0.065, 0.024], normale=(0, 1, 0), haut=(1, 0, 0))
    o.accroche('aile.d', [0.0, 0.065, -0.024], normale=(0, 1, 0), haut=(-1, 0, 0))
    return o


def hirondelle_aile():
    """Une aile d'hirondelle, longue et pointue : origine à l'épaule, elle s'étend vers +x (l'accroche la tourne vers
    l'extérieur), un peu balayée vers l'arrière."""
    o = Objet('nature_hirondelle_aile', "Aile d'hirondelle", image=64, mode='assemble', lisse=True)
    K = o.couleurs(aile='#1E2B45', bout='#121A2C')

    def plumes(P):
        col = np.tile(K['aile'], (len(P), 1))
        col[P[:, 0] > 0.07] = K['bout']
        return col
    o.forme(E('aile', None, V(0.055, 0.0, 0.0), V(0.065, 0.006, 0.026), R=Ry(0.3), paint=plumes, maille=0.4))
    return o


def nid():
    """Un nid d'hirondelles en boulettes de boue, collé sous une poutre : origine au bord du nid (là où l'hirondelle
    se pose) ; le nid pend sous l'origine, ouvert vers le haut, le dos contre -z."""
    o = Objet('nature_nid', "Nid d'hirondelles", image=64, mode='assemble', lisse=False)
    K = o.couleurs(boue='#8C6A48', clair='#A9855E', paille='#D9C08A')

    def boulettes(P):
        col = np.tile(K['boue'], (len(P), 1))
        col[np.sin(P[:, 0] * 160) * np.sin(P[:, 1] * 170) * np.sin(P[:, 2] * 150) > 0.2] = K['clair']
        return col
    o.forme(E('coupe', None, V(0, -0.045, -0.03), V(0.08, 0.06, 0.06), paint=boulettes, maille=0.45))
    o.forme(E('bord', None, V(0, -0.002, -0.01), V(0.07, 0.012, 0.045), couleur=K['clair'], maille=0.35))
    o.forme(E('paille', None, V(0.03, 0.004, 0.02), V(0.03, 0.004, 0.006), R=Ry(0.5), couleur=K['paille'], maille=0.3))
    return o


def coccinelle():
    """Une coccinelle (grosse comme une noix, pour qu'on la voie) : origine sous le ventre, tête vers +x ; ailes
    « g » et « d » à part (les élytres, qui s'ouvrent quand elle s'envole)."""
    o = Objet('nature_coccinelle', 'Coccinelle', image=64, mode='assemble', lisse=True)
    K = o.couleurs(noir='#1C1A1E', blanc='#F3EEE4')
    o.forme(E('ventre', None, V(0, 0.012, 0), V(0.028, 0.01, 0.022), couleur=K['noir'], maille=0.35))
    o.forme(E('tete', None, V(0.03, 0.014, 0), V(0.012, 0.01, 0.013), couleur=K['noir'], maille=0.3))
    for s in (-1, 1):
        o.forme(E(f'tache{s}', None, V(0.038, 0.02, 0.007 * s), V(0.003, 0.003, 0.003), couleur=K['blanc'], maille=0.3))
        o.accroche('aile.g' if s > 0 else 'aile.d', [0.02, 0.018, 0.0], normale=(0, 1, 0), haut=(0, 0, -1))
    return o


def coccinelle_elytre(cote):
    """Un élytre de coccinelle (rouge à points noirs) : origine à la charnière, au milieu du dos devant ; il couvre
    le côté `cote` (g : +z, d : -z) et s'ouvre en tournant autour de x."""
    s = 1 if cote == 'g' else -1
    o = Objet(f'nature_coccinelle_elytre_{cote}', 'Élytre de coccinelle', image=64, mode='assemble', lisse=True)
    K = o.couleurs(rouge='#D8362C', noir='#1C1A1E')

    def points(P):
        col = np.tile(K['rouge'], (len(P), 1))
        for cx, cz in ((-0.012, 0.011), (-0.03, 0.006), (-0.022, 0.017)):
            col[(P[:, 0] - cx) ** 2 + (P[:, 2] - s * cz) ** 2 < 0.0045 ** 2] = K['noir']
        return col
    o.forme(E('elytre', None, V(-0.022, 0.0, 0.011 * s), V(0.027, 0.013, 0.012), paint=points, maille=0.35))
    return o


def herisson():
    """Un hérisson qui trottine au pied du chêne : origine au sol, museau vers +x. La page le fait se mettre en boule
    (anim « rentrer »)."""
    o = Objet('nature_herisson', 'Hérisson', image=128, mode='assemble', lisse=False)
    K = o.couleurs(pique='#6E5638', bout='#D9C7A6', visage='#C9A57A', nez='#1E1A18', oeil='#151214', patte='#8A6A4A')

    def piquants(P):
        col = np.tile(K['pique'], (len(P), 1))
        col[(np.sin(P[:, 0] * 260) * np.sin(P[:, 2] * 240 + P[:, 1] * 200)) > 0.35] = K['bout']
        return col
    o.forme(E('dos', None, V(-0.01, 0.07, 0), V(0.11, 0.07, 0.08), paint=piquants, maille=0.45))
    o.forme(E('visage', None, V(0.085, 0.05, 0), V(0.05, 0.04, 0.042), couleur=K['visage'], maille=0.4))
    o.forme(E('museau', None, V(0.13, 0.044, 0), V(0.025, 0.018, 0.018), couleur=K['visage'], maille=0.3))
    o.forme(E('nez', None, V(0.155, 0.046, 0), V(0.009, 0.008, 0.008), couleur=K['nez'], maille=0.3))
    for s in (-1, 1):
        o.forme(E(f'oeil{s}', None, V(0.115, 0.066, 0.025 * s), V(0.007, 0.008, 0.006), couleur=K['oeil'], maille=0.3))
        o.forme(E(f'oreille{s}', None, V(0.075, 0.085, 0.038 * s), V(0.01, 0.012, 0.006), couleur=K['visage'], maille=0.3))
        for x in (0.06, -0.06):
            o.forme(E(f'patte{s}{x}', None, V(x, 0.012, 0.045 * s), V(0.016, 0.012, 0.013), couleur=K['patte'], maille=0.3))
    return o


def glands():
    """Un petit tas de glands et de feuilles de chêne au pied du grand chêne : origine au sol."""
    o = Objet('nature_glands', 'Glands', image=64, mode='assemble', lisse=False)
    K = o.couleurs(gland='#A8743A', cupule='#6E5232', feuille='#B8893E', feuille2='#8E9A48')
    for i, (x, z) in enumerate(((0, 0), (0.05, 0.03), (-0.04, 0.035), (0.02, -0.045))):
        o.forme(E(f'g{i}', None, V(x, 0.02, z), V(0.02, 0.016, 0.016), R=Ry(i * 1.1), couleur=K['gland'], maille=0.3))
        o.forme(E(f'c{i}', None, V(x - 0.016 * np.cos(i * 1.1), 0.022, z + 0.016 * np.sin(i * 1.1)), V(0.012, 0.016, 0.016), R=Ry(i * 1.1), couleur=K['cupule'], maille=0.3))
    for i in range(5):
        a = i * 1.3
        o.forme(E(f'f{i}', None, V(np.cos(a) * 0.07, 0.004, np.sin(a) * 0.07), V(0.05, 0.003, 0.022), R=Ry(-a), couleur=K['feuille' if i % 2 else 'feuille2'], maille=0.3))
    return o


def gland():
    """Un gland seul (celui qui tombe de l'arbre) : origine sous lui."""
    o = Objet('nature_gland', 'Gland', image=64, mode='assemble', lisse=False)
    K = o.couleurs(gland='#A8743A', cupule='#6E5232')
    o.forme(E('gland', None, V(0, 0.022, 0), V(0.017, 0.022, 0.017), couleur=K['gland'], maille=0.3))
    o.forme(E('cupule', None, V(0, 0.04, 0), V(0.019, 0.011, 0.019), couleur=K['cupule'], maille=0.3))
    o.forme(C('queue', None, V(0, 0.048, 0), V(0.004, 0.062, 0), 0.003, couleur=K['cupule']))
    return o


def champignons(luisant=False):
    """Trois champignons dans la mousse : origine au sol. Ceux de la forêt ont un chapeau brun ou rouge à points ;
    celui des grottes (`luisant`) est pâle, vert d'eau (il luit quand on le touche : la page l'éclaire)."""
    nom = 'nature_champignon_luisant' if luisant else 'nature_champignons'
    o = Objet(nom, 'Champignons luisants' if luisant else 'Champignons', image=64, mode='assemble', lisse=True)
    K = o.couleurs(pied='#EEE6D4', rouge='#C8442E', brun='#9A6A3E', point='#F6F1E6', mousse='#6E8C44', pale='#CFE8D8', pale2='#A9D6C2')
    o.forme(E('mousse', None, V(0, 0.006, 0), V(0.12, 0.012, 0.09), couleur=K['mousse'], maille=0.4))
    for i, (x, z, h, r) in enumerate(((0, 0, 0.1, 0.055), (0.07, 0.04, 0.065, 0.036), (-0.06, 0.035, 0.05, 0.03))):
        o.forme(Cy(f'pied{i}', None, V(x, 0.0, z), V(x, h, z), r * 0.32, r * 0.26, couleur=K['pied']))
        chap = K['pale' if luisant else ('rouge' if i == 0 else 'brun')]
        o.forme(E(f'chapeau{i}', None, V(x, h, z), V(r, r * 0.55, r), couleur=chap if not luisant else K['pale' if i else 'pale2'], maille=0.35))
        if not luisant and i == 0:
            for k in range(6):
                a = k * 1.05
                o.forme(E(f'point{k}', None, V(x + np.cos(a) * r * 0.55, h + r * 0.42, z + np.sin(a) * r * 0.55), V(0.008, 0.004, 0.008), couleur=K['point'], maille=0.3))
    return o


def flaque():
    """Une flaque d'eau claire dans un creux de roche, sous le rebord de la bouche des grottes : origine au sol."""
    o = Objet('nature_flaque', 'Flaque', image=64, mode='assemble', lisse=False)
    K = o.couleurs(eau='#7FB4C8', bord='#8E857A', fonce='#6E665D')
    o.forme(E('eau', None, V(0, 0.006, 0), V(0.22, 0.006, 0.16), couleur=K['eau'], maille=0.4))
    for i in range(9):
        a = i * 2 * np.pi / 9
        o.forme(E(f'caillou{i}', None, V(np.cos(a) * 0.23, 0.015, np.sin(a) * 0.17), V(0.04, 0.025, 0.03), R=Ry(-a), couleur=K['bord' if i % 2 else 'fonce'], maille=0.3))
    return o


def goutte():
    """Une goutte d'eau (celle qui tombe dans la flaque) : origine en son milieu."""
    o = Objet('nature_goutte', "Goutte d'eau", image=32, mode='assemble', lisse=True)
    K = o.couleurs(eau='#D8EEF6')
    o.forme(E('goutte', None, V(0, 0, 0), V(0.012, 0.018, 0.012), couleur=K['eau'], maille=0.3))
    return o


def stalagmites():
    """Trois stalagmites de calcaire, de tailles différentes, contre la paroi de la bouche : origine au sol. Touchées,
    elles sonnent une note (la page)."""
    o = Objet('nature_stalagmites', 'Stalagmites', image=64, mode='assemble', lisse=False)
    K = o.couleurs(calcaire='#D8CDBB', clair='#EDE5D6', pied='#A99E8E')

    def strie(P):
        col = np.tile(K['calcaire'], (len(P), 1))
        col[np.sin(P[:, 1] * 90) > 0.6] = K['clair']
        col[P[:, 1] < 0.03] = K['pied']
        return col
    for i, (x, z, h, r) in enumerate(((0, 0, 0.55, 0.07), (0.13, 0.05, 0.36, 0.05), (-0.11, 0.06, 0.25, 0.045))):
        o.forme(C(f'st{i}', None, V(x, 0.0, z), V(x + 0.01, h, z), r, 0.008, paint=strie))
    return o


def crabe():
    """Un petit crabe rouge sur un rocher de la grève : origine sous lui, il regarde +z (il file dans l'eau devant)."""
    o = Objet('nature_crabe', 'Crabe', image=64, mode='assemble', lisse=True)
    K = o.couleurs(carapace='#D2573A', clair='#E8875E', oeil='#141214', blanc='#F3EEE4')
    o.forme(E('carapace', None, V(0, 0.035, 0), V(0.06, 0.022, 0.045), couleur=K['carapace'], maille=0.4))
    for s in (-1, 1):
        o.forme(C(f'oeiltige{s}', None, V(s * 0.015, 0.05, 0.035), V(s * 0.02, 0.07, 0.04), 0.004, couleur=K['carapace']))
        o.forme(E(f'oeil{s}', None, V(s * 0.02, 0.073, 0.04), V(0.007, 0.007, 0.007), couleur=K['oeil'], maille=0.3))
        o.forme(C(f'bras{s}', None, V(s * 0.045, 0.035, 0.03), V(s * 0.06, 0.04, 0.065), 0.008, couleur=K['clair']))
        o.forme(E(f'pince{s}', None, V(s * 0.06, 0.042, 0.08), V(0.02, 0.014, 0.022), couleur=K['carapace'], maille=0.3))
        for k in range(3):
            o.forme(C(f'patte{s}{k}', None, V(s * 0.05, 0.03, -0.02 + k * 0.02), V(s * 0.09, 0.0, -0.03 + k * 0.025), 0.005, couleur=K['clair']))
    return o


def coquillage():
    """Un gros coquillage ouvert sur le sable (la moitié du bas, une perle de nacre dedans) : origine au sol,
    la charnière en x = -0,06 (accroche « valve »)."""
    o = Objet('nature_coquillage', 'Coquillage', image=64, mode='assemble', lisse=True)
    K = o.couleurs(coque='#F0C8B4', strie='#D99A84', nacre='#F7F1EC', perle='#FFFDF8')

    def stries(P):
        col = np.tile(K['coque'], (len(P), 1))
        a = np.arctan2(P[:, 2], P[:, 0] + 0.06)
        col[np.sin(a * 22) > 0.55] = K['strie']
        return col
    o.forme(E('bas', None, V(0, 0.015, 0), V(0.065, 0.017, 0.06), paint=stries, maille=0.4))
    o.forme(E('nacre', None, V(0.004, 0.026, 0), V(0.05, 0.006, 0.046), couleur=K['nacre'], maille=0.3))
    o.forme(E('perle', None, V(0.01, 0.034, 0), V(0.012, 0.012, 0.012), couleur=K['perle'], maille=0.3))
    o.accroche('valve', [-0.06, 0.028, 0.0], normale=(0, 1, 0), haut=(0, 0, -1))
    return o


def coquillage_valve():
    """La moitié du haut du coquillage : origine à la charnière ; ouverte au repos (dressée vers l'arrière), la page la
    referme en la tournant autour de z."""
    o = Objet('nature_coquillage_valve', 'Valve de coquillage', image=64, mode='assemble', lisse=True)
    K = o.couleurs(coque='#F4D2BE', strie='#D99A84')

    def stries(P):
        col = np.tile(K['coque'], (len(P), 1))
        a = np.arctan2(P[:, 2], P[:, 1])
        col[np.sin(a * 22) > 0.55] = K['strie']
        return col
    # dressée : la coquille monte au-dessus de la charnière, penchée vers l'arrière (-x) de 25°
    o.forme(E('haut', None, V(-0.02, 0.06, 0), V(0.012, 0.062, 0.058), R=Rz(0.35), paint=stries, maille=0.4))
    return o


def algues():
    """Une touffe d'algues dressées (au pied d'un rocher de la grève) : origine au pied ; rubans verts et bruns qui
    montent (la page les fait onduler ; rien d'autre n'est dans l'objet, pour que seule la touffe bouge)."""
    o = Objet('nature_algues', 'Algues', image=64, mode='assemble', lisse=True)
    K = o.couleurs(verte='#4D7B3A', brune='#7A6A2E', claire='#6E9A48', roche='#8E857A')
    o.forme(E('pied', None, V(0, 0.015, 0), V(0.06, 0.02, 0.05), couleur=K['brune'], maille=0.35))
    for i in range(6):
        a = i * 1.05
        x, z = np.cos(a) * 0.04, np.sin(a) * 0.035
        h = 0.26 + 0.08 * (i % 3)
        o.forme(C(f'ruban{i}', None, V(x, 0.02, z), V(x * 2.2 + 0.02 * np.sin(i), h, z * 2.2), 0.02, 0.008, couleur=K[('verte', 'brune', 'claire')[i % 3]], plat=0.25, face=V(np.cos(a), 0, np.sin(a))))
    return o

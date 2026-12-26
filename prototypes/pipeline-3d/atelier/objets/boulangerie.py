# La boulangerie de Rosalie, vue de la rue (lieu de la tournée, tableau T4). Une maison à étage : au
# rez-de-chaussée, une grande vitrine ouverte sur la boutique (on voit le comptoir, les pains sur les
# étagères, les gâteaux en vitrine), la porte vitrée à droite avec sa clochette, à gauche la fenêtre de
# la cuisine et son rebord (une tarte y refroidit ; la lettre du jeu s'y pose : appui « rebord »). Un
# store rayé au-dessus de la vitrine, une enseigne à pictogramme (un pain) qui pend, et un bandeau
# vierge où le jeu écrit le nom (étiquette « enseigne » : rien n'est peint). Places : « rosalie »
# derrière le comptoir, « seuil » devant la porte, « plume » devant la fenêtre.
# Origine au sol, au milieu du pied de la façade ; la façade regarde +z, la boutique est en -z.
import numpy as np

from fabrique.base import Bo, C, Cy, E, T, V, Rx, Ry, Rz
from fabrique.ouvrage import Objet
from objets._quai import bandes, lattes
from objets._toits import toit_deux_pans
from objets._village import repeignable

LX = 1.7                            # demi-largeur de la maison
PROF = 1.7                          # profondeur
RDC, ETAGE = 2.1, 1.35              # hauteur du rez-de-chaussée, de l'étage
EP = 0.08                           # épaisseur des murs
VIT = (-0.62, 0.62, 0.5, 1.68)      # vitrine : x de, x à, y de, y à
PORTE = (0.86, 1.46, 1.78)          # porte : x de, x à, haut
FEN = (-1.5, -0.92, 0.78, 1.42)     # fenêtre de la cuisine : x de, x à, y de, y à
COMPTOIR = (-0.95, 0.85, 0.9)       # z du comptoir, demi-longueur, hauteur


def decrire():
    return maison()


def maison(id='boulangerie', nom='La boulangerie', nuit=False):
    """La maison ; `nuit` (lot TB, la nuit de tempête : boulangerie_nuit.py) : les volets ne sont plus peints mais
    accrochés (accroches volet.*, objets boulangerie_volet*, la page les ouvre, les ferme, les fait claquer), le store
    est roulé, la vitrine fermée de panneaux, la tarte rentrée ; une potence à poulie au-dessus de la fenêtre droite de
    l'étage (on y monte les sacs de farine, accroche « poulie ») et une descente de gouttière à droite."""
    o = Objet(id, nom, image=1024, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(mur='#F2D9A8', crepi='#E5C890', soubassement='#B9876A', pierre='#A7A39A', boiserie='#2F6F6A',
                   boiserie2='#245652', toit='#C0533A', tuile='#943C2A', vitre='#9CC7DA', reflet='#D6ECF4',
                   store='#E0414B', store2='#F7EFE0', bandeau='#F7EFE0', or_='#C8913A', interieur='#F4E6CC',
                   carreau='#E9D5B0', carreau2='#D8BE96', sol='#B07A4F', joint='#7A5230', etagere='#9A6B40',
                   pain='#D9964A', croute='#B8702F', clair='#F0C27A', farine='#F6EEDC', gateau='#F1E4C6',
                   fraise='#D8343C', choco='#6B3E26', tarte='#E3A852', napperon='#FFFFFF', fleur='#E0414B',
                   feuille='#4F8A3C', pot='#C8693F', fer='#3D4148', rideau='#F6EEDC', comptoir='#B5824E')
    y1 = RDC + ETAGE

    # ─── Les murs de façade, autour des ouvertures (le rez-de-chaussée est en morceaux) ───────
    def facade(P):
        col = np.tile(K['mur'], (len(P), 1))
        col[((P[:, 0] * 7 + P[:, 1] * 5) % 1 < 0.04)] = K['crepi']
        col[P[:, 1] < 0.32] = K['soubassement']
        return col
    z = -EP / 2
    morceaux = [
        (-LX, FEN[0], 0, RDC), (FEN[1], VIT[0], 0, RDC), (VIT[1], PORTE[0], 0, RDC), (PORTE[1], LX, 0, RDC),
        (FEN[0], FEN[1], 0, FEN[2]), (FEN[0], FEN[1], FEN[3], RDC), (VIT[0], VIT[1], 0, VIT[2]),
        (VIT[0], VIT[1], VIT[3], RDC), (PORTE[0], PORTE[1], PORTE[2], RDC),
    ]
    for i, (xa, xb, ya, yb) in enumerate(morceaux):
        o.forme(Bo(f'facade{i}', None, V((xa + xb) / 2, (ya + yb) / 2, z), V((xb - xa) / 2, (yb - ya) / 2, EP / 2), paint=facade))
    # L'étage (plein), ses deux fenêtres à volets et jardinières, et le toit.
    def etage(P):
        col = facade(P)
        devant = P[:, 2] > -0.002
        for cx in (-0.85, 0.85):
            u, v = np.abs(P[:, 0] - cx), P[:, 1] - (RDC + 0.68)
            col[devant & (u < 0.3) & (np.abs(v) < 0.36)] = K['boiserie']
            fen = devant & (u < 0.24) & (np.abs(v) < 0.3)
            col[fen] = K['vitre']
            col[fen & ((u < 0.015) | (np.abs(v - 0.05) < 0.015))] = K['store2']
            col[fen & (np.abs(P[:, 0] - cx + 0.1 - (v + 0.3) * 0.4) < 0.03)] = K['reflet']
        return col
    o.forme(Bo('etage', None, V(0, RDC + ETAGE / 2, -PROF / 2), V(LX, ETAGE / 2, PROF / 2), paint=etage))
    for i, cx in enumerate((-0.85, 0.85)):
        for j, s in enumerate((-1, 1)):
            if nuit:
                # Le gond, à 0,30 du milieu de la fenêtre, un peu devant le mur : le volet tourne autour (boulangerie_volet.py).
                o.accroche(f'volet.e{i}{"gd"[j]}', (cx + s * 0.30, RDC + 0.68, 0.03), normale=(0, 1, 0), haut=(0, 0, -1))
                continue
            o.forme(Bo(f'volet{i}{j}', None, V(cx + s * 0.42, RDC + 0.68, 0.015), V(0.12, 0.34, 0.012), paint=lattes(K['boiserie'], K['boiserie2'], 1, 0.06, part=0.15)))
        o.forme(Bo(f'jardiniere{i}', None, V(cx, RDC + 0.3, 0.08), V(0.3, 0.06, 0.07), couleur=K['pot']))
        for k in range(5):
            o.forme(E(f'fleurs{i}{k}', None, V(cx - 0.24 + k * 0.12, RDC + 0.4, 0.08), V(0.07, 0.06, 0.06), couleur=K['fleur'] if k % 2 else K['feuille'], maille=0.35))
    d = PROF / 2 + 0.15

    def toit(P):
        col = np.tile(K['toit'], (len(P), 1))
        col[((P[:, 1] - y1 + np.abs(P[:, 2] + PROF / 2)) / 0.1) % 1 < 0.12] = K['tuile']
        return col
    toit_deux_pans(o, '', V(0, y1, -PROF / 2), LX, PROF / 2, d, tuile=toit, dessous=K['tuile'], pignon=facade, deborde=0.12)
    o.forme(Bo('cheminee', None, V(1.0, y1 + 0.7, -1.1), V(0.12, 0.35, 0.12), couleur=K['soubassement']))
    o.forme(Bo('cheminee_haut', None, V(1.0, y1 + 1.06, -1.1), V(0.15, 0.025, 0.15), couleur=K['fer']))
    o.accroche('cheminee', (1.0, y1 + 1.09, -1.1), normale=(0, 1, 0), haut=(0, 0, -1))       # la fumée : src/fumee.ts
    o.accroche('foyer', (1.0, y1 + 1.09, -1.1), normale=(0, 1, 0), haut=(0, 0, -1))       # celle de tous les jours : src/petites-vies.ts
    # Murs de côté, mur du fond, sol de la boutique, plafond.
    def dedans(P):
        col = np.tile(K['interieur'], (len(P), 1))
        bas = P[:, 1] < 1.0
        u, v = np.floor(P[:, 0] / 0.12) + np.floor(P[:, 1] / 0.12), 0
        col[bas & (u % 2 == 0)] = K['carreau']
        col[bas & (u % 2 == 1)] = K['carreau2']
        return col
    for i, s in enumerate((-1, 1)):
        o.forme(Bo(f'cote{i}', None, V(s * (LX - EP / 2), RDC / 2, -PROF / 2), V(EP / 2, RDC / 2, PROF / 2), paint=dedans))
    o.forme(Bo('fond', None, V(0, RDC / 2, -PROF + EP / 2), V(LX, RDC / 2, EP / 2), paint=dedans))
    o.forme(Bo('sol', None, V(0, 0.01, -PROF / 2), V(LX, 0.01, PROF / 2), paint=lattes(K['sol'], K['joint'], 0, 0.14, part=0.06)))
    # Une cloison entre cuisine (gauche) et boutique : la fenêtre de la cuisine ne montre qu'un rideau.
    o.forme(Bo('cloison', None, V(FEN[1] + 0.12, RDC / 2, -PROF / 2), V(EP / 2, RDC / 2, PROF / 2), couleur=K['interieur']))

    # ─── La vitrine : cadre, petit bois, tablette à gâteaux, appui ──────────────────────────
    vx0, vx1, vy0, vy1 = VIT
    for i, (a, b) in enumerate(((V(vx0, vy0, 0.02), V(vx1, vy0, 0.02)), (V(vx0, vy1, 0.02), V(vx1, vy1, 0.02)),
                                (V(vx0, vy0, 0.02), V(vx0, vy1, 0.02)), (V(vx1, vy0, 0.02), V(vx1, vy1, 0.02)),
                                (V(0, vy0, 0.02), V(0, vy1, 0.02)))):
        o.forme(Bo(f'cadre_vitrine{i}', None, (a + b) / 2, np.maximum(np.abs(b - a) / 2, 0) + V(0.035, 0.035, 0.03), couleur=K['boiserie']))
    o.forme(Bo('appui_vitrine', None, V(0, vy0 - 0.03, 0.08), V((vx1 - vx0) / 2 + 0.08, 0.025, 0.08), couleur=K['pierre']))
    o.forme(Bo('tablette', None, V(0, vy0 + 0.02, -0.18), V((vx1 - vx0) / 2, 0.015, 0.16), couleur=K['etagere']))
    # Sur la tablette : un grand gâteau à étages, des tartes, des croissants, des choux.
    o.forme(Cy('gateau1', None, V(-0.35, vy0 + 0.035, -0.18), V(-0.35, vy0 + 0.12, -0.18), 0.12, couleur=K['gateau'], cotes=16))
    o.forme(Cy('gateau2', None, V(-0.35, vy0 + 0.12, -0.18), V(-0.35, vy0 + 0.19, -0.18), 0.08, couleur=K['choco'], cotes=16))
    for k in range(5):
        a = k / 5 * 2 * np.pi
        o.forme(E(f'fraise{k}', None, V(-0.35 + 0.05 * np.cos(a), vy0 + 0.2, -0.18 + 0.05 * np.sin(a)), V(0.016, 0.018, 0.016), couleur=K['fraise'], maille=0.35))
    for k, x in enumerate((-0.08, 0.32)):
        o.forme(Cy(f'plat{k}', None, V(x, vy0 + 0.035, -0.16), V(x, vy0 + 0.04, -0.16), 0.13, couleur=K['napperon'], cotes=14))
    for k in range(4):
        o.forme(T(f'croissant{k}', None, V(-0.14 + (k % 2) * 0.11, vy0 + 0.06, -0.2 + (k // 2) * 0.09), 0.035, 0.018, R=Ry(k * 0.9), couleur=K['pain'], maille=0.35))
    for k in range(5):
        a = k / 5 * 2 * np.pi
        o.forme(E(f'chou{k}', None, V(0.32 + 0.06 * np.cos(a), vy0 + 0.07, -0.16 + 0.06 * np.sin(a)), V(0.03, 0.026, 0.03), couleur=K['clair'] if k % 2 else K['choco'], maille=0.35))
    o.forme(Cy('tarte_vitrine', None, V(0.5, vy0 + 0.035, -0.24), V(0.5, vy0 + 0.06, -0.24), 0.09, couleur=K['tarte'], cotes=14))

    # ─── La boutique : le comptoir, la caisse, la cloche à biscuits, les étagères à pains ──────
    cz, cl, ch = COMPTOIR
    o.forme(Bo('comptoir', None, V(-0.05, ch / 2, cz), V(cl, ch / 2, 0.16), paint=lattes(K['comptoir'], K['joint'], 0, 0.12, part=0.07)))
    o.forme(Bo('comptoir_dessus', None, V(-0.05, ch + 0.015, cz), V(cl + 0.03, 0.015, 0.19), couleur=K['boiserie']))
    o.forme(Bo('caisse', None, V(0.55, ch + 0.09, cz - 0.03), V(0.11, 0.075, 0.09), couleur=K['or_']))
    o.forme(Bo('caisse_haut', None, V(0.55, ch + 0.2, cz - 0.07), V(0.08, 0.04, 0.02), couleur=K['or_']))
    o.forme(Cy('plateau', None, V(-0.45, ch + 0.03, cz), V(-0.45, ch + 0.04, cz), 0.12, couleur=K['napperon'], cotes=14))
    for k in range(6):
        a = k / 6 * 2 * np.pi
        o.forme(Cy(f'biscuit{k}', None, V(-0.45 + 0.07 * np.cos(a), ch + 0.04, cz + 0.07 * np.sin(a)), V(-0.45 + 0.07 * np.cos(a), ch + 0.055, cz + 0.07 * np.sin(a)), 0.03, couleur=K['clair'], cotes=10))
    o.forme(E('cloche', None, V(-0.45, ch + 0.04, cz), V(0.12, 0.13, 0.12), couleur=K['reflet'], maille=0.4))
    # Les étagères du fond et leurs pains : boules, baguettes couchées, pains longs.
    for r, y in enumerate((0.85, 1.22, 1.59)):
        o.forme(Bo(f'etagere{r}', None, V(-0.05, y, -PROF + 0.2), V(0.95, 0.018, 0.13), couleur=K['etagere']))
        for k in range(7):
            x = -0.85 + k * 0.27
            if r == 0:
                o.forme(E(f'boule{r}{k}', None, V(x, y + 0.07, -PROF + 0.2), V(0.1, 0.07, 0.09), couleur=K['pain'] if k % 2 else K['croute'], maille=0.35))
            elif r == 1:
                o.forme(C(f'baguette{r}{k}', None, V(x - 0.1, y + 0.04, -PROF + 0.16 + 0.02 * (k % 2)), V(x + 0.1, y + 0.04, -PROF + 0.22), 0.025, couleur=K['pain'], maille=0.35))
                o.forme(C(f'baguetteb{r}{k}', None, V(x - 0.1, y + 0.09, -PROF + 0.2), V(x + 0.1, y + 0.09, -PROF + 0.19), 0.025, couleur=K['croute'], maille=0.35))
            else:
                o.forme(E(f'pain{r}{k}', None, V(x, y + 0.06, -PROF + 0.2), V(0.11, 0.055, 0.07), couleur=K['clair'] if k % 2 else K['pain'], maille=0.35))
    # Un panier de baguettes debout, au bout du comptoir.
    o.forme(Cy('panier', None, V(-1.0, 0, -0.95), V(-1.0, 0.42, -0.95), 0.14, 0.17, paint=lattes(K['croute'], K['joint'], 1, 0.06, part=0.2), cotes=12))
    for k in range(5):
        a = k / 5 * 2 * np.pi
        o.forme(C(f'debout{k}', None, V(-1.0 + 0.07 * np.cos(a), 0.2, -0.95 + 0.07 * np.sin(a)), V(-1.0 + 0.1 * np.cos(a), 0.78, -0.95 + 0.1 * np.sin(a)), 0.024, couleur=K['pain'], maille=0.35))
    # Une lampe qui pend au-dessus du comptoir.
    o.forme(Cy('fil', None, V(-0.05, RDC, cz - 0.05), V(-0.05, 1.62, cz - 0.05), 0.006, couleur=K['fer'], cotes=6))
    o.forme(Cy('abat_jour', None, V(-0.05, 1.5, cz - 0.05), V(-0.05, 1.62, cz - 0.05), 0.16, 0.04, couleur=K['boiserie'], cotes=14))

    # ─── La porte vitrée, la marche, la clochette ─────────────────────────────────────────
    px0, px1, ph = PORTE

    def porte(P):
        col = np.tile(K['boiserie'], (len(P), 1))
        u, v = P[:, 0] - (px0 + px1) / 2, P[:, 1]
        devant = P[:, 2] > -0.012
        vitre = devant & (np.abs(u) < 0.2) & (v > 0.85) & (v < ph - 0.15)
        col[vitre] = K['vitre']
        col[vitre & (np.abs(u + 0.06 - (v - 0.85) * 0.25) < 0.025)] = K['reflet']
        col[devant & (np.abs(u) < 0.2) & (np.abs(v - 0.5) < 0.22) & ((np.abs(u) > 0.17) | (np.abs(v - 0.5) > 0.19))] = K['boiserie2']
        return col
    o.forme(Bo('porte', None, V((px0 + px1) / 2, ph / 2, -0.03), V((px1 - px0) / 2, ph / 2, 0.02), paint=porte))
    o.forme(E('poignee', None, V(px0 + 0.08, 0.95, 0.0), V(0.025, 0.025, 0.02), couleur=K['or_'], maille=0.4))
    o.forme(Bo('marche', None, V((px0 + px1) / 2, 0.04, 0.12), V((px1 - px0) / 2 + 0.06, 0.04, 0.12), couleur=K['pierre']))
    o.forme(Cy('potence_cloche', None, V(px1 - 0.05, ph + 0.08, 0.0), V(px1 - 0.05, ph + 0.08, 0.12), 0.008, couleur=K['fer'], cotes=6))
    o.forme(Cy('clochette', None, V(px1 - 0.05, ph - 0.03, 0.12), V(px1 - 0.05, ph + 0.06, 0.12), 0.04, 0.015, couleur=K['or_'], cotes=10))
    # Le cadre de porte.
    for i, (a, b) in enumerate(((V(px0, 0, 0.01), V(px0, ph, 0.01)), (V(px1, 0, 0.01), V(px1, ph, 0.01)), (V(px0, ph, 0.01), V(px1, ph, 0.01)))):
        o.forme(Bo(f'cadre_porte{i}', None, (a + b) / 2, np.abs(b - a) / 2 + V(0.035, 0.035, 0.03), couleur=K['boiserie2']))

    # ─── La fenêtre de la cuisine : rideaux, appui large (le rebord), la tarte qui refroidit ────
    fx0, fx1, fy0, fy1 = FEN
    fc = (fx0 + fx1) / 2

    def fenetre(P):
        col = np.tile(K['vitre'], (len(P), 1))
        u, v = P[:, 0] - fc, P[:, 1] - fy0
        rid = np.abs(u) > (fx1 - fx0) / 2 - 0.09 - 0.25 * np.clip(1 - v / (fy1 - fy0), 0, 1) * 0.3
        col[rid] = K['rideau']
        col[(np.abs(u) < 0.015) | (np.abs(v - (fy1 - fy0) * 0.55) < 0.015)] = K['store2']
        return col
    o.forme(Bo('vitre_cuisine', None, V(fc, (fy0 + fy1) / 2, -0.06), V((fx1 - fx0) / 2, (fy1 - fy0) / 2, 0.01), paint=fenetre))
    for i, (a, b) in enumerate(((V(fx0, fy1, 0.0), V(fx1, fy1, 0.0)), (V(fx0, fy0, 0.0), V(fx0, fy1, 0.0)), (V(fx1, fy0, 0.0), V(fx1, fy1, 0.0)))):
        o.forme(Bo(f'cadre_cuisine{i}', None, (a + b) / 2, np.abs(b - a) / 2 + V(0.03, 0.03, 0.03), couleur=K['boiserie']))
    REBORD = dict(y=fy0, z=0.07, lx=(fx1 - fx0) / 2 + 0.07, lz=0.12)
    o.forme(Bo('rebord', None, V(fc, REBORD['y'] - 0.025, REBORD['z']), V(REBORD['lx'], 0.025, REBORD['lz']), couleur=K['pierre']))
    for i, s in enumerate((-1, 1)):
        o.forme(Bo(f'console{i}', None, V(fc + s * 0.22, REBORD['y'] - 0.09, 0.08), V(0.02, 0.05, 0.08), couleur=K['pierre']))
    # La tarte qui refroidit (à gauche du rebord) ; la lettre du jeu se pose à droite. La nuit : rentrée, et deux volets.
    if nuit:
        for j, x in enumerate((fx0 - 0.03, fx1 + 0.03)):
            o.accroche(f'volet.c{"gd"[j]}', (x, (fy0 + fy1) / 2 + 0.01, 0.03), normale=(0, 1, 0), haut=(0, 0, -1))
    if not nuit:
        o.forme(Cy('tarte', None, V(fc - 0.13, fy0, REBORD['z']), V(fc - 0.13, fy0 + 0.035, REBORD['z']), 0.09, 0.08, couleur=K['tarte'], cotes=14))
    for k in range(4 if not nuit else 0):
        o.forme(Bo(f'croisillon{k}', None, V(fc - 0.13, fy0 + 0.036, REBORD['z']), V(0.075, 0.004, 0.008), R=Ry(k * np.pi / 4), couleur=K['croute']))
    o.appui('rebord', hauteur=fy0, largeur=2 * REBORD['lx'] - 0.05, profondeur=2 * REBORD['lz'] - 0.03, centre=(fc, REBORD['z']))
    o.appui('comptoir', hauteur=ch + 0.03, largeur=2 * cl, profondeur=0.34, centre=(-0.05, cz))

    # ─── Le store rayé, l'enseigne à pictogramme, le bandeau du nom ────────────────────────
    sp = 0.55                                                   # avancée du store
    raye = bandes([K['store'], K['store2']], 0, 0.14, origine=vx0 - 0.1)
    if nuit:
        # Le store roulé contre la façade, la vitrine fermée par ses panneaux de bois et une barre de fer.
        o.forme(Cy('store_roule', None, V(vx0 - 0.12, vy1 + 0.12, 0.09), V(vx1 + 0.12, vy1 + 0.12, 0.09), 0.06, paint=raye, cotes=12))
        o.forme(Bo('panneaux', None, V(0, (vy0 + vy1) / 2, 0.06), V((vx1 - vx0) / 2 + 0.02, (vy1 - vy0) / 2 + 0.02, 0.02), paint=lattes(K['boiserie'], K['boiserie2'], 0, 0.155, part=0.08, origine=vx0)))
        o.forme(Bo('barre', None, V(0, (vy0 + vy1) / 2, 0.09), V((vx1 - vx0) / 2 + 0.1, 0.025, 0.012), couleur=K['fer']))
        for i, x in enumerate((vx0 - 0.08, vx1 + 0.08)):
            o.forme(Bo(f'patte{i}', None, V(x, (vy0 + vy1) / 2, 0.06), V(0.025, 0.05, 0.04), couleur=K['fer']))
        potence(o, K, 0.85, RDC + 1.12)
        # La descente de gouttière, à droite : la page fait couler l'eau à son pied (accroche « gouttiere »).
        gx = LX - 0.09
        o.forme(Cy('descente', None, V(gx, 0.18, 0.07), V(gx, y1 - 0.02, 0.07), 0.035, couleur=K['fer'], cotes=10))
        o.forme(Cy('dauphin', None, V(gx, 0.2, 0.07), V(gx, 0.08, 0.2), 0.035, couleur=K['fer'], cotes=10))
        o.forme(Bo('chene', None, V(0, y1 - 0.02, 0.1), V(LX + 0.1, 0.03, 0.05), couleur=K['fer']))
        o.accroche('gouttiere', (gx, 0.08, 0.22), normale=(0, 1, 0), haut=(0, 0, -1))
    else:
        o.forme(Bo('store', None, V(0, vy1 + 0.1, sp / 2), V((vx1 - vx0) / 2 + 0.12, 0.01, sp / 2 + 0.02), R=Rx(0.42), paint=raye))
    for k in range(10 if not nuit else 0):
        x = vx0 - 0.05 + k * (vx1 - vx0 + 0.1) / 9
        o.forme(Bo(f'feston{k}', None, V(x, vy1 + 0.1 - np.sin(0.42) * sp / 2 - 0.06, sp * np.cos(0.42) + 0.02), V(0.065, 0.05, 0.006), couleur=K['store'] if k % 2 else K['store2']))
    o.forme(Bo('bandeau', None, V(0, RDC - 0.13, 0.02), V(1.05, 0.11, 0.02), couleur=K['bandeau']))
    for i, y in enumerate((RDC - 0.25, RDC - 0.01)):
        o.forme(Bo(f'filet_bandeau{i}', None, V(0, y, 0.035), V(1.08, 0.012, 0.012), couleur=K['or_']))
    o.etiquette('enseigne', [0, RDC - 0.13, 0.042], 1.9, 0.17)
    # L'enseigne qui pend à droite, au-dessus de la porte : un rond où est peint un pain (pictogramme).
    ex = LX - 0.05
    o.forme(Cy('potence', None, V(ex - 0.05, RDC - 0.05, 0.03), V(ex - 0.05, RDC - 0.05, 0.6), 0.015, couleur=K['fer'], cotes=6))

    def picto(P):
        col = np.tile(K['store2'], (len(P), 1))
        u, v = (P[:, 2] - 0.4), P[:, 1] - (RDC - 0.38)
        col[np.hypot(u, v) > 0.17] = K['or_']
        pain = ((u / 0.13) ** 2 + (v / 0.06) ** 2) < 1
        col[pain] = K['pain']
        col[pain & (np.abs(((u + v * 1.2) / 0.06) % 1 - 0.5) < 0.08) & (np.abs(u) < 0.09)] = K['croute']
        return col
    o.forme(Cy('panneau', None, V(ex - 0.06, RDC - 0.38, 0.4), V(ex - 0.04, RDC - 0.38, 0.4), 0.2, couleur=K['or_'], cotes=20, paint=picto))
    for i, dz in enumerate((-0.12, 0.12)):
        o.forme(Cy(f'chainette{i}', None, V(ex - 0.05, RDC - 0.05, 0.4 + dz), V(ex - 0.05, RDC - 0.2, 0.4 + dz * 0.8), 0.004, couleur=K['fer'], cotes=4))

    # ─── Les places ─────────────────────────────────────────────────────────────
    o.place('rosalie', (-0.05, cz - 0.42), 0.0)                 # derrière le comptoir, tournée vers la rue
    o.place('seuil', ((px0 + px1) / 2, 0.5), 0.0, y=0.0)       # devant la porte (elle sort accueillir), au sol
    # Ce qui se touche (navigation et tournée, lot J) : la porte (on entre depuis la place), la fenêtre et son rebord
    # (la lettre de la recette).
    o.zone('porte', ((px0 + px1) / 2, ph / 2, 0.02), ((px1 - px0) / 2 + 0.04, ph / 2, 0.08))
    o.zone('fenetre', (fc, (fy0 + fy1) / 2 - 0.1, REBORD['z'] / 2), ((fx1 - fx0) / 2 + 0.06, (fy1 - fy0) / 2 + 0.12, REBORD['z'] / 2 + 0.08))
    o.place('plume', (fc + 0.05, 0.55), np.pi, y=0.0)          # devant la fenêtre de la cuisine, face au rebord, au sol
    if not nuit:                                                # le jeu « Mirabou en couleurs » la repeint (src/peindre.ts)
        repeignable(o, {'mur': K['mur'], 'volet': K['boiserie'], 'porte': K['boiserie']},
                    [('facade', 'mur'), ('pignon', 'mur'), ('etage', 'mur'), ('etage', 'volet'), ('volet', 'volet'), ('cadre_vitrine', 'volet'),
                     ('cadre_cuisine', 'volet'), ('porte', 'porte'), ('cadre_porte', 'porte')], tol=0.06)
    return o


def potence(o, K, x, y):
    """La potence à poulie au-dessus d'une fenêtre de l'étage (x : son milieu, y : la poutre) : une poutre qui sort
    du mur, son tirant (au-dessus : la fenêtre est dessous), la poulie au bout. La corde, le crochet et le sac qui monte sont à la page, accrochés
    sous la poulie (accroche « poulie »)."""
    L = 0.55
    o.forme(Bo('potence', None, V(x, y, L / 2), V(0.04, 0.045, L / 2), couleur=K['boiserie2']))
    o.forme(C('jambe', None, V(x, y + 0.2, 0.0), V(x, y + 0.02, L * 0.7), 0.018, couleur=K['boiserie2'], maille=0.4))
    for i, s in enumerate((-1, 1)):
        o.forme(Bo(f'chape{i}', None, V(x + s * 0.035, y - 0.08, L - 0.06), V(0.006, 0.07, 0.04), couleur=K['fer']))
    o.forme(Cy('poulie', None, V(x - 0.02, y - 0.1, L - 0.06), V(x + 0.02, y - 0.1, L - 0.06), 0.065, couleur=K['etagere'], cotes=16))
    o.forme(Cy('axe', None, V(x - 0.04, y - 0.1, L - 0.06), V(x + 0.04, y - 0.1, L - 0.06), 0.012, couleur=K['fer'], cotes=8))
    o.accroche('poulie', (x, y - 0.1, L - 0.06 + 0.065), normale=(0, 1, 0), haut=(0, 0, -1))

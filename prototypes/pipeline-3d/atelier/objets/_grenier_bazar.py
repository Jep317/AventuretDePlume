# Le bric-à-brac du grenier du moulin (demande de Jérémie, 21/12 : « dans un grenier normalement, il y a plein de
# choses […] n'oublie pas les animations cliquables juste pour le plaisir »). Repère du grenier (_grenier.py) : origine
# au milieu du plancher, on regarde vers -z, le pignon du fond en z = -DZ ; le toit descend vers ±x.
#
# - grenier_bazar : tout ce qui ne bouge pas, en un seul objet posé en (0, 0) : meule contre le pignon, râtelier à outils,
#   étagère de pots, tamis, sacs entassés, balai, rouleau de corde, cadre au mur, dessins des enfants
#   punaisés, cerf-volant coincé dans la charpente, petite charrette, tambour, balle ;
# - grenier_toile : une toile d'araignée (un quart de rond, dans le plan xy), posée dans les coins de la charpente ;
# - les choses qui font une petite farce quand on les touche (la page les anime : src/grenier-farces.ts) :
#   l'araignée, la chauve-souris (ailes à part), le cheval à bascule, le coffre à jouets (couvercle et diable à part),
#   le sac de farine ouvert, la toupie, la lanterne, les cubes.
# Rien n'est écrit (ni lettre ni mot) : ce sont des jouets et des outils, pas des indices.
import numpy as np

from fabrique.base import Bo, C, Cy, E, Rx, Ry, Rz, T, V, poil_sur, sphere_mesh, unit
from fabrique.ouvrage import Objet
from objets._grenier import DX, DZ, JAMBETTE, PENTE
from objets._quai import douelles
from objets._petites_betes import doux, fond, meler, net, oeil, trait

BAT_OEIL, BAT_ECART, BAT_RAYON = (-0.1115, 0.0235), 0.0115, 0.0072      # la chauve-souris : le centre des yeux (y, z), leur écart, leur rayon

FOND = -DZ + 0.03          # devant le pignon du fond


def Cm(*a, **k):
    """Un boudin peu maillé (les petites choses du bric-à-brac n'ont pas besoin de 400 triangles chacune)."""
    k.setdefault('maille', 0.4)
    return C(*a, **k)


def fil(nom, a, b, r):
    """Un fil (toile d'araignée) : un cylindre à trois pans, le moins de triangles possible."""
    return Cy(nom, None, a, b, r, cotes=3, couleur='#ECEAE4')


def haut_toit(x):
    """La hauteur du toit au-dessus de x (m)."""
    return JAMBETTE + (DX - abs(x)) * PENTE


def toile_de_sac(clair, fonce):
    def f(P):
        col = np.tile(np.asarray(clair, float), (len(P), 1))
        col[(np.sin(P[:, 0] * 260) * np.sin(P[:, 1] * 240) > 0.7)] = np.asarray(fonce, float)
        return col
    return f


def bazar():
    o = Objet('grenier_bazar', 'Le bric-à-brac du grenier', image=1024, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(pierre='#A9A196', pierre2='#8D857A', bois='#8A6640', bois2='#6E5034', clair='#C49A64', fer='#4A4C52',
                   sac='#EFE6D2', sac2='#D8CDB4', toile='#B9A47E', corde='#C8B48A', pot='#C46A3E', pot2='#5E86A8',
                   pot3='#E0C060', papier='#F6F1E4', rouge='#D9534A', jaune='#F2C14E', bleu='#4A86C5', vert='#5E9E4A',
                   farine='#F7F3EA', cadre='#9C6B3A')

    # ── La vieille meule, appuyée contre le pignon du fond (à gauche) ─────────────────────────────────────
    mc = np.array([-0.78, 0.34, FOND + 0.06])

    def meule(P):
        d = np.hypot(P[:, 0] - mc[0], P[:, 1] - mc[1])
        col = np.tile(K['pierre'], (len(P), 1))
        col[np.sin(np.arctan2(P[:, 1] - mc[1], P[:, 0] - mc[0]) * 14) * np.sin(d * 90) > 0.55] = K['pierre2']
        col[d < 0.065] = K['bois2']
        return col
    o.forme(Cy('meule', None, V(mc[0], mc[1] - 0.005, mc[2] - 0.04), V(mc[0], mc[1] + 0.006, mc[2] + 0.05), 0.33, paint=meule, cotes=28))

    # ── Le râtelier à outils, sur le pignon du fond (à droite de la meule) ───────────────────────────────
    rx0, rx1, ry = 0.2, 0.85, 0.92
    o.forme(Bo('ratelier', None, V((rx0 + rx1) / 2, ry, FOND + 0.025), V((rx1 - rx0) / 2, 0.025, 0.02), couleur=K['bois2']))
    for k, x in enumerate(np.linspace(rx0 + 0.06, rx1 - 0.06, 5)):
        o.forme(Cm(f'cheville{k}', None, V(x, ry, FOND + 0.04), V(x, ry + 0.01, FOND + 0.1), 0.008, couleur=K['bois']))
    # une fourche
    x = rx0 + 0.06
    o.forme(Cm('fourche_manche', None, V(x, 0.05, FOND + 0.08), V(x, ry + 0.1, FOND + 0.07), 0.012, couleur=K['clair']))
    o.forme(Bo('fourche_tete', None, V(x, 0.12, FOND + 0.08), V(0.05, 0.01, 0.01), couleur=K['fer']))
    for d in (-0.045, -0.015, 0.015, 0.045):
        o.forme(Cm(f'fourche_dent{d}', None, V(x + d, 0.12, FOND + 0.08), V(x + d, 0.0, FOND + 0.09), 0.004, couleur=K['fer']))
    # une pelle à grain (large, en bois)
    x = rx0 + 0.21
    o.forme(Cm('pelle_manche', None, V(x, 0.3, FOND + 0.08), V(x, ry + 0.12, FOND + 0.07), 0.012, couleur=K['clair']))
    o.forme(Bo('pelle_lame', None, V(x, 0.17, FOND + 0.085), V(0.08, 0.13, 0.008), couleur=K['bois']))
    # un râteau, dents en l'air
    x = rx0 + 0.36
    o.forme(Cm('rateau_manche', None, V(x, 0.02, FOND + 0.08), V(x, ry + 0.25, FOND + 0.07), 0.011, couleur=K['clair']))
    o.forme(Bo('rateau_tete', None, V(x, ry + 0.25, FOND + 0.075), V(0.09, 0.012, 0.012), couleur=K['bois2']))
    for k, d in enumerate(np.linspace(-0.08, 0.08, 7)):
        o.forme(Cm(f'rateau_dent{k}', None, V(x + d, ry + 0.25, FOND + 0.08), V(x + d, ry + 0.3, FOND + 0.08), 0.004, couleur=K['bois2']))
    # une scie et un marteau accrochés aux chevilles
    x = rx0 + 0.5

    def dents(P):
        col = np.tile(np.array([0.72, 0.74, 0.78]), (len(P), 1))
        col[(P[:, 1] < ry - 0.12) & (((P[:, 0] * 120) % 1) < 0.5)] = K['fer']
        return col
    o.forme(Bo('scie_lame', None, V(x, ry - 0.08, FOND + 0.1), V(0.05, 0.06, 0.003), paint=dents))
    o.forme(Bo('scie_poignee', None, V(x, ry - 0.005, FOND + 0.1), V(0.03, 0.02, 0.008), couleur=K['rouge']))
    x = rx1 - 0.06
    o.forme(Cm('marteau_manche', None, V(x, ry - 0.2, FOND + 0.1), V(x, ry, FOND + 0.1), 0.007, couleur=K['clair']))
    o.forme(Bo('marteau_tete', None, V(x, ry - 0.22, FOND + 0.1), V(0.035, 0.015, 0.015), couleur=K['fer']))
    # le tamis rond, pendu au-dessus
    tc = V(0.5, 1.18, FOND + 0.03)

    def grille(P):
        col = np.tile(np.array([0.82, 0.8, 0.74]), (len(P), 1))
        col[(((P[:, 0] * 90) % 1) < 0.25) | (((P[:, 1] * 90) % 1) < 0.25)] = K['fer']
        return col
    o.forme(Cy('tamis_bord', None, tc + V(0, 0, 0.0), tc + V(0, 0, 0.05), 0.13, couleur=K['clair'], cotes=24))
    o.forme(Cy('tamis_fond', None, tc + V(0, 0, 0.051), tc + V(0, 0, 0.055), 0.125, paint=grille, cotes=24))

    # ── L'étagère de pots, sur le pignon du fond (au milieu, derrière la table) ───────────────────────────
    ex, ez = -0.2, FOND + 0.1
    for k, y in enumerate((0.42, 0.72)):
        o.forme(Bo(f'etagere{k}', None, V(ex, y, ez), V(0.24, 0.012, 0.08), couleur=K['bois']))
    for s in (-1, 1):
        o.forme(Bo(f'etagere_montant{s}', None, V(ex + s * 0.235, 0.39, ez), V(0.012, 0.39, 0.08), couleur=K['bois2']))
    pots = ((-0.16, 0.42, 0.04, 0.09, 'pot'), (-0.07, 0.42, 0.035, 0.07, 'pot2'), (0.03, 0.42, 0.05, 0.11, 'pot3'), (0.15, 0.42, 0.03, 0.06, 'pot'),
            (-0.14, 0.72, 0.03, 0.08, 'pot2'), (-0.04, 0.72, 0.045, 0.06, 'pot'), (0.1, 0.72, 0.04, 0.1, 'pot3'))
    for k, (dx, y, r, h, c) in enumerate(pots):
        o.forme(Cy(f'pot{k}', None, V(ex + dx, y + 0.012, ez), V(ex + dx, y + 0.012 + h, ez), r, r * 0.8, couleur=K[c], cotes=14))
        o.forme(Cy(f'pot_couvercle{k}', None, V(ex + dx, y + 0.012 + h, ez), V(ex + dx, y + 0.02 + h, ez), r * 0.85, couleur=K['toile'], cotes=14))
    # en bas, un panier rond
    o.forme(Cy('panier', None, V(ex + 0.05, 0, ez + 0.02), V(ex + 0.05, 0.13, ez + 0.02), 0.12, 0.14,
               paint=douelles(K['toile'], K['bois'], (ex + 0.05, ez + 0.02), n=22), cotes=20))

    # ── Des sacs entassés contre le petit mur de droite (vers l'avant) et au fond à gauche ───────────────
    sacs = ((1.44, 1.05, 0.16, 0.0), (1.5, 0.74, 0.15, 0.3), (1.47, 0.9, 0.43, -0.2),
            (-1.3, -1.55, 0.16, 0.2), (-1.02, -1.75, 0.16, -0.4), (-1.2, -1.68, 0.45, 0.1))
    for k, (x, z, y, a) in enumerate(sacs):
        o.forme(E(f'sac{k}', None, V(x, y, z), V(0.16, 0.15, 0.13), R=Ry(a), paint=toile_de_sac(K['sac'] if k % 2 else K['sac2'], K['toile']), maille=0.35))
        o.forme(E(f'sac_noeud{k}', None, V(x, y + 0.15, z), V(0.04, 0.03, 0.035), couleur=K['corde'], maille=0.3))

    # ── Un balai appuyé au petit mur de gauche ─────────────────────────────────────────────────────────
    o.forme(Cm('balai_manche', None, V(-1.45, 0.04, 1.05), V(-1.25, 0.62, 1.0), 0.01, couleur=K['clair']))
    o.forme(E('balai_paille', None, V(-1.47, 0.07, 1.06), V(0.06, 0.09, 0.03), R=Rz(0.33), couleur=K['jaune'], maille=0.3))

    # ── Un rouleau de corde, une petite charrette, un tambour, une balle (vers l'avant, à gauche et à droite) ──
    for k in range(4):
        o.forme(T(f'corde{k}', None, V(1.25, 0.015 + k * 0.024, 0.3), 0.08 - k * 0.006, 0.012, couleur=K['corde'], maille=0.5))
    # la petite charrette en bois des enfants (couchée sur le côté du mur droit, devant)
    cx, cz = 0.98, -1.38
    o.forme(Bo('charrette_caisse', None, V(cx, 0.1, cz), V(0.12, 0.05, 0.08), couleur=K['rouge']))
    for s in (-1, 1):
        o.forme(Cy(f'charrette_roue{s}', None, V(cx, 0.06, cz + s * 0.085), V(cx, 0.06, cz + s * 0.1), 0.055, couleur=K['jaune'], cotes=14))
    o.forme(Cm('charrette_timon', None, V(cx + 0.12, 0.1, cz), V(cx + 0.3, 0.02, cz), 0.007, couleur=K['bois']))
    # le tambour, et ses deux baguettes
    tx, tz = -1.25, -1.15
    o.forme(Cy('tambour', None, V(tx, 0.0, tz), V(tx, 0.12, tz), 0.09, paint=lambda P: np.where(((np.arctan2(P[:, 2] - tz, P[:, 0] - tx) * 4) % 1.0 < 0.5)[:, None] & (P[:, 1] > 0.01)[:, None] & (P[:, 1] < 0.11)[:, None], K['bleu'], K['rouge']), cotes=18))
    o.forme(Cy('tambour_peau', None, V(tx, 0.12, tz), V(tx, 0.125, tz), 0.088, couleur=K['papier'], cotes=18))
    for k, d in enumerate((-0.03, 0.03)):
        o.forme(Cm(f'baguette{k}', None, V(tx + 0.04, 0.13, tz + d), V(tx + 0.2, 0.01, tz + d * 2), 0.006, couleur=K['clair']))
    o.forme(E('balle', None, V(0.98, 0.05, 0.98), V(0.05, 0.05, 0.05), paint=lambda P: np.where((np.abs(P[:, 1] - 0.05) < 0.012)[:, None], K['papier'], K['bleu']), maille=0.4))

    # ── Au mur (petit mur de droite) : les dessins des enfants punaisés ; au fond : un vieux cadre ──────────
    dessins = (('rouge', 'soleil'), ('vert', 'arbre'), ('bleu', 'vague'), ('jaune', 'maison'), ('rouge', 'fleur'))
    for k, (c, motif) in enumerate(dessins):
        z = -0.55 + k * 0.28
        y = 0.17 + 0.02 * (k % 2)
        a = 0.08 * (1 if k % 2 else -1)

        def dessin(P, c=c, motif=motif, z=z, y=y):
            col = np.tile(K['papier'], (len(P), 1))
            u, v = (P[:, 2] - z) / 0.07, (P[:, 1] - y) / 0.09
            if motif == 'soleil':
                col[np.hypot(u, v - 0.2) < 0.35] = K['jaune']
                col[(np.abs(np.hypot(u, v - 0.2) - 0.55) < 0.06) & (np.sin(np.arctan2(v - 0.2, u) * 8) > 0.3)] = K['jaune']
            elif motif == 'arbre':
                col[np.hypot(u, v - 0.3) < 0.45] = K['vert']
                col[(np.abs(u) < 0.1) & (v < -0.1)] = K['bois']
            elif motif == 'vague':
                col[v < -0.2 + 0.15 * np.sin(u * 7)] = K['bleu']
            elif motif == 'maison':
                col[(np.abs(u) < 0.45) & (v < 0.05) & (v > -0.6)] = K['rouge']
                col[(v >= 0.05) & (v < 0.55 - np.abs(u))] = K['bois']
            else:
                col[np.hypot(u, v - 0.25) < 0.22] = K['rouge']
                col[(np.abs(u) < 0.05) & (v < 0.05)] = K['vert']
            col[np.hypot(u, v - 0.85) < 0.08] = K['rouge']        # la punaise
            return col
        o.forme(Bo(f'dessin{k}', None, V(DX - 0.005, y, z), V(0.002, 0.09, 0.07), R=Rx(a), paint=dessin))
    # le vieux cadre (un paysage : la rivière et le moulin, peints, sans un mot), posé contre le fond, à droite
    fx, fy = 1.15, 0.3

    def tableau(P):
        u, v = (P[:, 0] - fx) / 0.16, (P[:, 1] - fy) / 0.12
        col = np.tile(K['cadre'], (len(P), 1))
        dedans = (np.abs(u) < 0.85) & (np.abs(v) < 0.8)
        col[dedans] = np.array([0.74, 0.86, 0.93])
        col[dedans & (v < 0.1 + 0.2 * np.sin(u * 3))] = K['vert']
        col[dedans & (np.abs(u + 0.1 * v - 0.2) < 0.12) & (v < 0.0)] = np.array([0.45, 0.62, 0.78])
        col[dedans & (np.abs(u + 0.45) < 0.15) & (v > -0.1) & (v < 0.35)] = np.array([0.85, 0.8, 0.7])
        return col
    o.forme(Bo('cadre_mur', None, V(fx, fy, FOND + 0.04), V(0.16, 0.12, 0.012), R=Rx(-0.18), paint=tableau))

    # ── Le cerf-volant coincé dans la charpente (contre le toit, à droite, vers le fond) ──────────────────
    kc = V(0.72, 1.02, -1.05)

    def losange(P):
        u, v = (P[:, 0] - kc[0]), (P[:, 1] - kc[1])
        col = np.tile(K['rouge'], (len(P), 1))
        col[(u > 0) ^ (v > 0)] = K['jaune']
        return col
    o.forme(Bo('cerf_volant', None, kc, V(0.08, 0.1, 0.004), R=Ry(-0.9) @ Rz(0.4), paint=losange))
    for k in range(5):
        a, b = kc + V(-0.02 * k, -0.09 - 0.06 * k, 0.03 * k), kc + V(-0.02 * (k + 1), -0.09 - 0.06 * (k + 1), 0.03 * (k + 1))
        o.forme(Cm(f'queue{k}', None, a, b, 0.003, couleur=K['corde']))
        o.forme(Bo(f'noeud{k}', None, b, V(0.015, 0.008, 0.003), couleur=K['bleu'] if k % 2 else K['rouge']))

    # ── De la farine tombée par terre près des sacs, et des traînées de poussière ─────────────────────────
    for k, (x, z, r) in enumerate(((1.15, 0.78, 0.12), (-1.0, -1.45, 0.1), (1.18, -0.3, 0.09))):
        o.forme(Cy(f'farine{k}', None, V(x, 0.0, z), V(x, 0.004, z), r, couleur=K['farine'], cotes=16))
    return o


def toile(ident='grenier_toile', a0=0.06, a1=np.pi / 2 - 0.06, R0=0.26, n=6):
    """Une toile d'araignée en éventail dans le plan xy (x vers la droite, y vers le haut), pointe à l'origine, de l'angle
    a0 à a1 : grenier_toile (un quart, vers le haut et la droite : coin du sol et d'un mur, dessus d'un entrait),
    grenier_toile_toit (le coin du petit mur et du toit, sur le pignon), grenier_toile_faite (sous le faîtage)."""
    o = Objet(ident, "Toile d'araignée", image=64, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(fil='#ECEAE4')
    angs = np.linspace(a0, a1, n)
    for k, a in enumerate(angs):
        o.forme(fil(f'rayon{k}', V(0, 0, 0), V(R0 * np.cos(a), R0 * np.sin(a), 0), 0.0018))
    for j, f in enumerate((0.23, 0.42, 0.62, 0.81)):
        r = R0 * f
        for k in range(n - 1):
            a, b = angs[k], angs[k + 1]
            rr = r * (1 + 0.04 * np.sin(j * 3 + k))
            o.forme(fil(f'tour{j}_{k}', V(rr * np.cos(a), rr * np.sin(a), 0), V(rr * np.cos(b), rr * np.sin(b), 0), 0.0015))
    return o


def araignee():
    """L'araignée, pendue à son fil (le fil est tiré par la page) : origine en haut du corps, là où le fil tient."""
    o = Objet('grenier_araignee', 'Araignée', image=64, mode='assemble', lisse=False)
    K = o.couleurs(corps='#3A2E2A', ventre='#5A463C', oeil='#FFFFFF')
    o.forme(E('ventre', None, V(0, -0.03, 0.008), V(0.022, 0.026, 0.02), couleur=K['ventre'], maille=0.4))
    o.forme(E('tete', None, V(0, -0.05, -0.018), V(0.014, 0.013, 0.013), couleur=K['corps'], maille=0.3))
    for s in (-1, 1):
        o.forme(E(f'oeil{s}', None, V(s * 0.006, -0.046, -0.03), V(0.004, 0.004, 0.003), couleur=K['oeil'], maille=0.3))
        for k in range(4):
            z = -0.016 + k * 0.01
            o.forme(Cm(f'patte{s}{k}', None, V(s * 0.012, -0.045, z), V(s * 0.04, -0.035 + 0.008 * (k % 2), z + (k - 1.5) * 0.012), 0.0025, couleur=K['corps'], maille=0.3))
            o.forme(Cm(f'pied{s}{k}', None, V(s * 0.04, -0.035 + 0.008 * (k % 2), z + (k - 1.5) * 0.012), V(s * 0.05, -0.07, z + (k - 1.5) * 0.016), 0.002, couleur=K['corps'], maille=0.3))
    o.zone('araignee', [0, -0.045, 0], [0.06, 0.05, 0.05])
    return o


def chauve_souris():
    """La chauve-souris qui dort, tête en bas, pendue sous la panne faîtière : origine aux pieds (en haut). Ses paupières
    sont à part (accroche « paupieres ») : elle ouvre de grands yeux quand on la touche (src/farces.ts)."""
    o = Objet('grenier_chauve_souris', 'Chauve-souris', image=256, voxel=0.0015, tris=1500, mode='fondu', lisse=True)

    def pelage(P):
        x, h, z = np.abs(P[:, 0]), -P[:, 1], P[:, 2]                          # h : de haut en bas
        col = meler(fond(P, '#6E5566'), '#5A4456', doux(-z, 0.0, 0.02))
        col = poil_sur(col, P, pas=0.0016, force=0.18, axe=(0, 1, 0))
        col = meler(col, '#B99AA2', (1 - doux(np.hypot(x / 0.017, (h - 0.066) / 0.028), 0.75, 1.1)) * doux(z, 0.008, 0.016))      # le poitrail
        col = meler(col, '#C9A6A6', (1 - doux(np.hypot(x / 0.0135, (h - 0.1225) / 0.0095), 0.8, 1.1)) * doux(z, 0.02, 0.026))      # le museau
        col = meler(col, '#E58F8F', 0.55 * (1 - doux(np.hypot(x - 0.0175, h - 0.1195), 0.001, 0.0045)) * doux(z, 0.012, 0.018))
        t = (h - 0.134) / 0.03                                               # le dedans des oreilles
        return meler(col, '#D99AA0', (1 - doux(np.abs(x - 0.0165 - 0.009 * t) - 0.0062 * (1 - t), -0.001, 0.0012)) * doux(h, 0.137, 0.141) * doux(z, 0.002, 0.004))
    k = dict(paint=pelage)
    o.forme(E('corps', None, V(0, -0.06, 0), V(0.0275, 0.044, 0.0245), **k))
    o.forme(E('tete', None, V(0, -0.115, 0.005), V(0.0265, 0.0235, 0.0235), **k))
    o.forme(E('museau', None, V(0, -0.122, 0.0245), V(0.0115, 0.008, 0.0085), **k))
    for s in (-1, 1):
        o.forme(C(f'oreille{s}', None, V(s * 0.0155, -0.13, 0.002), V(s * 0.0255, -0.161, 0.0), 0.0125, 0.003, plat=0.4, face=V(0, 0, 1), **k))
    net(o)
    for s in (-1, 1):
        oeil(o, f'oeil{s}', (s * BAT_ECART, *BAT_OEIL), BAT_RAYON, (0.28 * s, 0, 1), iris='#5A3A22', clair='#B07A3A')
        o.forme(C(f'patte{s}', None, V(s * 0.008, -0.022, 0), V(s * 0.0065, -0.002, 0), 0.0028, couleur='#3B3038', maille=0.4), 'net')
        for i in (-1, 0, 1):                                                  # les griffes, refermées sur la poutre
            o.forme(C(f'griffe{s}{i}', None, V(s * 0.0065 + i * 0.0022, -0.003, 0), V(s * 0.0065 + i * 0.003, 0.001, 0.005), 0.0013, 0.0008, couleur='#3B3038', maille=0.35), 'net')
        o.accroche(f'aile{"_g" if s < 0 else "_d"}', (s * 0.022, -0.035, 0.0), normale=(0, 1, 0), haut=(0, 0, -1))
        trait(o, f'sourire{s}', ((0, -0.1255, 0.0325), (s * 0.003, -0.1268, 0.0316), (s * 0.006, -0.1255, 0.0302)), 0.0007, '#3B2830')
    o.forme(E('nez', None, V(0, -0.1195, 0.0335), V(0.0036, 0.0026, 0.0026), couleur='#3B2830', maille=0.45), 'net')
    o.accroche('paupieres', (0, *BAT_OEIL), normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('chauve_souris', [0, -0.08, 0], [0.07, 0.08, 0.05])
    return o


def chauve_souris_paupieres():
    """Ses deux paupières : origine au milieu des yeux, elles tournent ensemble autour de x. Fabriquées fermées (elle dort) ;
    la page les ouvre vers le bas, le haut de sa tête (elle est pendue)."""
    o = Objet('grenier_chauve_souris_paupieres', 'Paupières de la chauve-souris', image=64, mode='assemble', lisse=True)
    r = BAT_RAYON * 1.06
    v, f = sphere_mesh(20, 8, upto=1.75)
    v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], axis=1) * r                       # la calotte regarde +z
    for s in (-1, 1):
        def peint(P, s=s):
            x, y = P[:, 0] / r - BAT_ECART * s / r, P[:, 1] / r
            return meler(fond(P, '#7E6374'), '#2E2028', 1 - doux(np.abs(y - 0.3 + 0.45 * (x - 0.15 * s) ** 2), 0.05, 0.11))
        o.forme(E(f'pivot{s}', None, V(BAT_ECART * s, 0, 0), V(0.002, 0.002, 0.002), couleur='#7E6374', maille=0.3))      # caché dans l'œil
        o.coque(f'paupiere{s}', None, v + V(BAT_ECART * s, 0, 0), f, peint)
    return o


def aile(cote):
    """Une aile de chauve-souris, repliée le long du corps au repos (la page l'ouvre en la tournant autour de y) :
    origine à l'épaule ; l'aile s'étend vers -y (le bas du corps pendu) et un peu vers l'extérieur (x du côté)."""
    s = -1 if cote == 'g' else 1
    o = Objet(f'grenier_chauve_souris_aile_{cote}', 'Aile de chauve-souris', image=128, voxel=0.0012, tris=500, mode='fondu', lisse=True)
    bouts = ((0.004, -0.088, 0.014), (0.022, -0.082, 0.012), (0.037, -0.064, 0.006))      # trois doigts en éventail

    def peau(P):
        d = np.min([np.linalg.norm(np.cross(P - V(0, 0, 0.006), unit(V(s * x, y, z) - V(0, 0, 0.006))), axis=1) for x, y, z in bouts], axis=0)
        return meler(fond(P, '#5A4456'), '#8C6A7C', 0.6 * doux(d, 0.001, 0.007))
    for i, (x, y, z) in enumerate(bouts):
        o.forme(C(f'membrane{i}', None, V(s * 0.004, -0.008, 0.006), V(s * x * 0.86, y * 0.86, z), 0.009, 0.0105, plat=0.22, face=V(-0.3 * s, 0, 1), paint=peau))
    for i in (0, 1):                                                         # la peau tendue entre deux doigts, en feston
        x, y, z = (np.array(bouts[i]) + np.array(bouts[i + 1])) / 2 * 0.8
        o.forme(C(f'voile{i}', None, V(s * 0.004, -0.008, 0.006), V(s * x, y, z + 0.001), 0.009, 0.0125, plat=0.16, face=V(-0.3 * s, 0, 1), paint=peau))
    net(o)
    for i, (x, y, z) in enumerate(bouts):
        o.forme(C(f'doigt{i}', None, V(0, 0, 0.004), V(s * x, y, z + 0.0008), 0.0021, 0.001, couleur='#3B3038', maille=0.4), 'net')
    return o


def cheval():
    """Le cheval à bascule des enfants : la tête vers +z, les patins en arc (centre de l'arc à RAYON au-dessus du sol)."""
    o = Objet('grenier_cheval', 'Cheval à bascule', image=128, mode='assemble', lisse=False)
    K = o.couleurs(robe='#F2E6D0', tache='#8A5A3A', criniere='#6E4426', selle='#D9534A', patin='#B5824E', oeil='#2B1E16', rene='#4A86C5')
    RAYON, L = 0.35, 0.24
    # les patins : un arc de petites planches
    for s in (-1, 1):
        for k in range(9):
            a0, a1 = -0.6 + k * 1.2 / 9, -0.6 + (k + 1) * 1.2 / 9
            p0 = V(s * 0.08, RAYON - RAYON * np.cos(a0), RAYON * np.sin(a0))
            p1 = V(s * 0.08, RAYON - RAYON * np.cos(a1), RAYON * np.sin(a1))
            o.forme(Cm(f'patin{s}{k}', None, p0, p1, 0.012, couleur=K['patin']))
        for z in (-0.12, 0.12):
            o.forme(Cm(f'pied{s}{z}', None, V(s * 0.08, RAYON - RAYON * np.cos(np.arcsin(z / RAYON)) + 0.01, z), V(s * 0.035, 0.17, z * 0.8), 0.012, couleur=K['robe']))

    def robe(P):
        col = np.tile(K['robe'], (len(P), 1))
        col[np.sin(P[:, 0] * 70 + 1) * np.sin(P[:, 2] * 50) > 0.6] = K['tache']
        return col
    o.forme(E('corps', None, V(0, 0.21, 0), V(0.06, 0.055, 0.13), paint=robe, maille=0.4))
    o.forme(Cm('cou', None, V(0, 0.23, 0.09), V(0, 0.33, 0.15), 0.035, couleur=K['robe']))
    o.forme(E('tete', None, V(0, 0.35, 0.19), V(0.03, 0.035, 0.055), R=Rx(0.5), couleur=K['robe'], maille=0.4))
    for s in (-1, 1):
        o.forme(E(f'oeil{s}', None, V(s * 0.026, 0.37, 0.19), V(0.007, 0.008, 0.006), couleur=K['oeil'], maille=0.3))
        o.forme(E(f'oreille{s}', None, V(s * 0.015, 0.395, 0.165), V(0.008, 0.018, 0.006), couleur=K['robe'], maille=0.3))
    o.forme(E('criniere', None, V(0, 0.32, 0.11), V(0.015, 0.06, 0.035), R=Rx(0.6), couleur=K['criniere'], maille=0.3))
    o.forme(Cm('queue', None, V(0, 0.22, -0.12), V(0, 0.16, -0.2), 0.014, couleur=K['criniere']))
    o.forme(E('selle', None, V(0, 0.262, -0.01), V(0.062, 0.012, 0.05), couleur=K['selle'], maille=0.3))
    o.forme(T('rene', None, V(0, 0.33, 0.17), 0.04, 0.004, R=Rz(np.pi / 2) @ Rx(0.6), couleur=K['rene'], maille=0.5))
    o.forme(Cm('poignee', None, V(-0.05, 0.33, 0.13), V(0.05, 0.33, 0.13), 0.006, couleur=K['patin']))
    o.info['rayon'] = RAYON
    o.zone('cheval', [0, 0.2, 0], [0.1, 0.2, 0.25])
    return o


def coffre():
    """Le coffre à jouets (ouvert par la page) : couvercle accroché à « charniere » (bord arrière, -z), diable
    accroché à « dedans » (le fond)."""
    o = Objet('grenier_coffre', 'Coffre à jouets', image=128, mode='assemble', lisse=False)
    K = o.couleurs(bois='#4A86C5', bois2='#3A6C9E', bord='#F2C14E', fond='#2E3A48')
    LX, LZ, H = 0.2, 0.13, 0.18
    for s in (-1, 1):
        o.forme(Bo(f'face{s}', None, V(0, H / 2, s * (LZ - 0.01)), V(LX, H / 2, 0.01), couleur=K['bois']))
        o.forme(Bo(f'cote{s}', None, V(s * (LX - 0.01), H / 2, 0), V(0.01, H / 2, LZ), couleur=K['bois2']))
    o.forme(Bo('fond', None, V(0, 0.01, 0), V(LX, 0.01, LZ), couleur=K['fond']))
    for s in (-1, 1):
        o.forme(Bo(f'bord{s}', None, V(0, H - 0.01, s * (LZ + 0.002)), V(LX + 0.004, 0.012, 0.004), couleur=K['bord']))
    o.accroche('charniere', (0, H, -LZ), normale=(0, 1, 0), haut=(0, 0, -1))
    o.accroche('dedans', (0, 0.02, 0), normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('coffre', [0, 0.12, 0], [0.22, 0.13, 0.15])
    return o


def couvercle():
    o = Objet('grenier_coffre_couvercle', 'Couvercle du coffre', image=64, mode='assemble', lisse=False)
    K = o.couleurs(bois='#5A96D5', bord='#F2C14E', etoile='#FFFFFF')

    def etoiles(P):
        col = np.tile(K['bois'], (len(P), 1))
        for cx, cz in ((-0.1, 0.13), (0.0, 0.09), (0.11, 0.15)):
            d = np.hypot(P[:, 0] - cx, P[:, 2] - cz)
            a = np.arctan2(P[:, 2] - cz, P[:, 0] - cx)
            col[(d < 0.018 + 0.012 * np.cos(a * 5)) & (P[:, 1] > 0.015)] = K['bord']
        return col
    o.forme(Bo('couvercle', None, V(0, 0.012, 0.13), V(0.21, 0.012, 0.135), paint=etoiles))
    return o


def diable():
    """Le diable à ressort (un clown sur un ressort) : origine au fond du coffre ; la page l'étire en y."""
    o = Objet('grenier_diable', 'Diable à ressort', image=64, mode='assemble', lisse=False)
    K = o.couleurs(ressort='#B8BCC4', visage='#F7E2C8', nez='#E0414B', chapeau='#5E9E4A', pompon='#F2C14E', oeil='#2B1E16', col='#FFFFFF')
    for k in range(7):
        o.forme(T(f'spire{k}', None, V(0, 0.015 + k * 0.022, 0), 0.03, 0.005, couleur=K['ressort'], maille=0.5))
    o.forme(T('collerette', None, V(0, 0.17, 0), 0.04, 0.012, couleur=K['col'], maille=0.5))
    o.forme(E('tete', None, V(0, 0.21, 0), V(0.045, 0.045, 0.042), couleur=K['visage'], maille=0.4))
    o.forme(E('nez', None, V(0, 0.205, 0.045), V(0.012, 0.012, 0.012), couleur=K['nez'], maille=0.3))
    for s in (-1, 1):
        o.forme(E(f'oeil{s}', None, V(s * 0.016, 0.225, 0.038), V(0.006, 0.008, 0.004), couleur=K['oeil'], maille=0.3))
    o.forme(Cm('sourire', None, V(-0.018, 0.19, 0.037), V(0.018, 0.19, 0.037), 0.003, couleur=K['nez']))
    o.forme(Cy('chapeau', None, V(0, 0.245, 0), V(0, 0.31, 0), 0.04, 0.004, couleur=K['chapeau'], cotes=14))
    o.forme(E('pompon', None, V(0, 0.315, 0), V(0.012, 0.012, 0.012), couleur=K['pompon'], maille=0.3))
    return o


def sac_ouvert():
    """Un sac de farine ouvert, le haut roulé : la page en fait sortir un nuage de farine."""
    o = Objet('grenier_sac', 'Sac de farine ouvert', image=128, mode='assemble', lisse=False)
    K = o.couleurs(sac='#EDE3CC', trame='#C9B996', farine='#FBF8F0', bord='#D8CDB4')
    o.forme(E('sac', None, V(0, 0.15, 0), V(0.15, 0.16, 0.13), paint=toile_de_sac(K['sac'], K['trame']), maille=0.6))
    for s in (-1, 1):
        o.forme(E(f'pli{s}', None, V(s * 0.1, 0.25, 0.02), V(0.05, 0.05, 0.08), R=Rz(s * 0.5), couleur=K['sac'], maille=0.35))
    o.forme(T('bord', None, V(0, 0.28, 0), 0.1, 0.025, couleur=K['bord'], maille=0.5))
    o.forme(E('farine', None, V(0, 0.285, 0), V(0.095, 0.03, 0.095), couleur=K['farine'], maille=0.4))
    o.accroche('bouche', (0, 0.3, 0), normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('sac', [0, 0.16, 0], [0.17, 0.17, 0.15])
    return o


def toupie():
    """Une toupie en bois peinte, posée sur sa pointe (origine à la pointe) ; la page la couche quand elle dort."""
    o = Objet('grenier_toupie', 'Toupie', image=64, mode='assemble', lisse=False)
    K = o.couleurs(a='#D9534A', b='#F2C14E', c='#4A86C5', bois='#B5824E')

    def bandes(P):
        col = np.tile(K['a'], (len(P), 1))
        col[((P[:, 1] * 40) % 3) > 1] = K['b']
        col[((P[:, 1] * 40) % 3) > 2] = K['c']
        return col
    o.forme(Cy('bas', None, V(0, 0.0, 0), V(0, 0.05, 0), 0.004, 0.05, paint=bandes, cotes=18))
    o.forme(Cy('haut', None, V(0, 0.05, 0), V(0, 0.07, 0), 0.05, 0.03, paint=bandes, cotes=18))
    o.forme(Cy('tige', None, V(0, 0.07, 0), V(0, 0.11, 0), 0.008, couleur=K['bois'], cotes=8))
    o.zone('toupie', [0, 0.05, 0], [0.07, 0.07, 0.07])
    return o


def lanterne():
    """Une vieille lanterne pendue à une chaînette (origine au crochet, en haut) : la page la balance."""
    o = Objet('grenier_lanterne', 'Lanterne', image=64, mode='assemble', lisse=False)
    K = o.couleurs(fer='#3D4148', vitre='#F6D98A', bougie='#FFF4DA')
    for k in range(4):
        o.forme(T(f'maillon{k}', None, V(0, -0.02 - k * 0.03, 0), 0.01, 0.0025, R=Rx(np.pi / 2) if k % 2 else Rz(np.pi / 2), couleur=K['fer'], maille=0.5))
    y = -0.2
    o.forme(Cy('toit', None, V(0, y + 0.06, 0), V(0, y + 0.1, 0), 0.05, 0.01, couleur=K['fer'], cotes=6))
    o.forme(Cy('vitre', None, V(0, y - 0.05, 0), V(0, y + 0.06, 0), 0.042, couleur=K['vitre'], cotes=6))
    for k in range(6):
        a = k * np.pi / 3
        o.forme(Cm(f'barre{k}', None, V(0.043 * np.cos(a), y - 0.05, 0.043 * np.sin(a)), V(0.043 * np.cos(a), y + 0.06, 0.043 * np.sin(a)), 0.003, couleur=K['fer']))
    o.forme(Cy('socle', None, V(0, y - 0.07, 0), V(0, y - 0.05, 0), 0.05, couleur=K['fer'], cotes=6))
    o.forme(Cy('bougie', None, V(0, y - 0.05, 0), V(0, y + 0.0, 0), 0.012, couleur=K['bougie'], cotes=8))
    o.zone('lanterne', [0, -0.15, 0], [0.06, 0.15, 0.06])
    return o


def cube():
    """Un cube de bois des enfants : chaque face d'une couleur (sans lettre). Origine au milieu du dessous."""
    o = Objet('grenier_cube', 'Cube de bois', image=64, mode='assemble', lisse=False)
    K = o.couleurs(r='#D9534A', j='#F2C14E', b='#4A86C5', v='#5E9E4A', o='#E8893A', m='#9C6BC4')
    A = 0.035

    def faces(P):
        q = P - np.array([0, A, 0])
        i = np.argmax(np.abs(q), axis=1)
        s = np.sign(q[np.arange(len(q)), i]) > 0
        cols = [K['r'], K['j'], K['b'], K['v'], K['o'], K['m']]
        col = np.array([cols[2 * a + int(b)] for a, b in zip(i, s)])
        bord = np.sort(np.abs(q), axis=1)[:, 1] > A * 0.82
        col[bord] = col[bord] * 0.8
        return col
    o.forme(Bo('cube', None, V(0, A, 0), V(A, A, A), paint=faces))
    return o

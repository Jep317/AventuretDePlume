# La forêt des Murmures (lot MF) : la cabane des écureuils (Noisette et Moka), vue AU LOIN, dans un grand arbre de
# l'autre côté du ravin. Un tronc très haut, une plate-forme ronde de planches à mi-hauteur (5 m) avec sa
# barrière, une petite cabane de planches (toit pointu, porte ronde, fenêtre), une échelle de corde qui pend
# jusqu'au sol, et le houppier au-dessus. États (posés par la page, objet murmures_cabane_vie accroché sur
# « vie ») : vide, ou habitée (linge, panier, pot de fleurs, lumière à la fenêtre). Places « noisette » et « moka »
# sur la plate-forme. Origine au pied du tronc.
import numpy as np

from fabrique.base import Bo, C, Cy, E, V, Ry
from fabrique.matieres import bois, hexton, planche
from fabrique.ouvrage import Objet
from objets.village_arbre import faire

YP = 5.0                    # le dessus de la plate-forme
RP = 1.6                    # son rayon


def decrire():
    o = Objet('murmures_cabane', 'La cabane des écureuils, dans son arbre', image=512, mode='assemble', lisse=False)
    o.decor()
    faire(o, h=8.4, r=3.0, tronc=hexton('bois', 1.6), feuilles=(hexton('feuillage', 1.0), hexton('feuillage', 1.6), hexton('feuillage', 0.7)), graine=23,
          branches=((2.1, 8.2, 0.6), (-2.0, 8.5, -0.7), (0.4, 8.8, 2.0)))
    K = o.couleurs(toit=hexton('toit', 1.4), noir='#2A221B', vitre='#3A4650', corde=hexton('planche', 2.4), racine=hexton('bois', 1.2))
    for i in range(5):
        a = i * 2 * np.pi / 5 + 0.4
        o.forme(C(f'racine{i}', None, V(0.1 * np.cos(a), 0.45, 0.1 * np.sin(a)), V(1.2 * np.cos(a), -0.05, 1.2 * np.sin(a)), 0.2, 0.05, couleur=K['racine'], maille=0.4))
    # la plate-forme : un plancher rond sur des jambes de force, une barrière de piquets
    o.forme(Cy('plancher', None, V(0, YP - 0.12, 0), V(0, YP, 0), RP, paint=planche(axe=(1, 0, 0)), cotes=16))
    for i in range(4):
        a = i * np.pi / 2 + np.pi / 4
        o.forme(C(f'jambe{i}', None, V(0.2 * np.cos(a), YP - 1.3, 0.2 * np.sin(a)), V(RP * 0.85 * np.cos(a), YP - 0.1, RP * 0.85 * np.sin(a)), 0.06, paint=bois(axe=(0, 1, 0)), maille=0.4))
    for i in range(14):
        a = i * 2 * np.pi / 14
        if abs(a - np.pi / 2) < 0.3:
            continue                        # l'ouverture de l'échelle, devant (+z)
        o.forme(Cy(f'piquet{i}', None, V(RP * 0.95 * np.cos(a), YP, RP * 0.95 * np.sin(a)), V(RP * 0.95 * np.cos(a), YP + 0.5, RP * 0.95 * np.sin(a)), 0.03, couleur=K['corde'], cotes=5))
    for i in range(13):
        a0, a1 = i * 2 * np.pi / 14, (i + 1) * 2 * np.pi / 14
        if abs(a0 - np.pi / 2) < 0.3 or abs(a1 - np.pi / 2) < 0.3:
            continue
        o.forme(C(f'lisse{i}', None, V(RP * 0.95 * np.cos(a0), YP + 0.48, RP * 0.95 * np.sin(a0)), V(RP * 0.95 * np.cos(a1), YP + 0.48, RP * 0.95 * np.sin(a1)), 0.025, couleur=K['corde'], maille=0.4))
    # la cabane, collée au tronc côté -x, sa porte tournée vers +z (vers le sentier)
    cx, cz = -0.75, 0.15
    o.forme(Bo('cabane', None, V(cx, YP + 0.55, cz), V(0.55, 0.55, 0.5), paint=planche(axe=(0, 1, 0))))
    o.forme(C('toit', None, V(cx, YP + 1.1, cz), V(cx, YP + 1.85, cz), 0.82, 0.04, couleur=K['toit'], maille=0.5))
    o.forme(E('porte', None, V(cx + 0.1, YP + 0.45, cz + 0.505), V(0.2, 0.3, 0.02), couleur=K['noir'], maille=0.3))
    o.forme(E('fenetre', None, V(cx - 0.56, YP + 0.7, cz), V(0.02, 0.15, 0.15), couleur=K['vitre'], maille=0.3))
    # l'échelle de corde qui pend devant jusqu'au sol
    for s in (-1, 1):
        o.forme(C(f'montant{s}', None, V(s * 0.2, YP, RP * 0.98), V(s * 0.2, 0.15, RP * 0.98 + 0.25), 0.018, couleur=K['corde'], maille=0.5))
    for i in range(12):
        y = 0.45 + i * (YP - 0.6) / 11
        z = RP * 0.98 + 0.25 * (1 - y / YP)
        o.forme(C(f'barreau{i}', None, V(-0.2, y, z), V(0.2, y, z), 0.022, paint=bois(axe=(1, 0, 0)), maille=0.4))
    o.accroche('vie', (0, YP, 0), normale=(0, 1, 0), haut=(0, 0, -1))
    o.place('noisette', (0.55, 0.7), lacet=0.2)
    o.place('moka', (-0.1, 0.95), lacet=-0.2)
    o.zone('cabane', (cx, YP + 0.8, cz), (1.0, 1.2, 1.0))
    return o

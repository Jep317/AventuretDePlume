# Le bateau des loutres (Ondine et Perle) : un petit bateau de pêche à pont plat, avec une cabine, un
# mât, une bouée, et à l'arrière une barre (la barre franche du gouvernail) que tient la barreuse. Il accoste au quai à l'arrivée de Plume (moment « arrivee ») et sert de navette
# vers la plage est (port.ponton). Aucun nom n'est peint sur la coque.
# Repère : x l'axe du bateau (la proue vers +x), z vers le spectateur ; l'origine est à la hauteur du
# dessus du quai (comme tout meuble posé), la ligne de flottaison est au niveau de l'eau du quai (EAU) :
# on le place `en` un point de l'eau, le long du bord.
# Taille (21/12, avec Ondine) : agrandi d'environ moitié pour porter une loutre debout à la barre et Plume
# sur le pont avant (il paraissait petit à côté de Plume). Le pont reste 10 cm sous le quai.
import numpy as np

from fabrique.base import Bo, C, E, T, V, Rx, Ry
from fabrique.ouvrage import Objet
from objets.quai import EAU

ARRIERE, AVANT = -1.12, 0.9        # la poupe, et où commence la pointe de la proue
LONG, LARGE = (AVANT - ARRIERE) / 2, 0.42   # demi-longueur de la coque droite, demi-largeur
MILIEU = (AVANT + ARRIERE) / 2
PONT = EAU + 0.22                   # le dessus du pont (sous le quai : Plume saute en montant)
# La place de la barreuse (repère du bateau) : debout à l'arrière, côté spectateur, tournée vers la proue
# et un peu vers nous ; sa main gauche tombe sur la poignée de la barre (mesuré sur Ondine, main au repos
# avancée de 6 cm et levée de 5 cm). Pour une autre barreuse, recalculer la poignée depuis sa main.
BARREUR = dict(en=[-0.82, 0.2], lacet=1.2, main='L')
POIGNEE = (-0.575, 0.354, 0.038)    # le centre de la poignée : x, hauteur au-dessus du pont, z
GOUVERNAIL = (ARRIERE + 0.03, 0.12, 0.0)   # la tête du gouvernail, d'où part la barre


def decrire():
    o = Objet('bateau_loutres', 'Bateau des loutres', image=512, mode='assemble', lisse=False)
    K = o.couleurs(coque='#3F8F8C', liseret='#F3EEDC', fond='#B8473A', pont='#C79B68', latte='#8E6A42',
                   cabine='#F1E4C6', toit='#C0533A', hublot='#5E8FB0', cadre='#6B4B30', mat='#8E6A42',
                   fanion='#F2C443', bouee='#E4E0D6', rouge='#D04A3A', corde='#D8BE86', fer='#3D4148')
    haut = PONT - EAU

    def coque(P):
        col = np.tile(K['coque'], (len(P), 1))
        y = P[:, 1] - EAU
        col[np.abs(y - haut + 0.035) < 0.012] = K['liseret']
        col[y < 0.02] = K['fond']
        dessus = P[:, 1] > PONT - 0.002
        col[dessus] = K['pont']
        col[dessus & (((P[:, 2] + LARGE) / 0.09) % 1 < 0.08)] = K['latte']
        return col
    cy = EAU + haut / 2 - 0.08                     # la coque descend sous l'eau, où on ne la voit pas
    hy = haut / 2 + 0.08
    o.forme(Bo('coque', None, V(MILIEU, cy, 0), V(LONG, hy, LARGE), paint=coque, proxy='meuble', partie='meuble'))
    # La proue : la même coque tournée d'un quart de tour fait la pointe.
    d = LARGE / np.sqrt(2)
    o.forme(Bo('proue', None, V(AVANT, cy, 0), V(d, hy, d), R=Ry(np.pi / 4), paint=coque, proxy='meuble', partie='meuble'))
    # Le plat-bord, une latte en haut de chaque côté et à l'arrière.
    for i, s in enumerate((1, -1)):
        o.forme(Bo(f'bord{i}', None, V(MILIEU, PONT + 0.025, s * (LARGE - 0.012)), V(LONG, 0.025, 0.012), couleur=K['liseret'], proxy='meuble', partie='meuble'))
    o.forme(Bo('arriere', None, V(ARRIERE + 0.012, PONT + 0.025, 0), V(0.012, 0.025, LARGE), couleur=K['liseret'], proxy='meuble', partie='meuble'))

    # La cabine, vers l'arrière, avec deux hublots de chaque côté et une porte à l'avant.
    cx, cl, ch, cp = -0.2, 0.22, 0.25, 0.27

    def cabine(P):
        col = np.tile(K['cabine'], (len(P), 1))
        y = P[:, 1] - (PONT + ch)
        cote = np.abs(np.abs(P[:, 2]) - cp) < 0.002
        for hx in (cx - 0.1, cx + 0.08):
            r = np.hypot(P[:, 0] - hx, y)
            col[cote & (r < 0.06)] = K['cadre']
            col[cote & (r < 0.046)] = K['hublot']
        avant = P[:, 0] > cx + cl - 0.002
        porte = avant & (np.abs(P[:, 2]) < 0.07) & (P[:, 1] < PONT + 2 * ch - 0.05)
        col[porte] = K['cadre']
        return col
    o.forme(Bo('cabine', None, V(cx, PONT + ch, 0), V(cl, ch, cp), paint=cabine, proxy='meuble', partie='meuble'))
    o.forme(Bo('toit', None, V(cx - 0.01, PONT + 2 * ch + 0.02, 0), V(cl + 0.04, 0.02, cp + 0.04), couleur=K['toit'], proxy='meuble', partie='meuble'))
    # La bouée, accrochée au flanc de la cabine qui regarde le spectateur.
    def bouee(P):
        a = np.arctan2(P[:, 1] - (PONT + ch), P[:, 0] - cx)
        col = np.tile(K['bouee'], (len(P), 1))
        col[((a / (np.pi / 2)) % 1) < 0.5] = K['rouge']
        return col
    o.forme(T('bouee', None, V(cx, PONT + ch, cp + 0.025), 0.075, 0.022, R=Rx(np.pi / 2), paint=bouee))
    # Le mât, à l'avant de la cabine, et son fanion.
    mx = 0.16
    o.forme(C('mat', None, V(mx, PONT, 0), V(mx, PONT + 1.15, 0), 0.022, couleur=K['mat'], proxy='meuble', partie='meuble'))
    o.forme(Bo('fanion', None, V(mx - 0.11, PONT + 1.07, 0), V(0.09, 0.055, 0.003), couleur=K['fanion']))
    # La barre : du gouvernail, à la poupe, elle monte vers l'avant jusqu'à une poignée ronde que la main
    # prend par-dessus (prise `paume`). Elle est fixe : la barreuse garde la main dessus en parlant.
    g = V(GOUVERNAIL[0], PONT + GOUVERNAIL[1], GOUVERNAIL[2])
    pg = V(POIGNEE[0], PONT + POIGNEE[1], POIGNEE[2])
    o.forme(Bo('safran', None, V(ARRIERE - 0.015, PONT + 0.04, 0), V(0.02, 0.1, 0.012), couleur=K['cadre']))
    o.forme(C('meche', None, V(GOUVERNAIL[0], PONT, 0), g, 0.02, couleur=K['cadre'], proxy='meuble', partie='meuble'))
    o.forme(C('barre', None, g, pg, 0.016, couleur=K['mat'], proxy='meuble', partie='meuble'))
    o.forme(E('poignee', None, pg, V(0.024, 0.024, 0.024), couleur=K['cadre'], proxy='meuble', partie='meuble'))
    o.prise('barre', 'paume', rayon=0.024, centre=[float(x) for x in pg])
    o.place('barreur', **BARREUR)
    # Le taquet de la proue, où l'amarre est tournée ; l'amarre se prend là (geste « larguer l'amarre »).
    tx = AVANT + 0.2
    o.forme(Bo('taquet', None, V(tx, PONT + 0.02, 0), V(0.035, 0.012, 0.012), couleur=K['fer']))
    o.forme(T('amarre', None, V(tx, PONT + 0.018, 0), 0.03, 0.009, paint=lambda P: np.tile(K['corde'], (len(P), 1))))
    o.prise('amarre', 'pince', centre=[tx, PONT + 0.025, 0], axe=[0, 1, 0], epaisseur=0.018, profondeur=0.02, approche=[0, 1, 0])
    # Le pont, où l'on monte et descend (assez bas sous le quai pour que Plume y saute).
    o.appui('pont', hauteur=PONT, largeur=0.7, profondeur=2 * LARGE - 0.08, centre=(0.5, 0))
    return o

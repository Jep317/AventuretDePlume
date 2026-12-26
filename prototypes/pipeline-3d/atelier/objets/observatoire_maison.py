# La maison basse de l'observatoire (lot MO), accolée à l'ouest de la tour (comme vue de la halte) : la chambre du
# professeur Anatole. Murs blancs sur un soubassement de pierre, toit de tuiles. Une grande fenêtre basse au sud (+z),
# volets ouverts, sans vitre : on voit dedans le lit (observatoire_lit, posé par le décor) ; sur le rebord de pierre,
# le réveil (accroche « reveil »). La porte est à l'ouest. Le dedans est creux (plancher, murs, plafond) : la page y
# met une lumière douce (le jour) puis chaude (le soir). Zone « fenetre ». Origine : au sol, au milieu de la maison.
import numpy as np

from fabrique.base import Bo, Cy, E, V, Rx
from fabrique.matieres import nappe, pierre, planche, ton
from fabrique.ouvrage import Objet

LX, LZ = 1.45, 1.15        # demi-côtés au sol
H = 2.0                    # le haut des murs
EP = 0.12                  # l'épaisseur des murs
FX = 0.2                   # le milieu de la fenêtre (x)
FL, FB, FH = 0.42, 0.52, 1.18   # demi-largeur, bas (le rebord), haut de la fenêtre


def decrire():
    o = Objet('observatoire_maison', 'La maison du professeur', image=1024, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(blanc='#ECE8DE', dedans='#E3D2B0', volet='#5F8A6E', cadre='#F3EEE2', fer='#3D4148', lampe='#F3D98A')
    sb = pierre(0.3)
    o.forme(Bo('soubassement', None, V(0, 0.12, 0), V(LX + 0.05, 0.22, LZ + 0.05), paint=sb))
    # Les murs : nord, est (contre la tour), ouest (la porte), et le sud en quatre morceaux autour de la fenêtre.
    o.forme(Bo('mur_n', None, V(0, H / 2, -LZ + EP / 2), V(LX, H / 2, EP / 2), couleur=K['blanc']))
    o.forme(Bo('mur_e', None, V(LX - EP / 2, H / 2, 0), V(EP / 2, H / 2, LZ), couleur=K['blanc']))
    o.forme(Bo('mur_o1', None, V(-LX + EP / 2, H / 2, -0.6), V(EP / 2, H / 2, LZ - 0.55), couleur=K['blanc']))
    o.forme(Bo('mur_o2', None, V(-LX + EP / 2, (H + 1.55) / 2, 0.55), V(EP / 2, (H - 1.55) / 2, 0.6), couleur=K['blanc']))
    o.forme(Bo('mur_o3', None, V(-LX + EP / 2, H / 2, 0.98), V(EP / 2, H / 2, 0.17), couleur=K['blanc']))
    zs = LZ - EP / 2
    o.forme(Bo('mur_s_g', None, V((-LX + FX - FL) / 2, H / 2, zs), V((FX - FL + LX) / 2, H / 2, EP / 2), couleur=K['blanc']))
    o.forme(Bo('mur_s_d', None, V((LX + FX + FL) / 2, H / 2, zs), V((LX - FX - FL) / 2, H / 2, EP / 2), couleur=K['blanc']))
    o.forme(Bo('mur_s_b', None, V(FX, FB / 2, zs), V(FL, FB / 2, EP / 2), couleur=K['blanc']))
    o.forme(Bo('mur_s_h', None, V(FX, (FH + H) / 2, zs), V(FL, (H - FH) / 2, EP / 2), couleur=K['blanc']))
    # Le dedans : plancher, murs chauds, plafond (on les voit par la fenêtre).
    o.forme(Bo('plancher', None, V(0, 0.33, 0), V(LX - EP, 0.02, LZ - EP), paint=planche((1, 0, 0))))
    for nom, c, r in (('d_n', (0, H / 2, -LZ + EP + 0.005), (LX - EP, H / 2, 0.004)), ('d_e', (LX - EP - 0.005, H / 2, 0), (0.004, H / 2, LZ - EP)),
                      ('d_o', (-LX + EP + 0.005, H / 2, 0), (0.004, H / 2, LZ - EP))):
        o.forme(Bo(nom, None, V(*c), V(*r), couleur=K['dedans']))
    o.forme(Bo('plafond', None, V(0, H - 0.02, 0), V(LX - EP, 0.02, LZ - EP), paint=planche((1, 0, 0))))
    # Une étagère de livres et une lampe au mur du fond (on les devine par la fenêtre).
    o.forme(Bo('etagere', None, V(0.75, 1.35, -LZ + EP + 0.1), V(0.45, 0.02, 0.09), paint=planche((1, 0, 0))))
    g = np.random.default_rng(5)
    x = 0.36
    for i in range(9):
        w = g.uniform(0.025, 0.045)
        h = g.uniform(0.13, 0.2)
        o.forme(Bo(f'livre{i}', None, V(x + w, 1.37 + h / 2, -LZ + EP + 0.1), V(w * 0.9, h / 2, 0.07), couleur=['#8C3B32', '#3F6A8A', '#C59A3E', '#4E7A4A', '#7A5A3A'][i % 5]))
        x += 2 * w
    o.forme(E('lampe', None, V(-0.6, 1.55, -LZ + EP + 0.1), V(0.08, 0.1, 0.08), couleur=K['lampe'], maille=0.4))
    # La fenêtre : un cadre clair, deux volets ouverts contre le mur, un rebord de pierre qui avance.
    zf = LZ + 0.005
    for s in (-1, 1):
        o.forme(Bo(f'cadre_v{s}', None, V(FX + s * (FL + 0.03), (FB + FH) / 2, zf), V(0.035, (FH - FB) / 2 + 0.03, 0.02), couleur=K['cadre']))
        o.forme(Bo(f'volet{s}', None, V(FX + s * (FL + 0.08 + FL / 2 + 0.02), (FB + FH) / 2, zf + 0.02), V(FL / 2 + 0.02, (FH - FB) / 2 + 0.02, 0.018), couleur=K['volet']))
    o.forme(Bo('cadre_h', None, V(FX, FH + 0.03, zf), V(FL + 0.06, 0.035, 0.02), couleur=K['cadre']))
    o.forme(Bo('rebord', None, V(FX, FB - 0.02, LZ + 0.06), V(FL + 0.1, 0.03, 0.16), paint=pierre(0.15)))
    o.accroche('reveil', [FX + 0.22, FB + 0.01, LZ + 0.1], normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('fenetre', [FX, (FB + FH) / 2, LZ], [FL, (FH - FB) / 2, 0.2])
    # Le toit de tuiles (faîtage le long de x) et une cheminée.
    tuiles = nappe('toit', 1.2, 2.2, 0.5)
    for i, s in enumerate((-1, 1)):
        o.forme(Bo(f'toit{i}', None, V(0, H + 0.3, s * 0.62), V(LX + 0.18, 0.05, 0.78), R=Rx(s * 0.5), paint=tuiles))
    o.forme(Bo('pignon_o', None, V(-LX + EP / 2, H + 0.18, 0), V(EP / 2, 0.2, LZ * 0.55), couleur=K['blanc']))
    o.forme(Bo('cheminee', None, V(-0.8, H + 0.75, -0.45), V(0.14, 0.4, 0.14), paint=sb))
    o.accroche('foyer', (-0.8, H + 1.16, -0.45), normale=(0, 1, 0), haut=(0, 0, -1))       # la fumée : src/petites-vies.ts
    # La porte, à l'ouest.
    o.forme(Bo('porte', None, V(-LX - 0.005, 0.95, 0.55), V(0.02, 0.6, 0.36), paint=planche((0, 1, 0))))
    o.forme(E('poignee', None, V(-LX - 0.03, 0.95, 0.3), V(0.015, 0.015, 0.015), couleur=K['fer'], maille=0.3))
    return o

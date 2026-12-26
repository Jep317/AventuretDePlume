# Le moulin d'Augustin (lot PC, rive ouest) : maison de meunier en pierre, au bord de la rivière, la façade
# vers l'aval (+z), la roue à aubes contre son mur est, dans l'eau (moulin_roue, à part : elle tourne).
# Enseigne à pictogramme de roue (aucun texte). Origine au pied du milieu de la façade.
import numpy as np

from fabrique.base import Bo, Cy, Prisme, V, Rz
from fabrique.ouvrage import Objet
from objets._village import facade
from objets.pont import pierres
from objets.riviere_berges import FOND

LX, LZ, H = 1.5, 1.3, 2.6
ROUE = (LX + 1.3, -0.55, -LZ)       # le moyeu de la roue, repère du moulin (contre le soubassement, côté rivière)
MUR = LX + 1.05
# La fenêtre du grenier (lot T1 du pont en trois voies, 21/12) : une lucarne dans le toit, au-dessus de la porte, d'où
# Lola se penche (« Viens voir ce qu'on a trouvé au grenier ! ») ; une petite lueur violette au fond (la page la pose).
# Ses deux battants sont à part (moulin_lucarne_battant), la page les ouvre. Le plancher du grenier est en haut des murs.
LUC_X = -0.5                         # le milieu de la lucarne (au-dessus de la porte)
LUC_L, LUC_BAS, LUC_HAUT = 0.22, H + 0.36, H + 0.86   # demi-largeur de l'ouverture, appui, haut de l'ouverture
LUC_Z = 0.03                          # le nu de la façade de la lucarne (au-dessus de la corniche)
LUC_P = 0.62                          # sa profondeur (jusqu'où elle entre dans le toit)                      # le soubassement de pierre descend dans la rivière jusqu'ici


def decrire():
    o = Objet('moulin', 'Le moulin', image=1024, mode='assemble', lisse=False)
    o.decor()
    i = facade(o, 0, 0.0, lx=LX, lz=LZ, h=H, mur='#E6DCC8', pierre='#B5AC9C', toit='#8E5A3C', toit2='#6E4430',
               porte='#7A5232', volet='#7A5232', porte_x=-0.5, fenetres=((0.65, 0), (0.65, 1)),
               enseigne=(-1, 'roue', '#F4E7C8', '#7A5232'), fleurs=('#F4C542',), socle=0.6,
               # le toit est ouvert sous la lucarne : par la fenêtre on voit le grenier sombre, pas les tuiles (Jérémie, 23/12)
               trou_toit=(LUC_X - LUC_L - 0.045, LUC_X + LUC_L + 0.045, LUC_Z - LUC_P + 0.01, LUC_Z - 0.03))
    K = o.couleurs(bois='#6E4B2F', fer='#3D4148', sac='#EFE6D2')
    # Le soubassement : un mur de pierre qui prolonge le moulin jusque dans la rivière ; l'axe de la roue en sort.
    o.forme(Bo('soubassement', None, V((LX - 0.1 + MUR) / 2, (FOND + 0.05) / 2, -LZ), V((MUR - LX + 0.1) / 2, (0.05 - FOND) / 2, LZ + 0.05),
               paint=pierres(o.couleurs(pierre='#B9AE9A')['pierre'], o.couleurs(joint='#857B6C')['joint'], o.couleurs(mousse='#6F8A55')['mousse'])))
    o.forme(Bo('margelle', None, V((LX - 0.1 + MUR) / 2, 0.07, -LZ), V((MUR - LX + 0.1) / 2 + 0.04, 0.04, LZ + 0.09), couleur='#C9BFAD'))
    o.forme(Cy('axe', None, V(MUR - 0.05, ROUE[1], ROUE[2]), V(ROUE[0] + 0.3, ROUE[1], ROUE[2]), 0.06, couleur=K['fer'], cotes=10))
    o.forme(Bo('palier', None, V(MUR + 0.06, ROUE[1], ROUE[2]), V(0.06, 0.16, 0.16), couleur=K['bois']))
    # des sacs de farine contre la façade
    for k, (x, z) in enumerate(((0.95, 0.25), (1.2, 0.3), (1.07, 0.32))):
        o.forme(Bo(f'sac{k}', None, V(x, 0.16 + (0.26 if k == 2 else 0), z), V(0.12, 0.15, 0.1), couleur=K['sac']))
    lucarne(o, K)
    o.zone('porte', i['porte']['centre'], i['porte']['demi'])
    o.place('seuil', i['porte']['seuil'][[0, 2]], 0.0)
    o.info['roue'] = list(ROUE)
    return o


def lucarne(o, K):
    """La lucarne du grenier : murs, petit toit à deux pans, cadre, appui, et l'ouverture : un creux sombre, ouvert
    devant (Lola s'y tient : place « lola »), où la page pose la lueur (accroche « lueur ») et les battants
    (accroches « battant.g », « battant.d » : les gonds)."""
    Kl = o.couleurs(lmur='#E6DCC8', ltoit='#8E5A3C', lcadre='#F4F0E6', creux='#2A2230', plancher='#6B5139', lpierre='#B5AC9C')
    x, l, z, p = LUC_X, LUC_L, LUC_Z, LUC_P
    bas, haut = LUC_BAS, LUC_HAUT
    m = 0.09                                   # épaisseur des jouées et du linteau
    y0 = H - 0.05
    # les deux jouées et le dessus (le creux reste ouvert devant)
    for s in (-1, 1):
        o.forme(Bo(f'luc_joue{s}', None, V(x + s * (l + m / 2), (y0 + haut + m) / 2, z - p / 2), V(m / 2, (haut + m - y0) / 2, p / 2), couleur=Kl['lmur']))
    o.forme(Bo('luc_linteau', None, V(x, haut + m / 2, z - p / 2), V(l + m, m / 2, p / 2), couleur=Kl['lmur']))
    o.forme(Bo('luc_allege', None, V(x, (y0 + bas) / 2, z - 0.03), V(l, (bas - y0) / 2, 0.03), couleur=Kl['lmur']))
    # le fond et les côtés du creux, sombres (le grenier dans l'ombre)
    o.forme(Bo('luc_fond', None, V(x, (y0 + haut) / 2, z - p + 0.01), V(l, (haut - y0) / 2, 0.01), couleur=Kl['creux']))
    o.forme(Bo('luc_plancher', None, V(x, H + 0.005, z - p / 2), V(l, 0.01, p / 2), couleur=Kl['plancher']))
    for s in (-1, 1):
        o.forme(Bo(f'luc_cote{s}', None, V(x + s * (l - 0.005), (y0 + haut) / 2, z - p / 2 - 0.02), V(0.005, (haut - y0) / 2, p / 2 - 0.02), couleur=Kl['creux']))
    o.forme(Bo('luc_plafond', None, V(x, haut - 0.005, z - p / 2 - 0.02), V(l, 0.005, p / 2 - 0.02), couleur=Kl['creux']))
    # le cadre blanc et l'appui de pierre
    for s in (-1, 1):
        o.forme(Bo(f'luc_cadre{s}', None, V(x + s * (l + 0.02), (bas + haut) / 2, z + 0.015), V(0.03, (haut - bas) / 2 + 0.03, 0.015), couleur=Kl['lcadre']))
    o.forme(Bo('luc_cadre_haut', None, V(x, haut + 0.02, z + 0.015), V(l + 0.05, 0.03, 0.015), couleur=Kl['lcadre']))
    o.forme(Bo('luc_appui', None, V(x, bas - 0.02, z + 0.04), V(l + 0.07, 0.025, 0.07), couleur=Kl['lpierre']))
    # le petit toit à deux pans, faîtage vers l'avant
    r = l + m + 0.12
    for s in (-1, 1):
        o.forme(Bo(f'luc_toit{s}', None, V(x + s * r / 2 * 0.95, haut + m + 0.13, z - p / 2 + 0.06), V(r / 2 / np.cos(0.6) * 0.98, 0.025, p / 2 + 0.1),
                   R=Rz(-s * 0.6), couleur=Kl['ltoit']))
    # le petit pignon : le mur sous ses deux pans (sinon on voit les tuiles du grand toit au-dessus de la fenêtre)
    o.forme(Prisme('luc_pignon', None, V(x, haut + m, z - 0.03), [(-(l + m), 0), (l + m, 0), (l + m, 0.04), (0, 0.25), (-(l + m), 0.04)], 0.03,
                   R=np.array([[0, 0, -1], [0, 1, 0], [1, 0, 0]], float), couleur=Kl['lmur']))
    o.accroche('lueur', (x, (bas + haut) / 2 - 0.05, z - p + 0.12), normale=(0, 1, 0), haut=(0, 0, -1))
    for nom, s in (('battant.g', -1), ('battant.d', 1)):
        o.accroche(nom, (x + s * l, bas, z + 0.035), normale=(0, 1, 0), haut=(0, 0, -1))
    # Lola : debout sur le plancher du grenier, juste derrière l'appui, tournée vers la rivière (+z).
    o.place('lola', (x, z - 0.2), 0.0, sol=round(H + 0.015, 3))
    o.zone('lucarne', (x, (bas + haut) / 2, z), (l + 0.1, (haut - bas) / 2 + 0.1, 0.12))

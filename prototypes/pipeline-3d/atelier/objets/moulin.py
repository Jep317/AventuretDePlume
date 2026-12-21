# Le moulin d'Augustin (lot PC, rive ouest) : maison de meunier en pierre, au bord de la rivière, la façade
# vers l'aval (+z), la roue à aubes contre son mur est, dans l'eau (moulin_roue, à part : elle tourne).
# Enseigne à pictogramme de roue (aucun texte). Origine au pied du milieu de la façade.
from fabrique.base import Bo, Cy, V
from fabrique.ouvrage import Objet
from objets._village import facade
from objets.pont import pierres
from objets.riviere_berges import FOND

LX, LZ, H = 1.5, 1.3, 2.6
ROUE = (LX + 1.3, -0.55, -LZ)       # le moyeu de la roue, repère du moulin (contre le soubassement, côté rivière)
MUR = LX + 1.05                      # le soubassement de pierre descend dans la rivière jusqu'ici


def decrire():
    o = Objet('moulin', 'Le moulin', image=1024, mode='assemble', lisse=False)
    o.decor()
    i = facade(o, 0, 0.0, lx=LX, lz=LZ, h=H, mur='#E6DCC8', pierre='#B5AC9C', toit='#8E5A3C', toit2='#6E4430',
               porte='#7A5232', volet='#7A5232', porte_x=-0.5, fenetres=((0.65, 0), (-0.5, 1), (0.65, 1)),
               enseigne=(-1, 'roue', '#F4E7C8', '#7A5232'), fleurs=('#F4C542',), socle=0.6)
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
    o.zone('porte', i['porte']['centre'], i['porte']['demi'])
    o.place('seuil', i['porte']['seuil'][[0, 2]], 0.0)
    o.info['roue'] = list(ROUE)
    return o

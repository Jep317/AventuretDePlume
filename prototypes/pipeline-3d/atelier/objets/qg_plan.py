# Le grand plan de l'île, au mur de la poste devenue quartier général (lot TP, nuit de tempête, 21/12).
# Un panneau de bois : en haut, le plan peint d'après le schéma de l'île (objets/_qg.py) avec un rond à chaque lieu de
# la nuit ; à droite, trois petits mots d'appel (un par veille) ; en bas, à la hauteur de Plume, une bande de liège :
# un crochet par aide (son portrait y pend) et son mot épinglé dessous, plus un dernier mot sans portrait.
# Rien n'est écrit : étiquettes vierges (« lieu.<id> », « appel.k », « mot.k ») que le jeu remplit avec les fiches.
# Ce qu'on touche : « lieu.<id> » (poser un portrait sur un lieu), « mot.k », « appel.k » (lire de près), « case.k »
# (rendre un portrait à son crochet). Les portraits s'accrochent par « crochet.k » (qg_pion, src/decor.ts).
# Origine : au pied du mur, au milieu du panneau ; la face regarde +z.
import numpy as np

from fabrique.base import Bo, Cy, E, V
from fabrique.ouvrage import Objet
from objets._qg import APPEL, APPELS, BANDE, BAS, CARTE, CASES, CROCHET_Y, FACE, HAUT, LARGE, LIEUX, MOT, MOT_Y, \
    carte_xy, case_x, peindre_carte


def decrire():
    o = Objet('qg_plan', 'Le grand plan de l\'île (quartier général)', image=1024, mode='assemble', lisse=False)
    K = o.couleurs(cadre='#6E4A2E', fond='#C49264', liege='#C9965A', liege2='#B98448', papier='#F6EFDC', papier2='#EFE3C4',
                   punaise='#C9463A', laiton='#C9A040', mer='#7CC6E6', vague='#B9E3F3', ecume='#E8F6FB', herbe='#CFE39A',
                   herbe2='#C2D98A', sable='#F2DF9B', colline='#B5D088', roche='#A8A39A', neige='#FFFFFF', sapin='#3E8E4E',
                   riviere='#4AA3D6', chemin='#8C6A45', rail='#3A3A3A', bois='#A5774A', maison='#F7F1E3', toit='#C8573F',
                   phare='#F4F1EA', digue='#9A968E', rond='#FFF4D6', brun='#5B3A1E', qg='#D9654B', parchemin='#EFE0BC')
    o.decor()
    x0, x1, y0, y1 = CARTE
    # Le fond de bois et son cadre.
    o.forme(Bo('fond', None, V(0, (BAS + HAUT) / 2, 0.008), V(LARGE, (HAUT - BAS) / 2, 0.008), couleur=K['fond'], proxy='meuble', partie='meuble'))
    for i, (cx, cy, rx, ry) in enumerate(((0, HAUT, LARGE + 0.02, 0.02), (0, BAS, LARGE + 0.02, 0.02), (-LARGE, (BAS + HAUT) / 2, 0.02, (HAUT - BAS) / 2),
                                          (LARGE, (BAS + HAUT) / 2, 0.02, (HAUT - BAS) / 2), (0, BANDE[1] + 0.02, LARGE, 0.012))):
        o.forme(Bo(f'cadre{i}', None, V(cx, cy, 0.014), V(rx, ry, 0.014), couleur=K['cadre']))
    # Le plan peint, sur une feuille un peu en relief.
    o.forme(Bo('carte', None, V((x0 + x1) / 2, (y0 + y1) / 2, FACE - 0.003), V((x1 - x0) / 2, (y1 - y0) / 2, 0.003), paint=lambda P: peindre_carte(P, K)))
    for i, (x, y) in enumerate(((x0 + 0.01, y1 - 0.01), (x1 - 0.01, y1 - 0.01), (x0 + 0.01, y0 + 0.01), (x1 - 0.01, y0 + 0.01))):
        o.forme(E(f'clou{i}', None, V(x, y, FACE + 0.002), V(0.008, 0.008, 0.004), couleur=K['laiton'], maille=0.3))
    for nom, (u, v) in LIEUX.items():
        x, y = carte_xy(u, v)
        o.etiquette(f'lieu.{nom}', [x, y - 0.042, FACE + 0.0005], 0.13, 0.026)
        o.zone(f'lieu.{nom}', [x, y - 0.01, FACE + 0.01], [0.055, 0.045, 0.02])
    # Les trois petits mots d'appel, épinglés à droite du plan.
    def froisse(P):
        col = np.tile(K['papier'], (len(P), 1))
        col[np.sin(P[:, 0] * 90 + P[:, 1] * 40) > 0.93] = K['papier2']
        return col
    for k, (x, y) in enumerate(APPELS, 1):
        o.forme(Bo(f'appel{k}', None, V(x, y, FACE - 0.004), V(APPEL[0] / 2, APPEL[1] / 2, 0.002), R=None, paint=froisse))
        o.forme(E(f'punaise_appel{k}', None, V(x, y + APPEL[1] / 2 - 0.018, FACE + 0.002), V(0.01, 0.01, 0.006), couleur=K['punaise'], maille=0.3))
        o.etiquette(f'appel.{k}', [x, y - 0.01, FACE - 0.0015], APPEL[0] - 0.024, APPEL[1] - 0.05)
        o.zone(f'appel.{k}', [x, y, FACE], [APPEL[0] / 2, APPEL[1] / 2, 0.02])
    # La bande de liège, ses crochets de laiton (un par aide) et les mots épinglés dessous.
    def liege(P):
        col = np.tile(K['liege'], (len(P), 1))
        col[(np.sin(P[:, 0] * 610) * np.sin(P[:, 1] * 570)) > 0.7] = K['liege2']
        return col
    o.forme(Bo('liege', None, V(0, (BANDE[0] + BANDE[1]) / 2, FACE - 0.006), V(LARGE, (BANDE[1] - BANDE[0]) / 2, 0.006), paint=liege))
    for k in range(1, CASES + 1):
        x = case_x(k)
        if k < CASES:
            o.forme(Cy(f'crochet{k}', None, V(x, CROCHET_Y + 0.045, FACE - 0.002), V(x, CROCHET_Y + 0.045, FACE + 0.012), 0.005, couleur=K['laiton'], cotes=8))
            o.accroche(f'crochet.{k}', [x, CROCHET_Y, FACE + 0.004], normale=(0, 0, 1), haut=(0, 1, 0))
        o.forme(Bo(f'mot{k}', None, V(x, MOT_Y, FACE - 0.001), V(MOT[0] / 2, MOT[1] / 2, 0.0015), paint=froisse))
        o.forme(E(f'punaise_mot{k}', None, V(x, MOT_Y + MOT[1] / 2 - 0.01, FACE + 0.003), V(0.007, 0.007, 0.005), couleur=K['punaise'], maille=0.3))
        o.etiquette(f'mot.{k}', [x, MOT_Y - 0.006, FACE + 0.0008], MOT[0] - 0.012, MOT[1] - 0.026)
        o.zone(f'mot.{k}', [x, MOT_Y, FACE], [MOT[0] / 2, MOT[1] / 2, 0.02])
        o.zone(f'case.{k}', [x, CROCHET_Y, FACE], [0.045, 0.05, 0.03])
    return o

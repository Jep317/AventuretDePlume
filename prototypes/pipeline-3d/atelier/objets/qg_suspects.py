# Le panneau des suspects (lot ED1, chapitre « Qui écrit en violet ? ») : un deuxième liège, à droite du tableau d'enquête.
#   - en haut, quatre suspects : la place de leur portrait (qg_pion), leur nom (étiquette « suspect.<id> ») et, dessous, deux
#     places pour les indices qui parlent d'eux (accroches « indice.<id>.1|2 », pour des cartes qg_carte_indice) ;
#   - au milieu, la rangée des « écartés » : leur portrait y descend (accroches « ecarte.1-4 », étiquette « ecartes ») ;
#   - en bas, deux feuilles vierges côte à côte où l'on compare deux papiers, et la loupe de Barnabé à son clou.
# Côte à côte : étiquettes « comparer.gauche » et « comparer.droite » (même taille, même hauteur, rien devant), lues par le
# geste « comparer » (src/comparer.ts, lot EG) ; accroches du même nom pour y épingler un papier sans le geste.
# Ce qu'on touche : « suspect.<id> » (le portrait et ses deux places), « ecartes ». Aucun mot n'est peint.
# Origine : au pied du mur, au milieu ; la face regarde +z. Mêmes matières que qg_enquete.
import numpy as np

from fabrique.base import Bo, E, V
from fabrique.ouvrage import Objet

LARGE, BAS, HAUT, FACE = 0.44, 0.93, 1.64, 0.024
SUSPECTS = {'gisele': -0.33, 'flute': -0.11, 'berenice': 0.11, 'rosalie': 0.33}   # milieu de chaque colonne
PORTRAIT_Y, NOM_Y, INDICE_Y, INDICE_X = 1.572, 1.492, 1.424, 0.0525
ECARTE_Y, ECARTE_X = 1.305, (-0.12, 0.02, 0.16, 0.3)
COMPARER = {'gauche': -0.26, 'droite': 0.02}      # deux feuilles de 24 × 20 cm, écartées de 4 cm
COMPARER_Y, COMPARER_L, COMPARER_H = 1.1, 0.24, 0.2
LOUPE = (0.31, 1.135)


def decrire():
    o = Objet('qg_suspects', 'Le panneau des suspects (poste)', image=1024, mode='assemble', lisse=False)
    K = o.couleurs(cadre='#6E4A2E', liege='#C9965A', liege2='#B98448', liege3='#D6A66B', laine='#B8432F', titre='#F6EFDC',
                   punaise='#3D6FB3', ombre='#8A5E36', bande='#A9794A', feuille='#FBF7EC', filet='#C9B890', clou='#4A4A4E')
    o.decor()
    o.nettete(lambda C, n: n[:, 2] < 0.5)      # on ne voit que sa face
    mi = (BAS + HAUT) / 2

    def liege(P):
        col = np.tile(K['liege'], (len(P), 1))
        g = np.sin(P[:, 0] * 610 + 1.3) * np.sin(P[:, 1] * 570)
        col[g > 0.7] = K['liege2']
        col[g < -0.82] = K['liege3']
        # la rangée des écartés, d'un liège plus sombre
        r = np.abs(P[:, 1] - ECARTE_Y) < 0.066
        col[r] = K['bande']
        # les places des indices, à peine marquées : un filet clair
        for x in SUSPECTS.values():
            for s in (-1, 1):
                dx, dy = np.abs(P[:, 0] - x - s * INDICE_X), np.abs(P[:, 1] - INDICE_Y)
                col[(dx < 0.05) & (dy < 0.034) & ((dx > 0.0475) | (dy > 0.0315))] = K['titre']
        return col
    o.forme(Bo('liege', None, V(0, mi, FACE / 2), V(LARGE, (HAUT - BAS) / 2, FACE / 2), paint=liege, proxy='meuble', partie='meuble'))
    for i, (cx, cy, rx, ry) in enumerate(((0, HAUT + 0.02, LARGE + 0.04, 0.02), (0, BAS - 0.02, LARGE + 0.04, 0.02),
                                          (-LARGE - 0.02, mi, 0.02, (HAUT - BAS) / 2), (LARGE + 0.02, mi, 0.02, (HAUT - BAS) / 2))):
        o.forme(Bo(f'cadre{i}', None, V(cx, cy, FACE / 2 + 0.004), V(rx, ry, FACE / 2 + 0.004), couleur=K['cadre']))
    # Des fils de laine entre les suspects, et un au-dessus de la rangée des écartés.
    haut_e, bas_s = ECARTE_Y + 0.069, INDICE_Y - 0.034
    for i, x in enumerate((-0.22, 0.0, 0.22)):
        o.forme(Bo(f'laine{i}', None, V(x, (HAUT - 0.02 + bas_s) / 2, FACE + 0.0015), V(0.002, (HAUT - 0.02 - bas_s) / 2, 0.0015), couleur=K['laine']))
        o.forme(E(f'punaise_laine{i}', None, V(x, HAUT - 0.02, FACE + 0.004), V(0.007, 0.007, 0.005), couleur=K['laine'], maille=0.3))
    o.forme(Bo('laine_ecartes', None, V(0, haut_e, FACE + 0.0015), V(LARGE - 0.015, 0.002, 0.0015), couleur=K['laine']))
    for nom, x in SUSPECTS.items():
        o.forme(Bo(f'nom_{nom}', None, V(x, NOM_Y, FACE + 0.0015), V(0.1, 0.0185, 0.0015), couleur=K['titre']))
        o.etiquette(f'suspect.{nom}', [x, NOM_Y, FACE + 0.0032], 0.192, 0.034)
        o.accroche(f'portrait.{nom}', [x, PORTRAIT_Y, FACE + 0.0005])
        for k, s in enumerate((-1, 1), 1):
            o.accroche(f'indice.{nom}.{k}', [x + s * INDICE_X, INDICE_Y, FACE + 0.0005 * k])
        o.zone(f'suspect.{nom}', [x, (HAUT + bas_s) / 2, FACE + 0.01], [0.105, (HAUT - bas_s) / 2, 0.03])
    # Les écartés : un carton de titre à gauche, quatre places.
    o.forme(Bo('titre_ecartes', None, V(-0.315, ECARTE_Y, FACE + 0.0015), V(0.1, 0.028, 0.0015), couleur=K['titre']))
    o.forme(E('punaise_ecartes', None, V(-0.315, ECARTE_Y + 0.02, FACE + 0.004), V(0.006, 0.006, 0.004), couleur=K['punaise'], maille=0.3))
    o.etiquette('ecartes', [-0.315, ECARTE_Y - 0.002, FACE + 0.0032], 0.18, 0.042)
    for k, x in enumerate(ECARTE_X, 1):
        o.accroche(f'ecarte.{k}', [x, ECARTE_Y, FACE + 0.0005])
    o.zone('ecartes', [0, ECARTE_Y, FACE + 0.01], [LARGE - 0.01, 0.064, 0.03])

    # Côte à côte : deux grandes feuilles vierges, une punaise à chaque coin du haut.
    def feuille(cx):
        def peint(P):
            dx, dy = np.abs(P[:, 0] - cx), np.abs(P[:, 1] - COMPARER_Y)
            col = np.tile(K['feuille'], (len(P), 1))
            col[(dx > COMPARER_L / 2 - 0.004) | (dy > COMPARER_H / 2 - 0.004)] = K['filet']
            return col
        return peint
    for nom, x in COMPARER.items():
        o.forme(Bo(f'feuille_{nom}', None, V(x, COMPARER_Y, FACE + 0.001), V(COMPARER_L / 2, COMPARER_H / 2, 0.001), paint=feuille(x)))
        for s in (-1, 1):
            o.forme(E(f'punaise_{nom}{s}', None, V(x + s * (COMPARER_L / 2 - 0.004), COMPARER_Y + COMPARER_H / 2 + 0.003, FACE + 0.004), V(0.006, 0.006, 0.004), couleur=K['punaise'], maille=0.3))
        o.etiquette(f'comparer.{nom}', [x, COMPARER_Y, FACE + 0.0026], COMPARER_L, COMPARER_H)
        o.accroche(f'comparer.{nom}', [x, COMPARER_Y, FACE + 0.003])
    # Le clou de la loupe.
    o.forme(E('clou', None, V(LOUPE[0], LOUPE[1] + 0.06, FACE + 0.008), V(0.006, 0.006, 0.01), couleur=K['clou'], maille=0.3))
    o.accroche('loupe', [LOUPE[0], LOUPE[1], FACE + 0.001])
    return o

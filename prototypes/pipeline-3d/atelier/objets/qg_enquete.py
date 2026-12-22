# Le tableau d'enquête de la poste (lot MQ, chapitre « Là-haut », 22/12). Au matin qui suit la tempête, Barnabé ouvre
# un tableau au mur, à côté du grand plan de l'île : trois cases (« Qui ? », « Comment ? », « Pourquoi ? »), où l'on
# épingle les papiers trouvés (la deuxième lettre violette, le poème bleu, le mot de Gisèle, les cartes d'indice).
# Un liège dans un cadre de bois, trois cases séparées par des fils de laine, une étiquette de titre par case, trois
# places à punaise par case ; dessous, une tablette où les papiers pas encore épinglés s'appuient au liège.
# Rien n'est écrit : étiquettes vierges « enquete.qui », « enquete.comment », « enquete.pourquoi » (les titres), que le
# jeu remplit avec les fiches. Ce qu'on touche : « case.<qui|comment|pourquoi> » (la case entière : le papier tenu va à
# la première place libre) et « tablette » (le reposer). Accroches : « <case>.<1-3> » (épinglé : la face vers la pièce) et « tablette.<1-4> » (posé
# à plat). Origine : au pied du mur, au milieu du panneau ; la face regarde +z.
import numpy as np

from fabrique.base import Bo, Cy, E, V
from fabrique.ouvrage import Objet
from objets._enquete import PENCHE, BAS, COL, COLONNES, FACE, HAUT, LARGE, PLACES_Y, TABLETTE_P, TABLETTE_X, TABLETTE_Y, TITRE_Y


def decrire():
    o = Objet('qg_enquete', 'Le tableau d\'enquête (poste)', image=512, mode='assemble', lisse=False)
    K = o.couleurs(cadre='#6E4A2E', liege='#C9965A', liege2='#B98448', liege3='#D6A66B', laine='#B8432F', titre='#F6EFDC',
                   punaise='#3D6FB3', laiton='#C9A040', bois='#A5774A', ombre='#8A5E36')
    o.decor()
    mi = (BAS + HAUT) / 2

    def liege(P):
        col = np.tile(K['liege'], (len(P), 1))
        g = np.sin(P[:, 0] * 610 + 1.3) * np.sin(P[:, 1] * 570)
        col[g > 0.7] = K['liege2']
        col[g < -0.82] = K['liege3']
        # de vieux trous de punaises, un peu partout
        col[(np.sin(P[:, 0] * 97) * np.sin(P[:, 1] * 113)) > 0.985] = K['ombre']
        return col
    o.forme(Bo('liege', None, V(0, mi, FACE / 2), V(LARGE, (HAUT - BAS) / 2, FACE / 2), paint=liege, proxy='meuble', partie='meuble'))
    for i, (cx, cy, rx, ry) in enumerate(((0, HAUT + 0.02, LARGE + 0.04, 0.02), (0, BAS - 0.02, LARGE + 0.04, 0.02),
                                          (-LARGE - 0.02, mi, 0.02, (HAUT - BAS) / 2), (LARGE + 0.02, mi, 0.02, (HAUT - BAS) / 2))):
        o.forme(Bo(f'cadre{i}', None, V(cx, cy, FACE / 2 + 0.004), V(rx, ry, FACE / 2 + 0.004), couleur=K['cadre']))
    # Deux fils de laine tendus entre trois punaises séparent les trois cases.
    for i, x in enumerate((-0.14, 0.14)):
        o.forme(Bo(f'laine{i}', None, V(x, mi, FACE + 0.002), V(0.0025, (HAUT - BAS) / 2 - 0.03, 0.002), couleur=K['laine']))
        for j, y in enumerate((HAUT - 0.03, mi, BAS + 0.03)):
            o.forme(E(f'punaise_laine{i}{j}', None, V(x, y, FACE + 0.005), V(0.008, 0.008, 0.005), couleur=K['laine'], maille=0.3))
    for nom, x in COLONNES.items():
        # Le titre de la case : un carton épinglé en haut, vierge.
        o.forme(Bo(f'titre_{nom}', None, V(x, TITRE_Y, FACE + 0.0015), V(0.1, 0.035, 0.0015), couleur=K['titre']))
        o.forme(E(f'punaise_titre_{nom}', None, V(x, TITRE_Y + 0.026, FACE + 0.005), V(0.007, 0.007, 0.005), couleur=K['punaise'], maille=0.3))
        o.etiquette(f'enquete.{nom}', [x, TITRE_Y - 0.004, FACE + 0.0032], 0.18, 0.052)
        # La case entière se touche (sous le titre) ; ses places, de haut en bas.
        o.zone(f'case.{nom}', [x, (PLACES_Y[0] + PLACES_Y[-1]) / 2, FACE + 0.01], [COL - 0.005, (PLACES_Y[0] - PLACES_Y[-1]) / 2 + 0.07, 0.03])
        for k, y in enumerate(PLACES_Y, 1):
            o.accroche(f'{nom}.{k}', [x, y, FACE + 0.0005 + 0.001 * k], normale=(0, 0, 1), haut=(0, 1, 0))
    # La tablette sous le liège (deux consoles) : les papiers y reposent à plat.
    o.forme(Bo('tablette', None, V(0, TABLETTE_Y - 0.01, TABLETTE_P / 2), V(LARGE + 0.02, 0.01, TABLETTE_P / 2), couleur=K['bois'], proxy='meuble', partie='meuble'))
    o.forme(Bo('rebord', None, V(0, TABLETTE_Y + 0.006, TABLETTE_P - 0.004), V(LARGE + 0.02, 0.008, 0.004), couleur=K['cadre']))
    for i, x in enumerate((-LARGE + 0.06, LARGE - 0.06)):
        o.forme(Bo(f'console{i}', None, V(x, TABLETTE_Y - 0.05, 0.03), V(0.012, 0.035, 0.028), couleur=K['cadre']))
    o.zone('tablette', [0, TABLETTE_Y + 0.03, TABLETTE_P / 2], [LARGE, 0.04, TABLETTE_P / 2 + 0.01])
    for k, x in enumerate(TABLETTE_X, 1):
        # Le point d'appui du bas du papier, sur la tablette ; le papier s'appuie au liège (la page le monte de sa
        # demi-hauteur le long de « haut » : un même point pour des papiers de tailles différentes).
        o.accroche(f'tablette.{k}', [x, TABLETTE_Y + 0.001, FACE + 0.006 + PENCHE * 0.1], normale=(0, PENCHE, (1 - PENCHE ** 2) ** 0.5),
                   haut=(0, (1 - PENCHE ** 2) ** 0.5, -PENCHE))
    return o

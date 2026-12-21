# Le lointain de la halte (lot RE) : l'observatoire du professeur Anatole, sur sa colline au nord-nord-ouest,
# vu à la longue-vue. Une tour ronde blanche, un dôme bleu ouvert d'une fente d'où sort une lunette, une maison
# basse accolée, une girouette. Grand et simple : on le regarde de 65 m. Origine : le pied de la tour ; la page
# le pose sur le terrain.
import numpy as np

from fabrique.base import Bo, Cy, E, Rx, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('halte_observatoire', "L'observatoire", image=512, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(blanc='#EEEBE2', joint='#CFC9BC', dome='#3E6F9E', dome2='#355F88', fente='#1E2530', laiton='#C9A040',
                   toit='#B8432F', porte='#5E4430', fenetre='#4E6478', roche='#9A948A', herbe='#7FAF52')
    o.forme(E('butte', None, V(0, -2.2, 0), V(7.5, 2.6, 7.0), couleur=K['herbe'], maille=0.4))
    o.forme(E('roche', None, V(2.5, -0.1, 1.8), V(1.4, 0.8, 1.1), couleur=K['roche'], maille=0.35))
    o.forme(Cy('tour', None, V(0, 0, 0), V(0, 4.2, 0), 1.7, 1.6, couleur=K['blanc'], cotes=20))
    o.forme(Cy('corniche', None, V(0, 4.2, 0), V(0, 4.4, 0), 1.85, couleur=K['joint'], cotes=20))

    def dome(P):
        col = np.tile(K['dome'], (len(P), 1))
        a = np.arctan2(P[:, 2], P[:, 0])
        col[((a / (2 * np.pi) * 12) % 1) < 0.08] = K['dome2']
        col[(np.abs(P[:, 0]) < 0.3) & (P[:, 2] > 0)] = K['fente']
        return col
    o.forme(E('dome', None, V(0, 4.4, 0), V(1.75, 1.6, 1.75), paint=dome, maille=0.5))
    o.forme(Cy('lunette', None, V(0, 5.0, 0.6), V(0, 6.2, 2.0), 0.22, 0.26, couleur=K['laiton'], cotes=12))
    o.forme(Bo('porte', None, V(0, 0.8, 1.66), V(0.42, 0.8, 0.05), couleur=K['porte']))
    for y in (1.9, 3.2):
        o.forme(Bo(f'fenetre{y}', None, V(0, y, 1.62), V(0.22, 0.32, 0.04), couleur=K['fenetre']))
    o.forme(Bo('maison', None, V(-2.6, 1.0, 0.2), V(1.3, 1.0, 1.1), couleur=K['blanc']))
    for s in (-1, 1):
        o.forme(Bo(f'toit{s}', None, V(-2.6, 2.3, 0.2 + s * 0.6), V(1.45, 0.06, 0.75), R=Rx(s * 0.6), couleur=K['toit']))
    o.forme(Bo('fenetre_maison', None, V(-2.6, 1.1, 1.32), V(0.3, 0.3, 0.02), couleur=K['fenetre']))
    o.forme(Cy('mat', None, V(0, 5.9, 0), V(0, 6.9, 0), 0.04, couleur=K['laiton'], cotes=6))
    o.forme(Bo('girouette', None, V(0.25, 6.75, 0), V(0.3, 0.08, 0.02), couleur=K['laiton']))
    return o

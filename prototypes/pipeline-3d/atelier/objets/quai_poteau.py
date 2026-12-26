# Décor du quai : un poteau indicateur à deux flèches, sans texte. En haut, une flèche vers la droite
# (+x) avec une enveloppe peinte : la poste ; en bas, une flèche vers la gauche avec un bateau : le
# port. Origine au pied ; les dessins regardent +z. Chaque bras est une zone qu'on touche pour y aller
# (navigation commune : la fin de l'arrivée, la tournée).
import numpy as np

from fabrique.base import Bo, Cy, V
from fabrique.ouvrage import Objet

H = 0.9


def decrire():
    o = Objet('quai_poteau', 'Poteau indicateur', image=256, mode='assemble', lisse=False)
    K = o.couleurs(poteau='#7E5B3A', planche='#F1E4C6', bord='#8E6A42', enveloppe='#FFFFFF', trait='#C0533A', bleu='#3E7DB8', voile='#FFFFFF', coque='#C0533A')
    o.forme(Cy('poteau', None, V(0, 0, 0), V(0, H, 0), 0.025, couleur=K['poteau'], cotes=10))
    o.forme(Cy('tete', None, V(0, H, 0), V(0, H + 0.03, 0), 0.03, 0.01, couleur=K['bord'], cotes=10))

    def poste(P):                    # l'enveloppe, centrée en x = 0,14, y = 0,78
        col = np.tile(K['planche'], (len(P), 1))
        u, v = P[:, 0] - 0.14, P[:, 1] - 0.78
        face = np.abs(P[:, 2]) > 0.009
        env = face & (np.abs(u) < 0.055) & (np.abs(v) < 0.035)
        col[env] = K['enveloppe']
        bord = env & ((np.abs(np.abs(u) - 0.055) < 0.005) | (np.abs(np.abs(v) - 0.035) < 0.005) | (np.abs(v - 0.035 + np.abs(u) * 0.64) < 0.005))
        col[bord] = K['trait']
        return col

    def port(P):                     # le bateau, centré en x = -0,14, y = 0,6
        col = np.tile(K['planche'], (len(P), 1))
        u, v = P[:, 0] + 0.14, P[:, 1] - 0.6
        face = np.abs(P[:, 2]) > 0.009
        col[face & (v < -0.005) & (v > -0.03) & (np.abs(u) < 0.06 - (-0.005 - v) * 0.8)] = K['coque']
        col[face & (v >= -0.005) & (v < 0.045) & (u > -0.035) & (u < 0.03) & (u + 0.035 < (0.045 - v) * 1.3)] = K['bleu']
        return col
    for nom, y, s, p in (('poste', 0.78, 1, poste), ('port', 0.6, -1, port)):
        o.forme(Bo(f'planche_{nom}', None, V(s * 0.12, y, 0), V(0.12, 0.05, 0.01), paint=p))
        o.forme(Bo(f'pointe_{nom}', None, V(s * 0.24, y, 0), V(0.0354, 0.0354, 0.01), R=np.array([[np.cos(0.785), -np.sin(0.785), 0], [np.sin(0.785), np.cos(0.785), 0], [0, 0, 1]]), couleur=K['planche']))
        o.zone(f'bras.{nom}', [s * 0.14, y, 0], [0.16, 0.06, 0.16])
    return o

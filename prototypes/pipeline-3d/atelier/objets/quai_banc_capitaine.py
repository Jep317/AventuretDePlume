# Décor du bout du quai : le banc du capitaine Écaille, une grosse planche sur deux billots, un coussin
# rouge, un dossier fait d'une vieille rame. À côté : une caisse retournée (sa table) avec une lanterne,
# une tasse et une longue-vue. Une place assise pour le capitaine (`assis`, comme le fauteuil de la
# poste) ; l'assise est surveillée (on s'y assoit). Origine au sol, au milieu du banc ; il regarde +z.
import numpy as np

from fabrique.base import Bo, C, Cy, E, T, V, Rx, Rz
from fabrique.ouvrage import Objet
from objets._quai import lattes

ASSISE = 0.15                       # banc bas : le capitaine est petit (le bas de son bassin est à 0,25 m)
PZ = -0.14                          # le milieu de la planche : ses jambes descendent devant elle, pas au travers
DOS = -0.29                         # la rame du dossier, derrière sa carapace (elle dépasse de 0,23 m dans son dos)
L = 0.48                            # demi-longueur


def decrire():
    o = Objet('quai_banc_capitaine', 'Le banc du capitaine', image=512, mode='assemble', lisse=False)
    K = o.couleurs(bois='#9A6B40', joint='#6E4B2F', billot='#8A6A48', cerne='#C9A676', coussin='#C0392B', galon='#F1E4C6',
                   rame='#C99466', pale='#2F6FA0', caisse='#B07A4F', fer='#3D4148', verre='#FCE9A8', tasse='#F4F0E6',
                   cuivre='#C8913A', noir='#2B2B30')
    p = lattes(K['bois'], K['joint'], 2, 0.09, part=0.06, origine=-0.12)
    o.forme(Bo('assise', None, V(0, ASSISE - 0.03, PZ), V(L, 0.03, 0.13), paint=p, proxy='meuble', partie='meuble'))
    # Les deux billots (le cerne clair du bois coupé sur le dessus).
    for i, s in enumerate((-1, 1)):
        o.forme(Cy(f'billot{i}', None, V(s * (L - 0.1), 0, PZ), V(s * (L - 0.1), ASSISE - 0.06, PZ), 0.085, couleur=K['billot'], cotes=12, proxy='meuble', partie='meuble'))
    # Le dossier : une vieille rame couchée sur deux montants, sa pale bleue à droite.
    for i, s in enumerate((-1, 1)):
        o.forme(Bo(f'montant{i}', None, V(s * (L - 0.1), (ASSISE + 0.42) / 2, DOS + 0.015), V(0.018, (ASSISE + 0.42) / 2, 0.018), couleur=K['joint']))
    o.forme(Cy('manche', None, V(-L - 0.05, ASSISE + 0.36, DOS), V(L - 0.12, ASSISE + 0.36, DOS), 0.022, couleur=K['rame'], cotes=8))
    o.forme(Bo('pale', None, V(L + 0.06, ASSISE + 0.36, DOS), V(0.18, 0.06, 0.012), paint=lambda P: np.where((P[:, 0] > L + 0.18)[:, None], K['galon'], K['pale'])))
    # Le coussin rouge à galon, côté gauche (la place du capitaine).
    o.forme(Bo('coussin', None, V(-0.16, ASSISE + 0.025, PZ + 0.03), V(0.17, 0.025, 0.1), paint=lambda P: np.where((np.abs(P[:, 0] + 0.16) > 0.15)[:, None] | (np.abs(P[:, 2] - PZ - 0.03) > 0.085)[:, None], K['galon'], K['coussin'])))
    # La caisse retournée, à droite, avec la lanterne, la tasse et la longue-vue.
    cx = L + 0.3
    o.forme(Bo('caisse', None, V(cx, 0.17, 0.02), V(0.16, 0.17, 0.14), paint=lattes(K['caisse'], K['joint'], 1, 0.085, part=0.08)))
    o.forme(Cy('lanterne_pied', None, V(cx + 0.05, 0.34, -0.03), V(cx + 0.05, 0.36, -0.03), 0.05, couleur=K['fer'], cotes=8))
    o.forme(Cy('lanterne', None, V(cx + 0.05, 0.36, -0.03), V(cx + 0.05, 0.47, -0.03), 0.04, couleur=K['verre'], cotes=8))
    o.forme(Cy('lanterne_toit', None, V(cx + 0.05, 0.47, -0.03), V(cx + 0.05, 0.51, -0.03), 0.05, 0.01, couleur=K['fer'], cotes=8))
    o.forme(T('lanterne_anse', None, V(cx + 0.05, 0.53, -0.03), 0.025, 0.004, R=Rx(np.pi / 2), couleur=K['fer'], maille=0.4))
    o.forme(Cy('tasse', None, V(cx - 0.07, 0.34, 0.06), V(cx - 0.07, 0.4, 0.06), 0.028, couleur=K['tasse'], cotes=10))
    o.forme(Cy('cafe', None, V(cx - 0.07, 0.395, 0.06), V(cx - 0.07, 0.401, 0.06), 0.024, couleur=K['noir'], cotes=10))
    o.forme(Cy('longue_vue', None, V(cx - 0.1, 0.36, -0.07), V(cx + 0.1, 0.36, 0.0), 0.018, 0.024, couleur=K['cuivre'], cotes=10))
    # La place du capitaine : assis sur le coussin, tourné vers le spectateur.
    o.place('assis', (-0.16, 0.03), 0.0, assise=ASSISE + 0.05)   # sur le coussin (Jérémie, 21/12 : il traversait l'assise et le dossier)
    o.appui('assise', hauteur=ASSISE, largeur=2 * L, profondeur=0.26, centre=(0, PZ))
    return o

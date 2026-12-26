# Décor de la rue de Mirabou : le drapeau rouge d'une boîte aux lettres. Il s'accroche au côté de la
# boîte (accroche « drapeau » de rue_boite) et pivote sur son origine autour de x : fabriqué baissé
# (le long de la boîte, vers l'arrière), le jeu le lève d'un quart de tour quand une lettre est livrée.
from fabrique.base import Bo, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('rue_drapeau', 'Drapeau de boîte aux lettres', image=128, mode='assemble', lisse=False)
    K = o.couleurs(metal='#C9C3B4', drapeau='#D9483B')
    o.forme(Bo('tige', None, V(0.004, 0, -0.08), V(0.005, 0.009, 0.08), couleur=K['metal']))
    o.forme(Bo('drapeau', None, V(0.004, 0.035, -0.13), V(0.004, 0.042, 0.05), couleur=K['drapeau']))
    return o

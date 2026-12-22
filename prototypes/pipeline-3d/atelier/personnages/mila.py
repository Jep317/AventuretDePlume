# Mila, souris de la rue de Mirabou, jumelle de Milo : base commune rongeur.py.
# Robe rose à pois blancs, col blanc, nœud rouge entre les oreilles.
from personnages.rongeur import rongeur


def decrire(vrai=False):
    return rongeur('mila', 'Mila', vrai=vrai, espece='souris', k=0.78, chapeau='noeud',
                   couleurs=dict(fur='#B5AAA0', furDark='#857A70', habit='#EE8FA8', habitDeep='#CF6A86', motif='#FFFFFF',
                                 chapeau='#D93A4A', chapeauDeep='#A82434'),
                   tenue=dict(genre='robe', motif='pois', col=True))

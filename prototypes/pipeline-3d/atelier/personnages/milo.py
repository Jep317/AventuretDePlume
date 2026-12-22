# Milo, souris de la rue de Mirabou, jumeau de Mila : même base (rongeur.py), même pelage.
# Salopette bleue sur chemise jaune pâle, écharpe jaune rayée, casquette verte.
from personnages.rongeur import rongeur


def decrire(vrai=False):
    return rongeur('milo', 'Milo', vrai=vrai, espece='souris', k=0.78, chapeau='casquette',
                   couleurs=dict(fur='#B5AAA0', furDark='#857A70', habit='#4A78C2', habitDeep='#F5E6A8', col='#F5E6A8',
                                 echarpe='#F2C542', echarpeDeep='#E0873A', chapeau='#4C9A5B', chapeauDeep='#357444'),
                   tenue=dict(genre='salopette', echarpe=True))

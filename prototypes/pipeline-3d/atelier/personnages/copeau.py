# Copeau, aide de Firmin au barrage (nom proposé, à valider) : base commune castor.py.
# Pelage plus sombre ; pull rayé vert et crème, bonnet de laine vert à pompon. Plus posé (0,9).
from personnages.castor import castor


def decrire(vrai=True, essai=False):
    return castor('copeau', 'Copeau', k=0.9, porte=('bonnet',), vrai=vrai, essai=essai, parole=0.9,
                  couleurs=dict(fur='#5E3C24', furDark='#432815', habit='#4E8A5E', habitDeep='#3A6B47', motif='#EFE3C8'),
                  tenue=dict(genre='pull'))

# Brindille, aide de Firmin au barrage (nom proposé, à valider) : base commune castor.py.
# Pelage plus clair, roux ; le poil nu avec deux bretelles rouges et un short de toile, foulard bleu à pois.
from personnages.castor import castor


def decrire(vrai=True, essai=False):
    return castor('brindille', 'Brindille', k=0.86, vrai=vrai, essai=essai, parole=1.05,
                  couleurs=dict(fur='#8E5A32', furDark='#64391C', habit='#C8423A', short='#6E7F5A', foulard='#3E6FA8', foulardDeep='#2C5285'),
                  tenue=dict(genre='bretelles', foulard=True))

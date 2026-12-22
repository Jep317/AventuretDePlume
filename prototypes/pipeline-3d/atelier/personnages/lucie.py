# Lucie, loir de la rue de Mirabou, sœur de Lucien : base commune rongeur.py.
# Pelage gris, robe lavande à col blanc, fleur jaune à l'oreille ; l'air ensommeillé mais gai.
from personnages.rongeur import rongeur


def decrire(vrai=False):
    return rongeur('lucie', 'Lucie', vrai=vrai, espece='loir', k=0.82, chapeau='fleur',
                   couleurs=dict(fur='#9A948F', furDark='#6E6964', cream='#F0E9E0', habit='#AE8FD8', habitDeep='#8A6CB8', motif='#FFFFFF',
                                 chapeau='#F6CB45', chapeauDeep='#E0832C'),
                   tenue=dict(genre='robe', col=True, motif='fleurettes'))

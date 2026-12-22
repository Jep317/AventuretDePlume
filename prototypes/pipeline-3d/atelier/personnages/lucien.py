# Lucien, loir de la rue de Mirabou, frère de Lucie : base commune rongeur.py.
# Pull orange rayé, pantalon brun, bonnet de nuit bleu rayé à pompon : il sort à peine du lit.
from personnages.rongeur import rongeur


def decrire(vrai=False):
    return rongeur('lucien', 'Lucien', vrai=vrai, espece='loir', gestes=('somnoler',), k=0.84, chapeau='bonnet_nuit',
                   couleurs=dict(fur='#928C86', furDark='#68635E', cream='#EEE6DC', habit='#E58A3E', habitDeep='#C46A26', motif='#F6C48E',
                                 pantalon='#6B5442', chapeau='#5577BC', chapeauDeep='#DCE5F4', col='#FFFFFF'),
                   tenue=dict(genre='pull', motif='rayures'))

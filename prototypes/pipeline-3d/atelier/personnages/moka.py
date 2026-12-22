# Moka, écureuil de la berge aux saules (pont, solution C) : base commune rongeur.py (espèce 'ecureuil').
# L'autre inventeur : ils parlent à deux et se coupent la parole. Pelage brun chocolat au lait (moka), ventre
# crème, pull rayé moutarde et brun, bandeau rouge noué derrière la tête. Le rêveur des deux, celui qui
# voit plus grand (« un radeau VOLANT ») : yeux grands, sourcils relevés au milieu, sourire franc.
# Gestes à lui : applaudir, rire.
from personnages.rongeur import rongeur


def decrire(vrai=False):
    p = rongeur('moka', 'Moka', vrai=vrai, espece='ecureuil', gestes=('applaudir', 'rire'), k=0.7, tete=1.06, sourire=0.7,
                sourcils=0.3, grands_yeux=1.1,
                chapeau='bandeau',
                couleurs=dict(fur='#8A5A3C', furDark='#5E3B26', cream='#F2E2CC', nose='#3E2A20', pink='#BE8A74', earIn='#D99482',
                              habit='#E0A93A', habitDeep='#8C5A2E', motif='#8C5A2E', chapeau='#C93B32', chapeauDeep='#9A2A24',
                              pad='#C27E6E', iris='#24170F', irisLight='#4A3322'),
                tenue=dict(genre='pull', motif='rayures'))
    p.parole['rythme'] = 1.25
    return p

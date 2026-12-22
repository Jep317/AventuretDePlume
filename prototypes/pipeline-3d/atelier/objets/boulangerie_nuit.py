# La boulangerie de Rosalie la nuit de la tempête (lot TB) : la même maison (boulangerie.py, maison(nuit=True)),
# volets à part (boulangerie_volet*.py, accrochés aux gonds), store roulé, vitrine fermée, potence à poulie pour
# monter les sacs de farine à l'étage, descente de gouttière.
from objets.boulangerie import maison


def decrire():
    return maison('boulangerie_nuit', 'La boulangerie, la nuit de la tempête', nuit=True)

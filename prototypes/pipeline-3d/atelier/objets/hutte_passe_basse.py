# La passe du barrage BAS (lot T1, voie « partagée » du pont en trois voies, 21/12) : les poutres ont été partagées,
# le barrage n'a qu'un cran, et la passe laisse couler l'eau vers le moulin ; derrière, un petit lac (pas d'île).
# État « bas-avec-passe » de src/barrage.ts. Même passe que hutte_passe, bordée de pierres sur un cran seulement.
from objets.hutte_passe import passe


def decrire():
    return passe('hutte_passe_basse', 'La passe du barrage bas', 1)

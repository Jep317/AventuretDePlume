# Le râtelier d'Augustin, au bord du trou du pont (lot PF, 21/12) : le râtelier du lot PE (pile_planches.py), à la
# longueur des planches du passage ; il tient sur le passage, en travers, les cinq planches de l'énigme.
from objets.pile_planches import ratelier
from objets.pont_planche import LONG


def decrire():
    return ratelier('pont_ratelier', "Le râtelier d'Augustin", X0=LONG / 2 - 0.03, X1=LONG / 2, decale=0.07)

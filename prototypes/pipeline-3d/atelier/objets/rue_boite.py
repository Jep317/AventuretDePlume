# Décor de la rue de Mirabou : une boîte aux lettres d'habitant (six dans la rue). La boîte de la poste
# (boite_lettres.py, fente à portée de Plume), sans drapeau peint : le drapeau est un objet à part
# (rue_drapeau) accroché à son côté, qui se lève quand une lettre est livrée. Une étiquette vierge sous la
# fente, où le jeu écrit le nom en lettres d'imprimerie (fiches : monde.ts, boites-aux-lettres, cases).
from objets.boite_lettres import FENTE, faire


def decrire():
    o = faire('rue_boite', "Boîte aux lettres d'habitant", FENTE, drapeau=False)
    o.etiquette('nom', [0, FENTE - 0.054, 0.1205], 0.21, 0.036)
    return o

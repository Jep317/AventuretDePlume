# Décor de la rue de Mirabou : une boîte aux lettres d'habitant (six dans la rue). La boîte de la poste
# (boite_lettres.py, fente à portée de Plume), sans drapeau peint : le drapeau est un objet à part
# (rue_drapeau) accroché à son côté, qui se lève quand une lettre est livrée. Une étiquette vierge sous la
# fente, où le jeu écrit le nom en lettres d'imprimerie (fiches : monde.ts, boites-aux-lettres, cases).
from objets.boite_lettres import FENTE, faire


def decrire():
    o = faire('rue_boite', "Boîte aux lettres d'habitant", FENTE, drapeau=False)
    # Assez grande pour lire le nom de la rue, la caméra de près (Jérémie, 21/12) : presque toute la largeur de la face.
    # Au-dessus de la fente : sous elle, la poignée de la porte traverserait le nom.
    o.etiquette('nom', [0, FENTE + 0.055, 0.1205], 0.25, 0.07)
    return o

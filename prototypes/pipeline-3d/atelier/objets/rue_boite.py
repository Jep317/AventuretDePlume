# Décor de la rue de Mirabou : une boîte aux lettres d'habitant (six dans la rue). La boîte de la poste
# (boite_lettres.py, fente à portée de Plume), sans drapeau peint : le drapeau est un objet à part
# (rue_drapeau) accroché à son côté, qui se lève quand une lettre est livrée. Une étiquette vierge sous la
# fente, où le jeu écrit le nom en lettres d'imprimerie (fiches : monde.ts, boites-aux-lettres, cases).
from objets.boite_lettres import FENTE, faire


def decrire():
    o = faire('rue_boite', "Boîte aux lettres d'habitant", FENTE, drapeau=False)
    # Un écriteau plus large que la face, devant le bord du toit : le nom se déchiffre déjà quand on longe la rue, au
    # téléphone (Jérémie, 23/12). Au-dessus de la fente : sous elle, la poignée de la porte traverserait le nom.
    # La planchette qui le porte est posée par le jeu (src/ecriteaux.ts).
    o.etiquette('nom', [0, FENTE + 0.08, 0.134], 0.36, 0.115)
    return o

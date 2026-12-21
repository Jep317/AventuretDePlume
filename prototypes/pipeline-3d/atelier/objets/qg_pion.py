# Le portrait d'un aide (lot TP, quartier général de la nuit de tempête) : un médaillon de bois rond, une punaise en haut.
# Le visage n'est pas peint ici : le jeu y pose le portrait de l'aide (modele/portraits/<nom>.png, rendu depuis son
# modèle par outils/portraits.cjs) à l'étiquette « visage ». Un seul objet pour tous les aides.
# Fabriqué COUCHÉ : la face regarde +y, le haut du portrait est vers -z (le sens d'un objet accroché, src/decor.ts) ;
# origine au centre du dos.
from fabrique.base import Cy, E, T, V
from fabrique.ouvrage import Objet

R, EP = 0.04, 0.01


def decrire():
    o = Objet('qg_pion', 'Portrait d\'un aide (médaillon)', image=256, mode='assemble', lisse=False)
    K = o.couleurs(bois='#B07A4F', fonce='#6E4A2E', fond='#F6EFDC', punaise='#C9463A')
    o.forme(Cy('medaillon', None, V(0, 0, 0), V(0, EP, 0), R, couleur=K['bois'], cotes=24))
    o.forme(T('bord', None, V(0, EP, 0), R - 0.004, 0.004, couleur=K['fonce']))
    o.forme(Cy('fond', None, V(0, EP, 0), V(0, EP + 0.001, 0), R - 0.006, couleur=K['fond'], cotes=24))
    o.forme(E('punaise', None, V(0, EP + 0.004, -R + 0.006), V(0.007, 0.005, 0.007), couleur=K['punaise'], maille=0.3))
    o.etiquette('visage', [0, EP + 0.0015, 0.002], 2 * R - 0.016, 2 * R - 0.016, normale=(0, 1, 0), haut=(0, 0, -1))
    return o

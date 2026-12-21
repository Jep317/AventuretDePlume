# Une borne de pierre : l'écrit gravé (lot PE, lire de près ; plus tard les plaques des grottes, la cloche).
# Rien n'est gravé ici : étiquette vierge « face », le jeu y grave le texte des fiches. Origine au pied ; +z.
from fabrique.base import Bo, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('borne_pierre', 'Borne de pierre', image=256, mode='assemble', lisse=False)
    K = o.couleurs(pierre='#A39C90', mousse='#6F8B4E')
    o.forme(Bo('pierre', None, V(0, 0.22, 0), V(0.16, 0.22, 0.07), couleur=K['pierre']))
    o.forme(E('dessus', None, V(0, 0.44, 0), V(0.16, 0.05, 0.07), couleur=K['pierre']))
    o.forme(E('mousse', None, V(-0.12, 0.03, 0.05), V(0.06, 0.03, 0.03), couleur=K['mousse']))
    o.etiquette('face', [0, 0.27, 0.0705], 0.26, 0.2)
    o.zone('face', [0, 0.27, 0.07], [0.16, 0.13, 0.04])
    return o

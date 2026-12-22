# Le grand panneau d'une gare, planté de l'autre côté de la voie, plus haut que le train : une étiquette vierge « nom ».
from fabrique.base import Bo, Cy, E, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('train_panneau', 'Le panneau de la gare', image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(fer='#2F4A44', bleu='#2F5F8F', blanc='#FBF6EC', laiton='#E2B53E')
    for s in (-1, 1):
        o.forme(Cy(f'mat{s}', None, V(s * 0.95, -0.1, 0), V(s * 0.95, 2.75, 0), 0.04, couleur=K['fer'], cotes=10))
        o.forme(E(f'boule{s}', None, V(s * 0.95, 2.8, 0), V(0.07, 0.07, 0.07), couleur=K['laiton'], maille=0.4))
    o.forme(Bo('cadre', None, V(0, 2.42, 0.03), V(1.12, 0.26, 0.02), couleur=K['blanc']))
    o.forme(Bo('fond', None, V(0, 2.42, 0.045), V(1.08, 0.22, 0.02), couleur=K['bleu']))
    o.etiquette('nom', [0, 2.42, 0.067], 2.0, 0.38)
    return o

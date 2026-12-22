# La place de la gare, au bout de la rue de Mirabou (Jérémie, 22/12 : « gare devant avec le train qui passe derrière. Comme
# ça on a une vraie place un peu plus grande avec la gare d'un côté ») : la suite du sol de la rue (rue_sol.py, même
# peinture, même repère) au-delà de z = 7, et les abords du quai derrière la gare (x > 13).
from fabrique.base import Bo, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet
from objets.rue_sol import ROND, sol


def decrire():
    o = Objet('rue_gare_sol', 'Sol de la place de la gare', image=2048, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(bord=hexton('pave', 1.9))
    o.forme(Bo('place', None, V(8.0, -0.05, 9.2), V(5.0, 0.05, 2.2), paint=sol))
    o.forme(Bo('quai', None, V(14.7, -0.05, 3.5), V(1.7, 0.05, 7.9), paint=sol))
    for i, (dx, dz, a, b) in enumerate(((0, 0.75, 0.8, 0.05), (0, -0.75, 0.8, 0.05), (0.75, 0, 0.05, 0.7), (-0.75, 0, 0.05, 0.7))):      # le tour de l'arbre
        o.forme(Bo(f'arbre{i}', None, V(ROND[0] + dx, 0.03, ROND[1] + dz), V(a, 0.05, b), couleur=K['bord']))
    return o

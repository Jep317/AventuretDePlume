# Décor du quai : la rive du port, à droite du quai. Le pavé continue le quai ; au bord de l'eau, trois cabanes de
# pêcheurs en planches (22/12, Jérémie : « quelque chose de plus logique » : à cette taille, 1,3 m, et à cet endroit, entre
# le quai et la mer, ce sont des remises de pêcheurs ; les maisons du village sont en haut de la route, quai_route.py).
# Un escalier descend à l'eau. Origine au bord droit du quai (x = 2,6 du quai), au niveau du dessus ; la rive va vers +x.
from fabrique.base import Bo, Cy, V
from fabrique.matieres import hexton
from fabrique.ouvrage import Objet
from objets._quai import cabane, pave
from objets.quai import BORD, DEVANT

LONG = 7.0
Z = BORD - 0.95                     # le milieu des cabanes : au fond, dos à la mer
# x, grandeur, sens (1 : porte à droite), cheminée, puis mur, joint, porte, volet, toit, ombre du toit
CABANES = (
    (2.15, 1.3, 1, False, '#D9A441', '#B07F2C', '#3E7DB8', '#F4F0E6', '#7E6A58', '#65533F'),
    (3.75, 1.42, -1, True, '#A9493A', '#85352A', '#F1E4C6', '#F1E4C6', '#6E7478', '#565C60'),
    (5.35, 1.3, 1, False, '#7FA37A', '#5F8060', '#C8693F', '#E2B04A', '#7E6A58', '#65533F'),
)


def decrire():
    o = Objet('quai_rive', 'La rive du port', image=1024, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(pierre=hexton('pave', 1.9), marche=hexton('pierre', 2.1), poutre=hexton('bois', 1.2), rame=hexton('planche', 2.4), pelle='#C0533A')
    sol = pave(BORD)
    o.forme(Bo('pave', None, V(LONG / 2, -0.3, (BORD + DEVANT) / 2), V(LONG / 2, 0.3, (DEVANT - BORD) / 2), paint=sol))
    # Le quai pavé se prolonge en arrière, le long de l'eau, pour porter les cabanes.
    o.forme(Bo('arriere', None, V(LONG / 2 + 0.7, -0.3, BORD - 0.9), V(LONG / 2 - 0.7, 0.3, 0.9), paint=sol))
    o.forme(Bo('arriere_face', None, V(1.4, -0.3, BORD - 0.9), V(0.002, 0.3, 0.9), couleur=K['pierre']))
    for n, (x, k, sens, cheminee, mur, joint, porte, volet, toit, tuile) in enumerate(CABANES):
        C = o.couleurs(**{f'{m}{n}': c for m, c in dict(mur=mur, joint=joint, porte=porte, volet=volet, toit=toit, tuile=tuile, cadre='#F4F0E6',
                                                       vitre='#9CC7DA', pierre=hexton('pierre', 2.0), brique='#A65A3C', sombre='#2B3A40').items()})
        cabane(o, n, {m[:-1]: c for m, c in C.items() if m.endswith(str(n))}, (x, 0.0, Z), k=k, sens=sens, cheminee=cheminee)
    # Deux rames appuyées contre la première cabane, entre elle et la suivante.
    for i, dx in enumerate((0.0, 0.1)):
        a, b = V(2.88 + dx, 0.0, Z + 0.34), V(2.84 + dx * 0.8, 0.92, Z + 0.1)
        o.forme(Cy(f'rame{i}', None, a, b, 0.014, couleur=K['rame'], cotes=6))
        o.forme(Bo(f'pelle{i}', None, a + (b - a) * 0.93, V(0.04, 0.11, 0.008), couleur=K['pelle']))
    # L'escalier qui descend à l'eau, le long du bord du quai.
    for i in range(4):
        o.forme(Bo(f'marche{i}', None, V(0.15 + i * 0.16, -0.04 - i * 0.07, BORD - 0.12), V(0.08, 0.04, 0.12), couleur=K['marche']))
    return o

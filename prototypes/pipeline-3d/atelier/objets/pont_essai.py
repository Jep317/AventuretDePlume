# Banc d'essai du geste « poser sur un emplacement » (lot PE) : un petit pont sans planches, deux longerons
# où les bouts des planches viennent reposer, cinq emplacements numérotés de l'ouest (-x) vers l'est (+x).
# Ce n'est PAS le pont du moulin (lot PC) : seulement la façon de déclarer des emplacements, que le vrai pont
# reprendra telle quelle. Un emplacement : une prise « place.N » (genre place) dont `centre` est le milieu du
# dessous de la chose posée, `long` la direction de sa longueur, `largeur` la place qu'elle occupe ; avec une
# étiquette du même nom (le numéro ou un nom, écrit par le jeu, jamais peint).
# Origine au sol, au milieu du premier bord (ouest) ; le pont va vers +x. Les berges sont au niveau 0 ; une planche posée
# affleure (on marche dessus comme sur la berge).
from fabrique.base import Bo, V
from fabrique.ouvrage import Objet

N, PAS = 5, 0.14                  # emplacements, écart de l'un à l'autre (planche de 12 cm + 2 cm de jour)
DESSUS = -0.025                   # dessus des longerons : une planche posée affleure le sol des berges (on y marche)
Z0, Z1 = 0.23, 0.275              # les longerons portent les bouts des planches entre |z| = Z0 et Z1


def decrire():
    o = Objet('pont_essai', "Pont d'essai (emplacements)", image=256, mode='assemble', lisse=False)
    K = o.couleurs(bois='#6E4A2E', pierre='#9C9488', craie='#EDE7DA', herbe='#8DB062', eau='#5C9FC4')
    o.decor()
    L = N * PAS + 0.1
    zm, lz = (Z0 + Z1) / 2, (Z1 - Z0) / 2
    for i, s in enumerate((-1, 1)):
        o.forme(Bo(f'longeron{i}', None, V(L / 2 - 0.05, DESSUS - 0.06, s * zm), V(L / 2, 0.06, lz + 0.01), couleur=K['bois'], proxy='meuble', partie='meuble'))
    # Les berges (le pont d'essai apporte son sol : une page sans sol commun) et le lit de la rivière entre elles.
    o.forme(Bo('berge_ouest', None, V(-0.9, -0.1, 0), V(0.9, 0.1, 1.6), couleur=K['herbe']))
    o.forme(Bo('berge_est', None, V(L + 0.85, -0.1, 0), V(0.9, 0.1, 1.6), couleur=K['herbe']))
    o.forme(Bo('lit', None, V(L / 2 - 0.05, -0.24, 0), V(L / 2 + 0.06, 0.04, 1.6), couleur=K['eau']))
    o.forme(Bo('culee', None, V(-0.03, -0.07, 0), V(0.03, 0.045, Z1 + 0.04), couleur=K['pierre']))
    for k in range(N):
        x = 0.07 + k * PAS
        o.prise(f'place.{k}', 'place', centre=[x, DESSUS, 0], long=[0, 0, 1], largeur=0.12)
        o.etiquette(f'place.{k}', [x, DESSUS + 0.0005, Z1 - 0.012], 0.06, 0.03, normale=(0, 1, 0), haut=(-1, 0, 0))
    o.appui('dessus', hauteur=DESSUS, largeur=L, profondeur=2 * Z1)
    return o

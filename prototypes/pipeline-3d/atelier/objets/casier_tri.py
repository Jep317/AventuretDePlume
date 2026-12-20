# Le casier de tri de la poste : un petit meuble à six cases (trois colonnes, deux rangées) où l'on
# glisse une lettre, à la taille du plus petit personnage qui s'en sert (Plume : épaule à 0,48 m).
# Origine au sol, au milieu ; les cases s'ouvrent vers +z.
# Aucun nom n'est peint : chaque case a une étiquette vierge (`etiquettes` dans la fiche, même nom que la fente) où le jeu
# écrit le nom que donnent les fiches de l'histoire. Les cases sont numérotées de gauche à droite, rangée
# du haut d'abord (case.0 à case.5), dans l'ordre où l'histoire les donne.
# Leçon de la poste : un meuble qui sert à Plume se taille d'abord à sa hauteur d'épaule.
import numpy as np

from fabrique.base import Bo, V
from fabrique.ouvrage import Objet

COLS, RANGS = 3, 2
CL, CH, PROF = 0.135, 0.13, 0.22          # une case : largeur, hauteur, profondeur
BAS = 0.33                                # dessus du socle (plancher des cases du bas)
PAROI = 0.012


def decrire():
    o = Objet('casier_tri', 'Casier de tri', image=512, mode='assemble', lisse=False)
    K = o.couleurs(bois='#B07A4F', fonce='#4A3020', tranche='#C99466', etiquette='#F3E6C8', cadre='#8A5A36')
    lx = COLS * CL / 2 + PAROI
    haut = BAS + RANGS * CH + PAROI
    lz = PROF / 2

    def caisse(P):
        col = np.tile(K['bois'], (len(P), 1))
        avant = P[:, 2] > lz - 0.002
        u = (P[:, 0] + COLS * CL / 2) / CL
        v = (P[:, 1] - BAS) / CH
        dans = (u > 0) & (u < COLS) & (v > 0) & (v < RANGS)
        creux = avant & dans & ((u % 1) > 0.06) & ((u % 1) < 0.94) & ((v % 1) > 0.26) & ((v % 1) < 0.94)
        col[creux] = K['fonce']
        # l'étiquette, sous l'ouverture de chaque case (le jeu y pose le nom)
        etiq = avant & dans & ((u % 1) > 0.1) & ((u % 1) < 0.9) & ((v % 1) > 0.03) & ((v % 1) < 0.23)
        col[etiq] = K['etiquette']
        col[avant & dans & ~creux & ~etiq] = K['tranche']
        return col

    # Le socle et la caisse forment un seul bloc pour les volumes : l'ouverture des cases n'existe pas
    # dans les volumes, la lettre y passe par la fente déclarée (comme la boîte aux lettres).
    o.forme(Bo('socle', None, V(0, BAS / 2, 0), V(lx, BAS / 2, lz), couleur=K['cadre'], proxy='meuble', partie='meuble'))
    o.forme(Bo('caisse', None, V(0, BAS + RANGS * CH / 2 + PAROI / 2, 0), V(lx, RANGS * CH / 2 + PAROI / 2, lz), paint=caisse, proxy='meuble', partie='meuble'))
    for r in range(RANGS):
        y0 = BAS + (RANGS - 1 - r) * CH          # rangée du haut d'abord
        for c in range(COLS):
            x = -COLS * CL / 2 + (c + 0.5) * CL
            # La lettre entre à plat, juste au-dessus du plancher de la case.
            o.prise(f'case.{r * COLS + c}', 'fente', centre=[x, y0 + 0.26 * CH + 0.012, lz], entree=[0, 0, -1],
                    largeur=CL * 0.88, hauteur=CH * 0.68)
            o.etiquette(f'case.{r * COLS + c}', [x, y0 + 0.13 * CH, lz + 0.001], CL * 0.8, CH * 0.2)
    o.appui('dessus', hauteur=haut, largeur=2 * lx, profondeur=PROF)
    return o

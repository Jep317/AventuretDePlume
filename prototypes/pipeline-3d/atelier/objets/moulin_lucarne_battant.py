# Un battant de la lucarne du grenier du moulin (lot T1) : un volet de bois plein, accroché à son gond (accroches
# « battant.g » et « battant.d » du moulin). Origine au gond, en bas ; le battant va vers +x (fermé) : la page le
# tourne autour de y pour l'ouvrir (le battant droit est posé avec un lacet d'un demi-tour).
from fabrique.base import Bo, V
from fabrique.ouvrage import Objet
from objets._village import planches
from objets.moulin import LUC_BAS, LUC_HAUT, LUC_L


def decrire():
    o = Objet('moulin_lucarne_battant', 'Un battant de la lucarne du moulin', image=128, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(volet='#7A5232', ferrure='#3D4148')
    h = LUC_HAUT - LUC_BAS
    o.forme(Bo('volet', None, V(LUC_L / 2, h / 2, 0), V(LUC_L / 2, h / 2, 0.012), paint=planches(K['volet'], K['volet'] * 0.72, axe=1, pas=0.07, part=0.15)))
    for k, y in enumerate((0.08, h - 0.08)):
        o.forme(Bo(f'penture{k}', None, V(LUC_L * 0.4, y, 0.014), V(LUC_L * 0.4, 0.012, 0.004), couleur=K['ferrure']))
    return o

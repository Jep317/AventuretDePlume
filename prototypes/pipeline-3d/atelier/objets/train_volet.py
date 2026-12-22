# Le volet d'un wagon (train_wagon) : il s'enroule vers le haut (la page le réduit sous le linteau). Origine : celle du wagon.
from fabrique.base import Bo, Cy, V
from fabrique.ouvrage import Objet
from objets.train_wagon import LINTEAU, OUV, SEUIL, Z, lames


def decrire():
    o = Objet('train_volet', 'Le volet d\'un wagon', image=256, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(bois='#E0B26E', bois_f='#B98A4A', laiton='#E2B53E')
    m, d = (SEUIL + LINTEAU) / 2, (LINTEAU - SEUIL) / 2
    o.forme(Bo('volet', None, V(0, m, Z - 0.03), V(OUV - 0.012, d, 0.012), paint=lames(K['bois'], K['bois_f'], 1, 0.09)))
    o.forme(Cy('poignee', None, V(-0.1, SEUIL + 0.09, Z - 0.005), V(0.1, SEUIL + 0.09, Z - 0.005), 0.014, couleur=K['laiton'], cotes=8))
    return o

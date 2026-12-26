# Le volet d'un wagon (train_wagon) : il s'enroule vers le haut (la page le réduit sous le linteau). Origine : celle du wagon.
from fabrique.base import Bo, Cy, V
from fabrique.ouvrage import Objet
from objets.train_wagon import LINTEAU, OUV, SEUIL, Z, lames


def volet(o, x=0.0, n=''):
    """Le volet baissé d'un wagon dont le milieu est en `x`."""
    K = o.couleurs(volet='#E0B26E', volet_f='#B98A4A', poignee='#E2B53E')
    m, d = (SEUIL + LINTEAU) / 2, (LINTEAU - SEUIL) / 2
    o.forme(Bo(f'{n}volet', None, V(x, m, Z - 0.03), V(OUV - 0.012, d, 0.012), paint=lames(K['volet'], K['volet_f'], 1, 0.09)))
    o.forme(Cy(f'{n}poignee', None, V(x - 0.1, SEUIL + 0.09, Z - 0.005), V(x + 0.1, SEUIL + 0.09, Z - 0.005), 0.014, couleur=K['poignee'], cotes=8))


def decrire():
    o = Objet('train_volet', 'Le volet d\'un wagon', image=256, mode='assemble', lisse=False)
    o.decor()
    volet(o)
    return o

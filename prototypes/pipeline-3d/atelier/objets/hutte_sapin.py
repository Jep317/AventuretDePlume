# Un sapin de la forêt de la rive est : tronc court, étages de branches en cônes. Origine au pied.
from fabrique.base import Cy, V
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('hutte_sapin', 'Un sapin', image=128, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(tronc='#5A4030', f1='#2F6A3E', f2='#3A7A48', f3='#285E36')
    o.forme(Cy('tronc', None, V(0, -0.1, 0), V(0, 0.8, 0), 0.14, 0.1, couleur=K['tronc'], cotes=7))
    for i, (y, r, h) in enumerate(((0.5, 1.15, 1.6), (1.4, 0.9, 1.4), (2.2, 0.65, 1.2), (2.9, 0.4, 1.0))):
        o.forme(Cy(f'etage{i}', None, V(0, y, 0), V(0, y + h, 0), r, 0.02, couleur=(K['f1'], K['f2'], K['f3'], K['f2'])[i], cotes=9))
    return o

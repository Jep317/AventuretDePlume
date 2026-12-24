# La loupe de Barnabé (lot ED1) : un gros verre rond cerclé de laiton, un manche de bois. Couchée comme les papiers du
# tableau (_enquete.py) : la face regarde +y, le manche vers +z ; elle pend à son clou par l'anneau du haut (-z).
# Origine au milieu du verre, au dos.
from fabrique.base import C, Cy, E, T, V
from fabrique.ouvrage import Objet

R = 0.05


def decrire():
    o = Objet('qg_loupe', 'La loupe de Barnabé', image=256, mode='assemble', lisse=True)
    K = o.couleurs(laiton='#C9A040', verre='#CFE6EC', reflet='#F4FBFC', manche='#6E4A2E', bout='#4A2F1C')
    y = 0.012
    o.forme(Cy('verre', None, V(0, y - 0.003, 0), V(0, y + 0.003, 0), R - 0.003, couleur=K['verre'], cotes=28))
    o.forme(E('reflet', None, V(-0.017, y + 0.0032, -0.018), V(0.014, 0.0006, 0.007), couleur=K['reflet'], maille=0.4))
    o.forme(T('cercle', None, V(0, y, 0), R, 0.006, couleur=K['laiton']))
    o.forme(C('col', None, V(0, y, R), V(0, y, R + 0.022), 0.007, couleur=K['laiton'], maille=0.4))
    o.forme(C('manche', None, V(0, y, R + 0.026), V(0, y, R + 0.1), 0.0095, 0.012, couleur=K['manche'], maille=0.5, proxy='objet', partie='objet'))
    o.forme(E('bout', None, V(0, y, R + 0.108), V(0.012, 0.012, 0.007), couleur=K['bout'], maille=0.4))
    o.info['pose'] = dict(hauteur=0.0)
    return o

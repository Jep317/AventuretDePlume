# Une grosse poutre du vieux pont, emportée par la crue (lot T2 du pont, chantier du barrage) : la base du barrage
# d'après le plan de Firmin (« grosse poutre en bas »). Équarrie à la hache, grisée par l'eau, fendue au bout, avec les
# entailles où reposaient les planches du pont et quelques boulons rouillés. Couchée le long de x, origine au milieu
# du dessous (posée : origine sur l'emplacement « en-bas » du barrage). Les castors la tirent et la poussent dans l'eau
# par ses deux bouts (prises « bout.L », « bout.R », main à plat sur le dessus) ; Copeau la taille à un bout.
# C'est une des poutres que se disputent Augustin et Firmin : même bois, mêmes ferrures (_poutres.py).
import numpy as np

from fabrique.base import Bo, C, Cy, E, V, Rx, Ry
from fabrique.ouvrage import Objet
from objets._hutte import POUTRE_H, POUTRE_L, POUTRE_LONG
from objets._poutres import bois_vieux, couleurs


def decrire():
    o = Objet('barrage_poutre', 'Une grosse poutre du vieux pont', image=512, mode='assemble', lisse=False, tris=2500)
    # Le bois, les ferrures et le bout éclaté des poutres de la dispute (_poutres.py) : on la reconnaît (22/12).
    K = couleurs(o)
    K.update(o.couleurs(bout='#C9B28C', cerne='#9C8462', rouille='#8A4E2A', mousse='#5E7A3C'))
    K['fente'] = K['veine']                # (couchée, les fentes de _poutres.py feraient de grands carrés sombres)
    h, l, L = POUTRE_H, POUTRE_L, POUTRE_LONG
    peint = bois_vieux(K)
    # Le corps : une boîte un peu irrégulière (trois tronçons légèrement décalés : elle a été taillée à la main).
    n = 3
    for i in range(n):
        x0 = -L / 2 + i * L / n
        o.forme(Bo(f'corps{i}', None, V(x0 + L / (2 * n), h / 2 + (0.004 if i == 1 else 0), (i - 1) * 0.004),
                   V(L / (2 * n) + 0.004, h / 2 - (0.003 if i == 1 else 0), l / 2), paint=peint, proxy='objet', partie='objet'))

    # Les bouts : le bois de bout clair, cerné ; celui de gauche fendu par la crue.
    def bout(P):
        r = np.hypot(P[:, 1] - h / 2, P[:, 2])
        col = np.tile(K['bout'], (len(P), 1))
        col[(np.sin(r * 140) > 0.55)] = K['cerne']
        return col
    for s in (-1, 1):
        o.forme(Bo(f'bout{s}', None, V(s * (L / 2 + 0.001), h / 2, 0), V(0.006, h / 2 - 0.006, l / 2 - 0.006), paint=bout))
    o.forme(Bo('fente', None, V(-L / 2 + 0.12, h * 0.62, 0.02), V(0.13, 0.006, 0.004), couleur='#3A3026'))
    for i, x in enumerate((-L * 0.22, L * 0.22)):
        o.forme(Bo(f'fer{i}', None, V(x, h / 2, 0), V(0.025, h / 2 + 0.007, l / 2 + 0.007), couleur=K['fer']))
    for i, (y, z, e) in enumerate(((0.19, -0.05, 0.12), (0.08, 0.04, 0.08), (0.15, 0.07, 0.1))):
        o.forme(Bo(f'echarde{i}', None, V(L / 2 + e / 2, y, z), V(e / 2 + 0.02, 0.018, 0.014), couleur=K['clair']))
    # Des boulons rouillés qui dépassent sur le côté, et de la mousse au ras de l'eau.
    for i, x in enumerate((-1.9, -0.4, 1.1, 2.3)):
        o.forme(Cy(f'boulon{i}', None, V(x, h * 0.55, l / 2 - 0.005), V(x, h * 0.55, l / 2 + 0.022), 0.016, couleur=K['rouille'], cotes=6))
    rng = np.random.default_rng(5)
    for i in range(7):
        x = rng.uniform(-L / 2 + 0.2, L / 2 - 0.2)
        o.forme(E(f'mousse{i}', None, V(x, 0.03, l / 2), V(rng.uniform(0.08, 0.18), 0.03, 0.012), couleur=K['mousse'], maille=0.3))
    # Les deux bouts où l'on tire et pousse (main à plat sur le dessus, près du bout).
    for nom, s in (('bout.L', -1), ('bout.R', 1)):
        o.prise(nom, 'paume', centre=[s * (L / 2 - 0.15), h, 0], rayon=l / 2)
    o.info['pose'] = dict(hauteur=0.0)
    return o

# Un fagot de branches, couché, pour le barrage des castors (défi liste-des-fagots : trois de saule, deux de
# sureau, un de bouleau). Les six fagots du tas sont IDENTIQUES : seule l'étiquette de bois qui pend devant
# dit leur bois, et elle est écrite par le jeu (étiquette vierge « nom », en lettres d'imprimerie), jamais
# peinte ici. Couché le long de z, origine au sol sous son milieu ; l'étiquette pend devant (+z).
# Prise à deux mains par les liens (geste commun « porter un objet encombrant », lot PE).
import numpy as np

from fabrique.base import Bo, C, Cy, T, V, Rx
from fabrique.ouvrage import Objet

LONG = 1.0                  # longueur du fagot
RAY = 0.13                  # son rayon
LIENS = (-0.3, 0.3)         # les deux liens (z)


def decrire():
    o = Objet('hutte_fagot', 'Un fagot de branches', image=256, mode='assemble', lisse=False)
    K = o.couleurs(ecorce='#7E7350', ecorce2='#94885C', coupe='#E3D3A6', coeur='#B59A62', lien='#C9AE72',
                   bois='#C8A56E', bord='#8A6A42', ficelle='#D8C49A')
    rng = np.random.default_rng(7)
    y0 = RAY

    def coupe(P):
        # les bouts coupés sont clairs, avec un cœur plus sombre ; le reste est de l'écorce
        bout = np.abs(P[:, 2]) > LONG / 2 - 0.012
        col = np.where(bout[:, None], K['coupe'], K['ecorce'])
        return col
    # Le cœur du fagot : le volume que le contrôle surveillera quand on le porte.
    o.forme(Cy('coeur', None, V(0, y0, -LONG / 2 + 0.03), V(0, y0, LONG / 2 - 0.03), RAY * 0.78,
               couleur=K['ecorce'], cotes=10, proxy='objet', partie='objet'))
    # Les branches : une au milieu, deux couronnes autour ; un peu décalées, de longueurs inégales.
    n = 0
    for anneau, (r, k) in enumerate(((0.0, 1), (0.055, 6), (0.1, 10))):
        for i in range(k):
            a = i / k * 2 * np.pi + anneau * 0.4
            x, y = r * np.cos(a), y0 + r * np.sin(a)
            d = rng.uniform(-0.04, 0.04)
            ra = rng.uniform(0.022, 0.032)
            o.forme(Cy(f'branche{n}', None, V(x, y, -LONG / 2 + d), V(x + rng.uniform(-0.01, 0.01), y, LONG / 2 + d),
                       ra, paint=coupe if n % 2 else (lambda P: np.where((np.abs(P[:, 2]) > LONG / 2 - 0.05)[:, None], K['coupe'], K['ecorce2'])),
                       cotes=7))
            n += 1
    # Quelques rameaux qui dépassent (sinon on dirait un tuyau).
    for i in range(5):
        a = rng.uniform(0, 2 * np.pi)
        z = rng.uniform(-0.4, 0.4)
        p = V(np.cos(a) * RAY * 0.9, y0 + np.sin(a) * RAY * 0.9, z)
        q = p + V(np.cos(a) * 0.09, np.sin(a) * 0.06 + 0.02, 0.12)
        o.forme(C(f'rameau{i}', None, p, q, 0.008, couleur=K['ecorce2'], maille=0.3))
    # Les deux liens d'écorce tressée.
    for i, z in enumerate(LIENS):
        o.forme(T(f'lien{i}', None, V(0, y0, z), RAY + 0.004, 0.014, R=Rx(np.pi / 2), couleur=K['lien'], maille=0.5))
    # L'étiquette de bois, pendue au lien de devant par une ficelle, tournée vers +z.
    tz = LONG / 2 + 0.03
    ty = y0 - 0.005
    o.forme(C('ficelle', None, V(0, y0 + RAY + 0.004, LIENS[1]), V(0, ty + 0.05, tz), 0.004, couleur=K['ficelle'], maille=0.3))

    def plaquette(P):
        col = np.tile(K['bois'], (len(P), 1))
        col[(np.abs(P[:, 0]) > 0.082) | (np.abs(P[:, 1] - ty) > 0.04)] = K['bord']
        return col
    o.forme(Bo('etiquette', None, V(0, ty, tz), V(0.09, 0.048, 0.006), paint=plaquette))
    o.etiquette('nom', [0, ty, tz + 0.0065], 0.15, 0.075)
    o.prise('liens', 'deux-mains', centre=[0, y0, 0], ecart=LIENS[1] - LIENS[0], largeur=2 * RAY, hauteur=2 * RAY, profondeur=LONG,
            mains=dict(L=dict(point=[0, y0 + RAY, LIENS[0]], paume=[0, -1, 0]), R=dict(point=[0, y0 + RAY, LIENS[1]], paume=[0, -1, 0])))
    o.info['pose'] = dict(hauteur=0.0)
    return o

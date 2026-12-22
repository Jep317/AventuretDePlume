# La gare de Mirabou, de près (au sud de la voie, façade vers la place, +z ; le quai et le train passent DERRIÈRE, -z) : bâtiment de crépi clair, porte et fenêtres à
# volets, marquise de fer, jardinières, et la tour à horloge (cadran sans chiffres : l'horloge détraquée est un autre
# chapitre). Mêmes matières que riviere_village, où elle se voyait de loin. Origine : le milieu de la façade, au sol.
import numpy as np

from fabrique.base import Bo, Cy, E, V, Rx
from fabrique.ouvrage import Objet


def decrire():
    o = Objet('train_gare', 'La gare de Mirabou', image=1024, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(mur='#F0DFBC', mur_f='#DDC79C', pierre='#CFC5B2', pierre_f='#B4A88F', toit='#B8573C', toit_f='#96432C', ardoise='#5E6670', porte='#2F6E5A',
                   verre='#BFE0EC', cadre='#FBF6EC', fer='#2F4A44', cadran='#FBF6EC', noir='#2A2C30', feuille='#5B8F45', rouge='#D9503F', rose='#EFA0A8', bois='#8A5A35')

    def crepi(P):
        col = np.tile(K['mur'], (len(P), 1))
        col[np.sin(P[:, 0] * 9) * np.sin(P[:, 1] * 11 + P[:, 2] * 7) > 0.75] = K['mur_f']
        return col

    def pierres(P):
        col = np.tile(K['pierre'], (len(P), 1))
        rang = np.floor(P[:, 1] / 0.28)
        col[(((P[:, 0] + P[:, 2] + rang * 0.2) / 0.5) % 1 < 0.06) | ((P[:, 1] / 0.28) % 1 < 0.1)] = K['pierre_f']
        return col

    def tuiles(P):
        col = np.tile(K['toit'], (len(P), 1))
        col[((P[:, 0] / 0.2) % 1 < 0.18) | (((P[:, 1] + 0.3 * P[:, 2]) / 0.26) % 1 < 0.14)] = K['toit_f']
        return col
    o.forme(Bo('socle', None, V(0, 0.2, -1.3), V(3.3, 0.2, 1.35), paint=pierres))
    o.forme(Bo('murs', None, V(0, 1.55, -1.3), V(3.2, 1.2, 1.25), paint=crepi))
    o.forme(Bo('bandeau', None, V(0, 2.72, -1.3), V(3.28, 0.06, 1.33), couleur=K['cadre']))
    for s, a in ((1, 0.62), (-1, -0.62)):
        o.forme(Bo(f'toit{s}', None, V(0, 3.24, -1.3 + s * 0.74), V(3.45, 0.05, 0.98), R=Rx(a), paint=tuiles))
    for k in range(5):                                              # les pignons, en marches fines
        for s in (-1, 1):
            o.forme(Bo(f'pignon{k}{s}', None, V(s * 3.1, 2.86 + k * 0.17, -1.3), V(0.09, 0.09, 1.12 - k * 0.235), couleur=K['mur']))
    o.forme(Bo('cheminee', None, V(-2.0, 3.8, -1.75), V(0.18, 0.42, 0.18), paint=pierres))
    # Les deux façades, la place (+z) et le quai (-z) : la porte vitrée au milieu, deux fenêtres à volets de chaque côté.
    # `f(z)` : la profondeur devant le mur de cette façade, dans le repère de l'objet.
    for c, sens, mur in (('', 1, -0.05), ('q', -1, -2.55)):
        def f(z, mur=mur, sens=sens):
            return mur + sens * z
        o.forme(Bo(f'porte{c}', None, V(0, 1.12, f(0.01)), V(0.46, 0.92, 0.03), couleur=K['porte']))
        for s in (-1, 1):
            o.forme(Bo(f'vitre_porte{c}{s}', None, V(s * 0.21, 1.35, f(0.045)), V(0.15, 0.5, 0.012), couleur=K['verre']))
        for i, x in enumerate((-2.35, -1.3, 1.3, 2.35)):
            o.forme(Bo(f'fen{c}{i}', None, V(x, 1.5, f(0.01)), V(0.27, 0.46, 0.03), couleur=K['cadre']))
            for s in (-1, 1):
                o.forme(Bo(f'carreau{c}{i}{s}', None, V(x + s * 0.125, 1.5, f(0.045)), V(0.1, 0.4, 0.012), couleur=K['verre']))
                o.forme(Bo(f'volet{c}{i}{s}', None, V(x + s * 0.39, 1.5, f(0.03)), V(0.1, 0.46, 0.02), couleur=K['porte']))
            if c:
                continue
            o.forme(Bo(f'jardin{i}', None, V(x, 0.95, 0.06), V(0.32, 0.07, 0.08), couleur=K['bois']))
            for j in range(5):
                o.forme(E(f'fleur{i}{j}', None, V(x - 0.24 + j * 0.12, 1.06, 0.07), V(0.065, 0.055, 0.065), couleur=(K['rouge'], K['feuille'], K['rose'])[j % 3], maille=0.4))
        # la marquise (sur des colonnes côté place, accrochée au mur côté quai : rien ne gêne le quai)
        o.forme(Bo(f'marquise{c}', None, V(0, 2.4, f(0.47)), V(3.0, 0.03, 0.5), R=Rx(sens * 0.12), couleur=K['porte']))
        for k in range(24):
            o.forme(Bo(f'feston{c}{k}', None, V(-2.88 + k * 0.25, 2.27 - 0.02 * (k % 2), f(0.96)), V(0.1, 0.06, 0.01), couleur=K['cadre'] if k % 2 else K['rouge']))
    for x in (-2.8, -0.95, 0.95, 2.8):
        o.forme(Cy(f'colonne{x}', None, V(x, 0, 0.82), V(x, 2.34, 0.82), 0.035, couleur=K['fer'], cotes=10))
    # la tour à horloge
    tx, tz = 4.05, -1.3
    o.forme(Bo('tour', None, V(tx, 2.7, tz), V(0.78, 2.7, 0.78), paint=pierres))
    o.forme(Bo('corniche', None, V(tx, 5.45, tz), V(0.9, 0.08, 0.9), couleur=K['cadre']))
    for k in range(7):
        r = 0.86 * (1 - k / 7)
        o.forme(Bo(f'flechon{k}', None, V(tx, 5.63 + k * 0.2, tz), V(r, 0.105, r), couleur=K['ardoise'] * (1 - 0.05 * (k % 2))))
    o.forme(Cy('fleche', None, V(tx, 6.9, tz), V(tx, 7.5, tz), 0.035, 0.0, couleur=K['noir'], cotes=6))

    def cadran(P, sens):
        col = np.tile(K['cadran'], (len(P), 1))
        u, v = sens * (P[:, 0] - tx), P[:, 1] - 4.6
        a, r = np.arctan2(u, v), np.hypot(u, v)
        col[r > 0.5] = K['noir']
        col[(r > 0.38) & (r < 0.46) & ((a * 6 / np.pi + 0.09) % 1 < 0.18)] = K['noir']
        for ang, long, large in ((-1.05, 0.26, 0.03), (0.0, 0.38, 0.022)):
            le, tr = u * np.sin(ang) + v * np.cos(ang), np.abs(u * np.cos(ang) - v * np.sin(ang))
            col[(le > -0.05) & (le < long) & (tr < large)] = K['noir']
        return col
    for c, sens in (('', 1), ('q', -1)):                            # l'heure se lit de la place et du quai
        o.forme(Cy(f'cadran{c}', None, V(tx, 4.6, tz + sens * 0.76), V(tx, 4.6, tz + sens * 0.83), 0.55, paint=lambda P, s=sens: cadran(P, s), cotes=36, maille=0.03))
    return o

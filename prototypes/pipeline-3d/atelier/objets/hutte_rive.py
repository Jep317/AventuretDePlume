# Le sol du lieu de la hutte : les deux berges de la rivière (herbe sur le dessus, terre sur les pentes), le
# lit de la rivière, et derrière le barrage le lac des castors qui s'élargit vers la droite. Les galets du
# bord, quelques pierres dans le lit. L'eau n'est pas ici : la page la pose (src/eau.ts).
# Origine : le repère du lieu (voir objets/_hutte.py). On marche sur la rive ouest (y = 0).
import numpy as np

from fabrique.base import Bo, E, V, Rx, Rz
from fabrique.ouvrage import Objet
from fabrique.matieres import hexton, pierre
from objets._hutte import BOSSES, BZ, EST, FOND, LAC_X, RAPIDE, RIV, ROCHERS, terre

AV, AR = 14.0, -30.0        # le sol va de z = AR (le fond) à z = AV (devant)
PENTE = 0.7                 # la pente des berges (rad depuis la verticale)


def decrire():
    o = Objet('hutte_rive', 'Les berges de la rivière, le lac des castors', image=2048, mode='assemble', lisse=False)
    o.decor()
    K = o.couleurs(lit=hexton('terre', 0.4), galet=hexton('pierre', 2.2), galet2=hexton('pierre', 1.5))
    sol = terre()
    roche = pierre(0.4)                         # rochers, blocs, affleurements : la pierre commune

    def plateau(nom, x0, x1, z0, z1, haut=0.0):
        o.forme(Bo(nom, None, V((x0 + x1) / 2, haut - 0.5 - haut / 2, (z0 + z1) / 2), V((x1 - x0) / 2, 0.5 + haut / 2, (z1 - z0) / 2), paint=sol))

    def talus(nom, x, z0, z1, s, haut=0.0):
        """Une pente de berge le long de z, au bord x, qui descend vers le lit du côté s (+1 : vers +x)."""
        h = haut - FOND + 0.1
        l = h / np.cos(PENTE)
        x = x - s * np.tan(PENTE) * haut
        c = V(x + s * np.sin(PENTE) * l / 2 - s * 0.02, haut - h / 2, (z0 + z1) / 2)
        o.forme(Bo(nom, None, c, V(0.12, l / 2, (z1 - z0) / 2), R=Rz(s * PENTE), paint=sol))
    # Rive ouest, d'un bout à l'autre ; rive est devant le barrage ; derrière, elle recule pour faire le lac.
    plateau('ouest', -40.0, -RIV - 0.55, AR, AV)
    talus('talus_ouest', -RIV - 0.6, AR, AV, 1)
    # La rive est est plus haute que la rive ouest (EST) : deux niveaux de part et d'autre de l'eau.
    xe = RIV + 0.55 + np.tan(PENTE) * EST
    plateau('est', xe, 40.0, BZ - 0.35, AV, EST)
    talus('talus_est', RIV + 0.6 + np.tan(PENTE) * EST, BZ - 0.35, AV, -1, EST)
    plateau('est_lac', LAC_X + 0.55, 40.0, AR, BZ - 0.35, EST)
    talus('talus_lac', LAC_X + 0.6, AR, BZ - 0.35, -1, EST)
    # Le bord du lac, côté barrage : une pente de la rive est (x de RIV à LAC_X) qui descend vers le fond (-z).
    h = EST - FOND + 0.1
    l = h / np.cos(PENTE)
    o.forme(Bo('talus_digue', None, V((RIV + LAC_X) / 2 + 0.3, EST - h / 2, BZ - 0.35 - np.sin(PENTE) * l / 2 + 0.02),
               V((LAC_X - RIV) / 2 + 0.6, l / 2, 0.12), R=Rx(PENTE), paint=sol))
    # Le lit de la rivière et le fond du lac.
    o.forme(Bo('lit', None, V((-RIV + LAC_X) / 2, FOND - 0.1, (AR + AV) / 2), V((LAC_X + RIV) / 2 + 1.0, 0.1, (AV - AR) / 2), couleur=K['lit']))
    # Des galets au pied des berges et quelques pierres dans le lit (en aval, l'eau est peu profonde).
    g = np.random.default_rng(4)
    for i in range(26):
        s = -1 if i % 2 else 1
        z = g.uniform(BZ + 0.8, AV - 2)
        x = s * (RIV + g.uniform(-0.25, 0.1))
        r = g.uniform(0.08, 0.18)
        o.forme(E(f'galet{i}', None, V(x, FOND + r * 0.7 + 0.2, z), V(r, r * 0.6, r * 0.9), couleur=K['galet'] if i % 3 else K['galet2'], maille=0.3))
    for i in range(7):
        x, z, r = g.uniform(-RIV + 0.6, RIV - 0.6), g.uniform(BZ + 1.5, AV - 3), g.uniform(0.15, 0.28)
        o.forme(E(f'pierre{i}', None, V(x, FOND + r * 0.5, z), V(r, r * 0.75, r * 0.85), couleur=K['galet2'], maille=0.3))
    # Des mottes d'herbe qui débordent du bord des berges : le bord n'est plus une ligne droite.
    for i in range(44):
        s = -1 if i % 2 else 1
        z = g.uniform(AR + 8, AV - 1)
        if s > 0 and z < BZ - 0.35:
            x = LAC_X + 0.55
        elif s > 0:
            x = RIV + 0.55
        else:
            x = -RIV - 0.55
        r = g.uniform(0.35, 0.8)
        if s > 0:
            x += np.tan(PENTE) * EST
        o.forme(E(f'motte{i}', None, V(x - s * g.uniform(-0.1, 0.15), (EST if s > 0 else 0.0) - 0.06, z), V(r * 0.6, 0.12, r), paint=sol, maille=0.2))   # même nappe que la berge : le bord se casse sans plaque
    # Le relief : des bosses d'herbe et de terre (BOSSES), quelques affleurements de roche dessus.
    for i, (cx, cy, cz, rx, ry, rz) in enumerate(BOSSES):
        o.forme(E(f'bosse{i}', None, V(cx, cy, cz), V(rx, ry, rz), paint=sol, maille=0.3))
        for k in range(2):
            a = g.uniform(0, 2 * np.pi)
            px, pz = cx + np.cos(a) * rx * 0.5, cz + np.sin(a) * rz * 0.5
            py = cy + ry * np.sqrt(max(0.0, 1 - 0.25)) - 0.15
            r = g.uniform(0.35, 0.7)
            o.forme(E(f'roc{i}_{k}', None, V(px, py, pz), V(r, r * 0.6, r * 0.8), paint=roche, maille=0.25))
    # La rive est est rocheuse au bord de l'eau, devant le barrage : de gros blocs en falaise basse.
    for i, z in enumerate(np.arange(BZ + 0.9, AV - 2, 1.1)):
        r = g.uniform(0.45, 0.75)
        o.forme(E(f'bloc{i}', None, V(RIV + 0.75 + g.uniform(-0.1, 0.25), r * 0.45 - 0.1, z), V(r * 0.8, r * 0.75, r * 0.7),
                  paint=roche, maille=0.25))
    # Les rochers qui sortent de l'eau en aval, et la petite marche du rapide (une rangée de pierres plates).
    for i, (x, z, r) in enumerate(ROCHERS):
        o.forme(E(f'rocher{i}', None, V(x, FOND + r * 1.1, z), V(r * 1.2, r * 1.25, r), paint=pierre(0.4), maille=0.3))
    for i, x in enumerate(np.arange(-RIV + 0.2, RIV, 0.55)):
        o.forme(E(f'marche{i}', None, V(x + g.uniform(-0.08, 0.08), -0.72, RAPIDE + g.uniform(-0.05, 0.1)), V(0.3, 0.1, 0.25), couleur=K['galet'], maille=0.25))
    o.place('plume', (-3.6, 0.6), 1.2)                 # devant le tas de fagots, tournée vers la rivière
    o.place('firmin', (-3.15, -1.75), 0.6)             # au bout du barrage, sur la berge
    o.place('plan', (-4.6, -1.0), 0.9)                 # devant la souche du vieux plan
    o.appui('sol', hauteur=0.0, largeur=12.0, profondeur=20.0, centre=(-9.0, -5.0))
    return o

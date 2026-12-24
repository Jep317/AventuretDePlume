# La place de la gare et la tour de l'horloge (lot HD1 de l'horloge détraquée, 24/12). Le « _ » : ce n'est pas un objet ; chaque
# gare_*.py appelle une fonction d'ici. La gare elle-même reste train_gare.py ; la tour en est sortie : elle se pose où l'on
# veut (scene/rue.decor.json, scene/train.decor.json, src/ile-plan.ts), avec ses aiguilles (ponton_aiguille_*, accroches
# « heures » et « minutes ») et sa porte (gare_tour_porte, accroche « gonds »).
# Aucun écrit n'est peint : le guichet, le catalogue, les colis, la notice sont des étiquettes vierges.
import numpy as np

from fabrique.base import Bo, C, Cy, E, Rx, Ry, Rz, T, V
from fabrique.matieres import bois, hexton, k_nappe, planche, ton
from fabrique.ouvrage import Objet

CREME, VERT, FER, NOIR, LAITON, ARDOISE = '#FBF6EC', '#2F6E5A', '#2F4A44', '#2A2C30', '#C9A243', '#5E6670'

# La tour, vue de dehors
TOUR = 0.78                  # sa demi-largeur
CADRAN_Y, CADRAN_R = 4.6, 0.55
PORTE_L, PORTE_H = 0.36, 1.32          # la porte du pied : demi-largeur, hauteur

# Les engrenages : ceux du mécanisme ont le pas de la roue de douze dents (horloge_roue_douze, lot HD2 : rayon moyen 0,134 m,
# 0,150 au bout des dents, 0,118 au fond des creux, épaisseur 0,03), donc rayon moyen = dents x MODULE ; deux roues voisines
# se touchent à la somme de leurs rayons moyens.
MODULE = 0.134 / 12
CREUX = 0.016                # la demi-hauteur d'une dent
EPAIS = 0.03
CARRE = 0.0125               # le demi-côté de l'axe carré où l'enfant pose la roue


def _objet(ident, nom, image=256, lisse=False, decor=False):
    o = Objet(ident, nom, image=image, mode='assemble', lisse=lisse)
    if decor:
        o.decor()
    return o


def cadran(K, cy, rayon, face, sens=1):
    """La peinture d'un cadran rond tourné vers `sens` z : un tour noir, 60 traits, 12 gros. Les chiffres sont écrits par le jeu."""
    def peindre(P):
        col = np.tile(K['cadran'], (len(P), 1))
        x, y = sens * P[:, 0], P[:, 1] - cy
        r, a = np.hypot(x, y) / rayon, np.arctan2(x, y) / (2 * np.pi) * 60
        d, gros = np.abs(a - np.round(a)), (np.round(a) % 5) == 0
        col[r > 0.93] = K['noir']
        col[(r > 0.84) & (r < 0.9) & (d < 0.12) & ~gros] = K['noir']
        col[(r > 0.76) & (r < 0.9) & (d < 0.3) & gros] = K['noir']
        return col
    return peindre


def pierres(K, x=0.5, y=0.28):
    def peindre(P):
        rang = np.floor(P[:, 1] / y)
        u = (P[:, 0] + P[:, 2] + rang * x * 0.5) / x
        col = K['pierre'] * (1 - 0.05 * ((np.floor(u) * 7 + rang * 3) % 3 == 0))[:, None]
        col[((u % 1) < 0.05) | (((P[:, 1] / y) % 1) < 0.09)] = K['pierre_f']
        return col
    return peindre


def tour():
    """La tour de l'horloge. Origine : le milieu de son pied, au sol ; la place vers +z, le quai vers -z. Deux cadrans."""
    o = _objet('gare_tour', "La tour de l'horloge", 1024, decor=True)
    K = o.couleurs(pierre='#CFC5B2', pierre_f='#B4A88F', cadran=CREME, noir=NOIR, creme=CREME, sombre='#2B2620', laiton=LAITON, ardoise=ARDOISE, marche='#BDB29C', verre='#BFE0EC')
    t, mur = TOUR, pierres(K)
    # le pied s'ouvre côté place : deux jambages et le dessus, le fond sombre derrière
    b = (t - PORTE_L) / 2
    o.forme(Bo('pied', None, V(0, PORTE_H / 2, -0.12), V(t, PORTE_H / 2, t - 0.12), paint=mur))
    for s in (-1, 1):
        o.forme(Bo(f'jambage{s}', None, V(s * (PORTE_L + b), PORTE_H / 2, t - 0.12), V(b, PORTE_H / 2, 0.12), paint=mur))
    o.forme(Bo('noir', None, V(0, PORTE_H / 2, t - 0.235), V(PORTE_L, PORTE_H / 2, 0.004), couleur=K['sombre']))
    o.forme(Bo('corps', None, V(0, (5.4 + PORTE_H) / 2, 0), V(t, (5.4 - PORTE_H) / 2, t), paint=mur))
    for s in (-1, 1):
        o.forme(Bo(f'montant{s}', None, V(s * (PORTE_L + 0.045), PORTE_H / 2, t + 0.02), V(0.045, PORTE_H / 2, 0.03), couleur=K['creme']))
    o.forme(Bo('linteau', None, V(0, PORTE_H + 0.05, t + 0.03), V(PORTE_L + 0.14, 0.055, 0.045), couleur=K['creme']))
    o.forme(Bo('marche', None, V(0, 0.03, t + 0.13), V(PORTE_L + 0.16, 0.05, 0.13), couleur=K['marche']))
    # une chaîne de pierre aux angles, deux petites fenêtres où passe l'escalier, une ceinture sous le cadran
    for k in range(13):
        for sx in (-1, 1):
            for sz in (-1, 1):
                w = 0.13 if k % 2 else 0.19
                o.forme(Bo(f'angle{k}{sx}{sz}', None, V(sx * (t - w + 0.025), 0.28 + k * 0.405, sz * (t - 0.32 + w + 0.025)), V(w, 0.15, 0.32 - w), couleur=K['creme'] * 0.93))
    for sz in (-1, 1):
        for i, y in enumerate((2.0, 3.05)):
            o.forme(Bo(f'cadre{i}{sz}', None, V(0, y, sz * (t + 0.005)), V(0.15, 0.28, 0.03), couleur=K['creme']))
            o.forme(Bo(f'vitre{i}{sz}', None, V(0, y, sz * (t + 0.03)), V(0.1, 0.22, 0.012), couleur=K['verre'] * 0.8))
        o.forme(Cy(f'cadran{sz}', None, V(0, CADRAN_Y, sz * (t - 0.02)), V(0, CADRAN_Y, sz * (t + 0.05)), CADRAN_R, paint=cadran(K, CADRAN_Y, CADRAN_R, t, sz), cotes=48, maille=0.03))
        o.forme(T(f'cercle{sz}', None, V(0, CADRAN_Y, sz * (t + 0.05)), CADRAN_R + 0.02, 0.035, R=Rx(np.pi / 2), couleur=K['laiton'], maille=0.6))
    o.forme(Bo('ceinture', None, V(0, 3.78, 0), V(t + 0.07, 0.06, t + 0.07), couleur=K['creme']))
    o.forme(Bo('corniche', None, V(0, 5.45, 0), V(t + 0.12, 0.08, t + 0.12), couleur=K['creme']))
    for k in range(9):
        r = 0.88 * (1 - k / 9)
        o.forme(Bo(f'flechon{k}', None, V(0, 5.6 + k * 0.17, 0), V(r, 0.09, r), couleur=K['ardoise'] * (1 - 0.07 * (k % 2))))
    o.forme(Cy('fleche', None, V(0, 7.0, 0), V(0, 7.55, 0), 0.035, 0.0, couleur=K['laiton'], cotes=6))
    o.forme(E('boule', None, V(0, 7.08, 0), V(0.075, 0.075, 0.075), couleur=K['laiton'], maille=0.5))
    face = t + 0.05
    o.etiquette('cadran', [0, CADRAN_Y, face + 0.002], 2 * CADRAN_R * 0.74, 2 * CADRAN_R * 0.74)
    o.etiquette('cadran.quai', [0, CADRAN_Y, -face - 0.002], 2 * CADRAN_R * 0.74, 2 * CADRAN_R * 0.74, normale=[0, 0, -1])
    for nom, dz in (('heures', 0.012), ('minutes', 0.03)):
        o.accroche(nom, [0, CADRAN_Y, face + dz])
        o.accroche(nom + '.quai', [0, CADRAN_Y, -face - dz], normale=(0, 0, -1))
    o.accroche('gonds', [-PORTE_L, 0, t - 0.03], normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('cadran', [0, CADRAN_Y, face], [CADRAN_R, CADRAN_R, 0.06])
    o.zone('porte', [0, PORTE_H / 2, t], [PORTE_L + 0.08, PORTE_H / 2, 0.12])
    return o


def tour_porte():
    """La porte du pied de la tour. Origine : ses gonds, en bas à gauche ; elle va vers +x et s'ouvre vers la place (+z)."""
    o = _objet('gare_tour_porte', "La porte de la tour de l'horloge", 128)
    K = o.couleurs(porte=VERT, fonce='#24584A', laiton=LAITON, verre='#F4D890')
    l, h = PORTE_L * 2, PORTE_H
    o.forme(Bo('battant', None, V(l / 2, h / 2 + 0.03, 0), V(l / 2 - 0.006, h / 2 - 0.035, 0.022), couleur=K['porte'], proxy='objet'))
    for i, (y, d) in enumerate(((0.36, 0.22), (0.98, 0.2))):
        o.forme(Bo(f'panneau{i}', None, V(l / 2, y, 0.022), V(l / 2 - 0.1, d, 0.012), couleur=K['verre'] if i else K['fonce']))
    o.forme(Bo('croisillon', None, V(l / 2, 0.98, 0.034), V(0.014, 0.2, 0.01), couleur=K['porte']))
    o.forme(E('poignee', None, V(l - 0.09, 0.64, 0.05), V(0.032, 0.032, 0.032), couleur=K['laiton'], maille=0.5))
    for y in (0.25, 1.12):
        o.forme(Cy(f'gond{y}', None, V(0, y - 0.05, 0.01), V(0, y + 0.05, 0.01), 0.018, couleur=K['laiton'], cotes=8))
    return o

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


# ─── La place : le guichet, le catalogue, la table d'Hector, le quai des colis ───────────────────────────────────────────

def guichet():
    """Le guichet, contre la façade de la gare (il en couvre une fenêtre). Origine : au pied du mur, il s'avance vers +z."""
    o = _objet('gare_guichet', 'Le guichet de la gare', 512, decor=True)
    K = o.couleurs(vert=VERT, fonce='#24584A', creme=CREME, sombre='#3A2F26', laiton=LAITON, casier='#8A5A35', papier='#F3E7C8', rouge='#D9503F')
    o.forme(Bo('bas', None, V(0, 0.3, 0.11), V(0.5, 0.3, 0.11), couleur=K['vert']))
    for x in (-0.25, 0.25):
        o.forme(Bo(f'panneau{x}', None, V(x, 0.3, 0.222), V(0.19, 0.2, 0.01), couleur=K['fonce']))
    o.forme(Bo('comptoir', None, V(0, 0.625, 0.17), V(0.56, 0.025, 0.2), paint=planche()))
    # la baie : le fond sombre du bureau, des casiers à billets, deux montants
    o.forme(Bo('fond', None, V(0, 1.12, 0.02), V(0.42, 0.47, 0.01), couleur=K['sombre']))
    for i in range(4):
        for j in range(2):
            o.forme(Bo(f'case{i}{j}', None, V(-0.29 + i * 0.193, 1.2 + j * 0.2, 0.035), V(0.085, 0.085, 0.008), couleur=K['casier']))
            o.forme(Bo(f'billet{i}{j}', None, V(-0.29 + i * 0.193, 1.17 + j * 0.2, 0.05), V(0.05, 0.045 - 0.012 * ((i + j) % 2), 0.006), couleur=K['rouge'] if (i + 2 * j) % 3 == 0 else K['papier']))
    for s in (-1, 1):
        o.forme(Bo(f'montant{s}', None, V(s * 0.46, 1.12, 0.09), V(0.045, 0.47, 0.09), couleur=K['vert']))
    for k in range(5):
        x = -0.32 + k * 0.16
        o.forme(Cy(f'barreau{k}', None, V(x, 0.98, 0.14), V(x, 1.56, 0.14), 0.009, couleur=K['laiton'], cotes=8))
    o.forme(Bo('traverse', None, V(0, 0.98, 0.14), V(0.42, 0.012, 0.014), couleur=K['laiton']))
    o.forme(Bo('enseigne', None, V(0, 1.72, 0.16), V(0.52, 0.12, 0.03), couleur=K['creme']))
    o.forme(Bo('cadre', None, V(0, 1.72, 0.145), V(0.55, 0.15, 0.03), couleur=K['vert']))
    # une petite sonnette
    o.forme(E('sonnette', None, V(0.42, 0.665, 0.26), V(0.045, 0.035, 0.045), couleur=K['laiton'], maille=0.5))
    o.forme(E('bouton', None, V(0.42, 0.705, 0.26), V(0.012, 0.012, 0.012), couleur=K['laiton'], maille=0.5))
    o.etiquette('enseigne', [0, 1.72, 0.192], 0.94, 0.2)
    o.accroche('catalogue', [-0.2, 0.65, 0.2], normale=(0, 1, 0), haut=(0, 0, -1))
    o.appui('comptoir', 0.65, 1.0, 0.24, centre=(0, 0.2))
    o.zone('guichet', [0, 1.0, 0.15], [0.55, 0.9, 0.22])
    o.place('client', [0, 0.95], np.pi)
    return o


def catalogue():
    """Le catalogue ouvert sur un petit lutrin : à gauche une roue dessinée, à droite l'étiquette. Origine : dessous, au milieu."""
    o = _objet('gare_catalogue', 'Le catalogue de la gare', 256)
    K = o.couleurs(cuir='#8E3B32', papier='#F6EFDC', bois='#8A5A35', gris='#6D6A66', ombre='#DDD0B2')
    a = 0.75                                      # penché vers le lecteur
    R = Rx(a)
    n, h = R @ V(0, 0, 1), R @ V(0, 1, 0)
    n, h = V(0, np.cos(a), np.sin(a)), V(0, np.sin(a), -np.cos(a))
    base = np.stack([V(1, 0, 0), n, -h], axis=1)          # x, la normale, le bas de la page
    c = V(0, 0.115, 0)
    o.forme(Bo('pied', None, V(0, 0.012, 0), V(0.16, 0.012, 0.09), couleur=K['bois']))
    o.forme(Bo('dos', None, V(0, 0.055, -0.03), V(0.03, 0.05, 0.03), couleur=K['bois']))
    o.forme(Bo('couverture', None, c, V(0.245, 0.008, 0.15), R=base, couleur=K['cuir'], proxy='objet'))

    def page(s):
        def peindre(P):
            q = (P - c) @ base
            col = np.tile(K['papier'], (len(P), 1))
            if s < 0:                                             # le dessin : une roue dentée
                x, y = q[:, 0] + 0.115, q[:, 2]
                r, t = np.hypot(x, y), np.arctan2(y, x)
                bord = 0.066 + 0.011 * (np.cos(12 * t) > 0)
                col[(r < bord) & (r > 0.046)] = K['gris']
                col[(r < 0.05) & (np.abs(np.sin(2 * t)) < 0.24)] = K['gris']
                col[(r < 0.018) & (r > 0.008)] = K['gris']
            return col
        return peindre
    for s in (-1, 1):
        o.forme(Bo(f'page{s}', None, c + s * 0.116 * V(1, 0, 0) + 0.012 * n, V(0.113, 0.006, 0.14), R=base, paint=page(s), maille=0.02))
    m = c + 0.116 * V(1, 0, 0) + 0.0185 * n
    o.etiquette('page', m, 0.205, 0.25, normale=n, haut=h)
    o.zone('catalogue', [0, 0.12, 0], [0.25, 0.13, 0.13])
    return o


TABLE = 0.55                 # le dessus de la table d'Hector


def table():
    """La table d'Hector : un pupitre penché, deux places vierges côte à côte (src/comparer.ts, COTES), le cadran d'essai à leur droite
    (geste « tourner les aiguilles »). Origine : au sol, au milieu ; l'enfant est du côté +z, Hector derrière."""
    o = _objet('gare_table', "La table d'Hector", 1024)
    K = o.couleurs(vert=VERT, feutre='#3F6B8C', feutre_f='#365D7B', cadran=CREME, noir=NOIR, laiton=LAITON, creme=CREME)
    o.forme(Bo('dessus', None, V(0, TABLE - 0.02, 0), V(0.62, 0.02, 0.29), paint=planche(), proxy='meuble', partie='meuble'))
    o.forme(Bo('bandeau', None, V(0, TABLE - 0.085, 0), V(0.56, 0.045, 0.24), couleur=K['vert']))
    for sx in (-1, 1):
        for sz in (-1, 1):
            o.forme(Cy(f'pied{sx}{sz}', None, V(sx * 0.53, 0, sz * 0.21), V(sx * 0.53, TABLE - 0.06, sz * 0.21), 0.022, 0.032, couleur=K['vert'], cotes=10, proxy='meuble', partie='meuble'))
    a = 0.62                                       # l'angle du pupitre avec la table
    n, h = V(0, np.cos(a), np.sin(a)), V(0, np.sin(a), -np.cos(a))
    base = np.stack([V(1, 0, 0), n, -h], axis=1)
    c = V(0, TABLE + 0.105, -0.02)
    o.forme(Bo('pupitre', None, c - 0.012 * n, V(0.56, 0.012, 0.165), R=base, paint=planche(), proxy='meuble', partie='meuble'))
    for s in (-1, 1):
        o.forme(Bo(f'joue{s}', None, V(s * 0.53, TABLE + 0.05, -0.07), V(0.012, 0.05, 0.08), paint=planche()))
    o.forme(Bo('rebord', None, c - 0.16 * h + 0.012 * n, V(0.56, 0.014, 0.01), R=base, couleur=K['laiton']))

    def feutre(P):
        q = (P - c) @ base
        col = np.tile(K['feutre'], (len(P), 1))
        col[np.abs(((q[:, 0] + q[:, 2]) / 0.03) % 1 - 0.5) < 0.12] = K['feutre_f']
        return col
    for nom, x in (('gauche', -0.41), ('droite', -0.17)):
        o.forme(Bo(f'place.{nom}', None, c + V(x, 0, 0) + 0.004 * n, V(0.105, 0.004, 0.125), R=base, paint=feutre))
        o.etiquette(f'comparer.{nom}', c + V(x, 0, 0) + 0.009 * n, 0.20, 0.24, normale=n, haut=h)
    # le cadran d'essai
    r, d = 0.135, c + V(0.24, 0, 0)

    def essai(P):
        q = (P - d) @ base
        col = np.tile(K['cadran'], (len(P), 1))
        u, a_ = np.hypot(q[:, 0], q[:, 2]) / r, np.arctan2(q[:, 0], -q[:, 2]) / (2 * np.pi) * 60
        e, gros = np.abs(a_ - np.round(a_)), (np.round(a_) % 5) == 0
        col[(u > 0.86) & (u < 0.96) & (e < 0.1) & ~gros] = K['noir']
        col[(u > 0.81) & (u < 0.96) & (e < 0.2) & gros] = K['noir']
        return col
    o.forme(Cy('cadran', None, d, d + 0.02 * n, r, paint=essai, cotes=40, maille=0.02))
    o.forme(T('cercle', None, d + 0.02 * n, r + 0.004, 0.009, R=base, couleur=K['laiton'], maille=0.6))
    f = d + 0.0205 * n
    o.etiquette('cadran', f, 2 * r * 0.78, 2 * r * 0.78, normale=n, haut=h)
    o.accroche('heures', f + 0.003 * n, normale=n, haut=h)
    o.accroche('minutes', f + 0.008 * n, normale=n, haut=h)
    o.zone('cadran', f, [r + 0.015, r, r + 0.015])
    o.zone('table', [0, 0.4, 0], [0.62, 0.4, 0.3])
    o.appui('dessus', TABLE, 1.0, 0.16, centre=(0, 0.2))
    o.place('hector', [0, -0.62], 0)
    o.place('enfant', [0.1, 0.72], np.pi)
    return o


QUAI_COLIS = 0.3


def quai_colis():
    """Le quai des colis, à côté de la tour : un plancher bas sous un petit auvent, trois places pour les colis. Origine : au sol, au
    milieu ; la place est vers +z, la voie du petit train derrière."""
    o = _objet('gare_quai_colis', 'Le quai des colis', 512, decor=True)
    K = o.couleurs(vert=VERT, creme=CREME, rouge='#D9503F', fer=FER)
    H = QUAI_COLIS
    o.forme(Bo('dessus', None, V(0, H - 0.025, 0), V(1.0, 0.025, 0.42), paint=planche()))
    for x in (-0.9, 0, 0.9):
        o.forme(Bo(f'appui{x}', None, V(x, H / 2 - 0.03, 0), V(0.06, H / 2 - 0.02, 0.38), paint=bois((0, 0, 1))))
    o.forme(Bo('devant', None, V(0, H / 2 - 0.03, 0.36), V(0.98, H / 2 - 0.06, 0.012), paint=planche()))
    for s in (-1, 1):
        o.forme(Cy(f'poteau{s}', None, V(s * 0.93, H, -0.34), V(s * 0.93, 1.6, -0.34), 0.03, couleur=K['fer'], cotes=10))
        o.forme(C(f'bras{s}', None, V(s * 0.93, 1.3, -0.34), V(s * 0.93, 1.58, 0.05), 0.018, 0.018, couleur=K['fer'], maille=0.6))
    o.forme(Bo('auvent', None, V(0, 1.64, 0.0), V(1.08, 0.022, 0.46), R=Rx(0.14), couleur=K['vert']))
    for k in range(9):
        o.forme(Bo(f'feston{k}', None, V(-0.96 + k * 0.24, 1.53, 0.455), V(0.115, 0.05, 0.01), couleur=K['creme'] if k % 2 else K['rouge']))
    o.forme(Bo('enseigne', None, V(0, 1.36, 0.0), V(0.4, 0.1, 0.016), couleur=K['creme']))
    for s in (-1, 1):
        o.forme(Cy(f'chaine{s}', None, V(s * 0.33, 1.44, 0), V(s * 0.33, 1.63, 0), 0.008, couleur=K['fer'], cotes=6))
    o.etiquette('enseigne', [0, 1.36, 0.0175], 0.74, 0.17)
    for i, x in enumerate((-0.62, 0.0, 0.62)):
        o.accroche(f'colis.{i + 1}', [x, H, 0.08], normale=(0, 1, 0), haut=(0, 0, -1))
    o.appui('quai', H, 1.9, 0.8)
    o.zone('colis', [0, 0.7, 0], [1.0, 0.7, 0.45])
    o.place('devant', [0, 1.15], np.pi)
    return o


def colis():
    """Un colis du train : une caisse de carton ficelée, sa grande étiquette devant (les trois sont pareils : on lit). Origine : dessous."""
    o = _objet('gare_colis', 'Un colis du petit train', 256)
    K = o.couleurs(carton='#C79A62', ombre='#AE8148', ficelle='#7A5230', papier='#FBF6EC', bord='#D9503F')
    l, h, p = 0.25, 0.2, 0.17

    def carton(P):
        col = np.tile(K['carton'], (len(P), 1))
        col[(P[:, 1] > 2 * h - 0.001) & (np.abs(P[:, 2]) < 0.004)] = K['ombre']
        return col
    o.forme(Bo('boite', None, V(0, h, 0), V(l, h, p), paint=carton, proxy='objet', partie='objet'))
    for x in (-0.13, 0.13):
        o.forme(Bo(f'ficelle{x}', None, V(x, h, 0), V(0.007, h + 0.005, p + 0.005), couleur=K['ficelle']))
    o.forme(Bo('noeud', None, V(0.13, 2 * h + 0.012, 0.0), V(0.03, 0.01, 0.016), couleur=K['ficelle']))
    o.forme(Bo('bord', None, V(0, h, p + 0.006), V(0.225, 0.115, 0.004), couleur=K['bord']))
    o.forme(Bo('papier', None, V(0, h, p + 0.009), V(0.215, 0.105, 0.004), couleur=K['papier']))
    o.etiquette('nom', [0, h, p + 0.0135], 0.41, 0.19)
    return o


# ─── Dans la tour : la chambre de l'horloge ─────────────────────────────────────────────────────────────────────────────
# Repère : l'origine au milieu du plancher, la caméra vers +z regarde -z (le mur du cadran). L'escalier descend à gauche, dans
# le trou du plancher (src/gare-monde.ts, hauteurTour : Plume descend les marches).

CHAMBRE = dict(l=1.75, fond=-1.3, avant=2.2, h=2.95)
TROU = (-1.62, -0.95, -1.0, 0.75)      # le trou de l'escalier : de x à x, de z à z ; la première marche est à z = 0,75
MARCHES = 8
MARCHE_H = 0.15
CADRAN_DOS = (0.0, 2.12, 0.5)          # le grand cadran vu de derrière : x, y, rayon


def chambre():
    o = _objet('gare_chambre', "La chambre de l'horloge", 1024, decor=True)
    K = o.couleurs(pierre='#C9BDA6', pierre_f='#A99C84', verre='#F7E9C2', noir=NOIR, laiton=LAITON, sombre='#241C16')
    l, zf, za, h = CHAMBRE['l'], CHAMBRE['fond'], CHAMBRE['avant'], CHAMBRE['h']
    mur = pierres(K, 0.42, 0.24)
    zc, dz = (zf + za) / 2, (za - zf) / 2
    o.forme(Bo('mur_fond', None, V(0, h / 2, zf - 0.05), V(l, h / 2, 0.05), paint=mur, proxy='meuble', partie='meuble'))
    for s in (-1, 1):
        o.forme(Bo(f'mur{s}', None, V(s * (l + 0.05), h / 2 - 0.6, zc), V(0.05, h / 2 + 0.6, dz + 0.1), paint=mur, proxy='meuble', partie='meuble'))
    # le plancher autour du trou
    x0, x1, z0, z1 = TROU
    sol = planche((0, 0, 1))
    for nom, (a, b, c, d) in dict(droite=(x1, l, zf, za), gauche=(-l, x0, zf, za), devant=(x0, x1, z1, za), derriere=(x0, x1, zf, z0)).items():
        o.forme(Bo(f'plancher.{nom}', None, V((a + b) / 2, -0.03, (c + d) / 2), V((b - a) / 2, 0.03, (d - c) / 2), paint=sol))
    o.forme(Bo('dessous', None, V((x0 + x1) / 2, -1.6, (z0 + z1) / 2), V(0.6, 0.02, 1.1), couleur=K['sombre']))
    o.forme(Bo('puits', None, V(x1 + 0.02, -0.8, (z0 + z1) / 2), V(0.02, 0.74, 0.9), couleur=K['sombre']))
    o.forme(Bo('puits_fond', None, V((x0 + x1) / 2, -0.8, z0 - 0.02), V(0.36, 0.74, 0.02), couleur=K['sombre']))
    for k in range(MARCHES):
        z = z1 - (k + 0.5) * (z1 - z0) / MARCHES
        o.forme(Bo(f'marche{k}', None, V((x0 + x1) / 2, -(k + 1) * MARCHE_H + 0.0, z), V((x1 - x0) / 2, 0.025, (z1 - z0) / MARCHES / 2 + 0.02), paint=planche()))
    # la rampe
    for k in range(6):
        z = z0 + 0.02 + k * (z1 - z0 - 0.12) / 5
        o.forme(Cy(f'balustre{k}', None, V(x1 + 0.03, 0, z), V(x1 + 0.03, 0.52, z), 0.018, paint=bois(), cotes=8))
    o.forme(Bo('rampe', None, V(x1 + 0.03, 0.54, (z0 + z1) / 2 - 0.04), V(0.03, 0.022, (z1 - z0) / 2), paint=bois((0, 0, 1))))
    o.forme(E('pommeau', None, V(x1 + 0.03, 0.6, z1 - 0.08), V(0.045, 0.045, 0.045), couleur=K['laiton'], maille=0.5))
    # la charpente : quatre poteaux d'angle, deux poutres, la pointe du toit reste dans l'ombre
    for s in (-1, 1):
        o.forme(Bo(f'poteau{s}', None, V(s * (l - 0.07), h / 2, zf + 0.07), V(0.07, h / 2, 0.07), paint=bois()))
        o.forme(Bo(f'echarpe{s}', None, V(s * (l - 0.33), h - 0.36, zf + 0.06), V(0.045, 0.42, 0.045), R=Rz(s * 0.75), paint=bois()))
    for i, z in enumerate((zf + 0.1, -0.35, 0.75)):
        o.forme(Bo(f'poutre{i}', None, V(0, h - 0.08, z), V(l, 0.09, 0.08), paint=bois((1, 0, 0))))
    o.forme(Bo('plafond', None, V(0, h + 0.03, zc), V(l, 0.03, dz), paint=planche((0, 0, 1))))
    # le grand cadran, vu de derrière : le tour de fer ; le verre éclairé et l'ombre des aiguilles viennent de la page
    cx, cy, r = CADRAN_DOS
    o.forme(T('tour_cadran', None, V(cx, cy, zf + 0.012), r + 0.03, 0.045, R=Rx(np.pi / 2), couleur=K['noir'], maille=0.6))
    for k in range(12):
        a = k * np.pi / 6
        o.forme(Bo(f'trait{k}', None, V(cx + 0.44 * np.sin(a), cy + 0.44 * np.cos(a), zf + 0.018), V(0.012, 0.045, 0.006), R=Rz(-a), couleur=K['noir']))
    o.accroche('verre', [cx, cy, zf + 0.008])
    o.accroche('cloche', [1.05, h - 0.17, -0.35], normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('escalier', [(x0 + x1) / 2, 0.1, z1 - 0.3], [0.34, 0.3, 0.5])
    return o


def cloche():
    """La cloche de l'horloge. Origine : son attache, en haut (elle se balance autour) ; un marteau à part la frapperait."""
    o = _objet('gare_cloche', "La cloche de l'horloge", 128, lisse=True)
    K = o.couleurs(bronze='#B98A3C', fonce='#8A6428', fer=FER)
    o.forme(Bo('joug', None, V(0, -0.04, 0), V(0.13, 0.035, 0.035), paint=bois((1, 0, 0))))
    for i, (y0, y1, a, b) in enumerate(((-0.12, -0.08, 0.1, 0.06), (-0.3, -0.12, 0.145, 0.1), (-0.38, -0.3, 0.2, 0.145))):
        o.forme(Cy(f'robe{i}', None, V(0, y0, 0), V(0, y1, 0), a, b, couleur=K['bronze'], cotes=24, proxy='objet'))
    o.forme(T('levre', None, V(0, -0.38, 0), 0.19, 0.016, couleur=K['fonce'], maille=0.5))
    o.forme(E('battant', None, V(0, -0.4, 0), V(0.035, 0.045, 0.035), couleur=K['fer'], maille=0.5))
    return o


# Le mécanisme, de face (x, y) : la roue qui manque au milieu, à hauteur d'aile ; ses deux voisines s'y emboîtent.
AXE = (0.0, 0.66)
_a, _b = 2.6, 0.62                     # la direction de la grande roue et du pignon, vues de l'axe vide (radians)
GRANDE, PIGNON = 24, 9                 # leurs dents
P_GRANDE = (AXE[0] + (12 + GRANDE) * MODULE * np.cos(_a), AXE[1] + (12 + GRANDE) * MODULE * np.sin(_a))
P_PIGNON = (AXE[0] + (12 + PIGNON) * MODULE * np.cos(_b), AXE[1] + (12 + PIGNON) * MODULE * np.sin(_b))
PLAN = 0.02                            # le z de l'arrière des roues
MANIVELLE = (0.62, 0.44)               # cotes de la manivelle (lot HD2) : l'aile de Plume l'atteint ; la clé de Boulon à 0,35 (src/tourner.ts)
CLE = (0.38, 0.35)
PORTE_M = (-0.72, 0.4, 0.3, 1.1)      # la grille devant les roues : de x à x, de y à y


def mecanisme():
    """Le bâti du mécanisme : deux flancs de fonte, les axes, le petit cadran de réglage en haut. Tout ce qui bouge est à part et s'y
    accroche. Origine : au sol, au milieu ; l'avant vers +z."""
    o = _objet('gare_mecanisme', "Le mécanisme de l'horloge", 1024)
    K = o.couleurs(vert=FER, vert_c='#3E6158', laiton=LAITON, acier='#8C9298', cadran=CREME, noir=NOIR, corde='#C9A86A', sombre='#1F2C29')
    B = 0.78                       # demi-largeur du bâti
    # le socle, le dos ajouré, les montants
    o.forme(Bo('socle', None, V(0, 0.09, -0.12), V(B + 0.06, 0.09, 0.26), paint=planche(), proxy='meuble', partie='meuble'))
    for x in (-B, 0.46, B):
        o.forme(Bo(f'montant{x}', None, V(x, 0.74, -0.06), V(0.04, 0.56, 0.05), couleur=K['vert'], proxy='meuble', partie='meuble'))
    for y in (0.24, 1.2):
        o.forme(Bo(f'traverse{y}', None, V(0, y, -0.06), V(B + 0.04, 0.045, 0.055), couleur=K['vert'], proxy='meuble', partie='meuble'))
    for i, (x, y) in enumerate((AXE, P_GRANDE, P_PIGNON)):          # une barre derrière chaque axe
        o.forme(Bo(f'barre{i}', None, V((x - B) / 2 + 0.23 if i == 2 else (-B + 0.46) / 2, y, -0.075), V((0.46 + B) / 2, 0.022, 0.02), couleur=K['vert_c']))
    o.forme(Bo('dos', None, V(-0.16, 0.72, -0.115), V(0.6, 0.46, 0.01), couleur=K['sombre']))
    # l'axe vide, carré : il dépasse, tout seul
    x, y = AXE
    o.forme(Cy('palier', None, V(x, y, -0.06), V(x, y, PLAN - 0.002), 0.045, couleur=K['laiton'], cotes=20))
    o.forme(Bo('axe', None, V(x, y, PLAN + 0.025), V(CARRE, CARRE, 0.035), couleur=K['acier']))
    for i, (x, y) in enumerate((P_GRANDE, P_PIGNON)):
        o.forme(Cy(f'tige{i}', None, V(x, y, -0.06), V(x, y, PLAN + EPAIS + 0.02), 0.018, couleur=K['acier'], cotes=12))
    # le petit cadran de réglage, à l'endroit (le grand se voit à l'envers d'ici)
    cy, r = 1.47, 0.2
    o.forme(Bo('col', None, V(0, 1.26, -0.06), V(0.1, 0.05, 0.04), couleur=K['vert']))
    o.forme(Cy('cadran', None, V(0, cy, -0.09), V(0, cy, 0.0), r, paint=cadran(K, cy, r * 1.05, 0), cotes=44, maille=0.02))
    o.forme(T('cercle', None, V(0, cy, 0.0), r + 0.004, 0.014, R=Rx(np.pi / 2), couleur=K['laiton'], maille=0.6))
    o.etiquette('cadran', [0, cy, 0.001], 2 * r * 0.76, 2 * r * 0.76)
    o.accroche('heures', [0, cy, 0.006])
    o.accroche('minutes', [0, cy, 0.013])
    o.zone('cadran', [0, cy, 0.01], [r + 0.02, r + 0.02, 0.04])
    # la manivelle, la clé de Boulon ; le tambour des poids
    x, y = MANIVELLE
    o.forme(Cy('palier_manivelle', None, V(x, y, -0.06), V(x, y, 0.03), 0.05, couleur=K['laiton'], cotes=20))
    o.forme(Bo('barre_manivelle', None, V(0.62, y, -0.075), V(0.16, 0.03, 0.02), couleur=K['vert_c']))
    o.accroche('manivelle', [x, y, 0.03], normale=(0, 1, 0), haut=(0, 0, -1))
    x, y = CLE
    o.forme(Cy('palier_cle', None, V(x, y + 0.0, 0.0), V(x, y, 0.045), 0.03, couleur=K['laiton'], cotes=16))
    o.accroche('cle', [x, y, 0.045], normale=(0, 1, 0), haut=(0, 0, -1))
    o.forme(Cy('tambour', None, V(0.62, 1.02, -0.13), V(0.62, 1.02, 0.0), 0.085, couleur=K['corde'], cotes=20))
    for i, z in enumerate((-0.135, 0.0)):
        o.forme(Cy(f'joue{i}', None, V(0.62, 1.02, z), V(0.62, 1.02, z + 0.012), 0.11, couleur=K['laiton'], cotes=24))
    # les poids descendent de chaque côté du tambour, dehors, à droite du bâti
    for i, x in enumerate((0.94, 1.12)):
        o.forme(Cy(f'poulie{i}', None, V(x, 1.42, -0.09), V(x, 1.42, -0.05), 0.045, couleur=K['laiton'], cotes=16))
        o.accroche(f'poids.{i + 1}', [x, 1.38, -0.07], normale=(0, 1, 0), haut=(0, 0, -1))
    o.forme(Bo('potence', None, V(0.95, 1.5, -0.08), V(0.26, 0.022, 0.025), couleur=K['vert']))
    o.forme(Bo('potence_pied', None, V(B, 1.36, -0.07), V(0.03, 0.15, 0.035), couleur=K['vert']))
    # ce qui s'y accroche
    o.accroche('axe', [*AXE, PLAN])
    o.accroche('grande', [*P_GRANDE, PLAN])
    o.accroche('pignon', [*P_PIGNON, PLAN])
    o.accroche('balancier', [-0.3, 0.56, -0.09 + 0.02], normale=(0, 1, 0), haut=(0, 0, -1))
    o.accroche('gonds', [PORTE_M[0], PORTE_M[2], 0.12], normale=(0, 1, 0), haut=(0, 0, -1))
    o.zone('roues', [-0.16, 0.7, 0.03], [0.56, 0.42, 0.1])
    o.zone('axe', [*AXE, 0.05], [0.16, 0.16, 0.08])
    o.zone('manivelle', [*MANIVELLE, 0.08], [0.15, 0.15, 0.1])
    o.zone('mecanisme', [0, 0.75, 0], [0.9, 0.75, 0.3])
    o.place('roue', [0.05, 0.62], np.pi)
    o.place('manivelle', [0.56, 0.52], np.pi)
    o.place('cadran', [0.32, 0.8], np.pi)
    return o


def roue(ident, nom, dents, couleur, rayons, pli=0.0):
    """Une roue dentée du mécanisme, à plat : axe y, origine au milieu de sa face arrière, une dent vers +x (comme les roues du lot HD2).
    `pli` : pliée le long d'un diamètre, de tant de radians (la vieille roue tordue)."""
    o = _objet(ident, nom, 128)
    K = o.couleurs(corps=couleur, clair=LAITON, acier='#8C9298')
    r, e = dents * MODULE, EPAIS
    pas = 2 * np.pi / dents
    fond = r - CREUX

    def plie(rr, a):                                               # le point à rr du centre, et le sens de la pièce, une fois la roue pliée
        x, z = rr * np.cos(a), -rr * np.sin(a)
        p = pli if x > 0.02 else 0.0
        return V(x * np.cos(p), e / 2 + x * np.sin(p), z), Rz(p) @ Ry(a)
    n = max(dents, 16)
    for k in range(n):                                             # la jante
        a = (k + 0.5) * 2 * np.pi / n
        o.forme(Bo(f'jante{k}', None, plie(fond - 0.018, a)[0], V(0.02, e / 2, fond * np.pi / n * 1.06), R=plie(1, a)[1], couleur=K['corps']))
    for k in range(dents):
        a = k * pas
        o.forme(Bo(f'dent{k}', None, plie(r, a)[0], V(CREUX, e / 2 - 0.001, pas * r * 0.21), R=plie(1, a)[1], couleur=K['corps']))
    for k in range(rayons):
        a = k * 2 * np.pi / rayons
        m = fond / 2
        o.forme(Bo(f'rayon{k}', None, plie(m, a)[0], V(m - 0.01, e / 2 - 0.006, 0.014), R=plie(1, a)[1], couleur=K['corps']))
    o.forme(Cy('moyeu', None, V(0, 0, 0), V(0, e + 0.006, 0), min(0.05, fond * 0.5), couleur=K['clair'], cotes=20, proxy='objet'))
    return o


def grille():
    """La porte du mécanisme : un cadre et des barreaux, on voit les roues derrière. Origine : ses gonds, en bas à gauche ; vers +x."""
    o = _objet('gare_grille', "La porte du mécanisme", 128)
    K = o.couleurs(fer='#3E6158', laiton=LAITON)
    l, h = PORTE_M[1] - PORTE_M[0], PORTE_M[3] - PORTE_M[2]
    for i, y in enumerate((0.02, h - 0.02)):
        o.forme(Bo(f'traverse{i}', None, V(l / 2, y, 0), V(l / 2, 0.02, 0.014), couleur=K['fer'], proxy='objet'))
    for i, x in enumerate((0.02, l - 0.02)):
        o.forme(Bo(f'montant{i}', None, V(x, h / 2, 0), V(0.02, h / 2, 0.014), couleur=K['fer'], proxy='objet'))
    for k in range(1, 7):
        x = k * l / 7
        o.forme(Cy(f'barreau{k}', None, V(x, 0.03, 0), V(x, h - 0.03, 0), 0.008, couleur=K['fer'], cotes=6))
        o.forme(Bo(f'perle{k}', None, V(x, h * 0.5, 0), V(0.013, 0.02, 0.013), couleur=K['laiton']))
    o.forme(E('poignee', None, V(l - 0.02, h * 0.5, 0.04), V(0.028, 0.028, 0.028), couleur=K['laiton'], maille=0.5))
    o.zone('porte', [l / 2, h / 2, 0], [l / 2, h / 2, 0.05])
    return o


def poids():
    """Un poids de l'horloge et sa corde. Origine : le haut de la corde ; le poids est 0,62 m dessous (la page allonge la corde)."""
    o = _objet('gare_poids', "Un poids de l'horloge", 128, lisse=True)
    K = o.couleurs(fonte='#4A5056', laiton=LAITON)
    o.forme(Cy('poids', None, V(0, -0.34, 0), V(0, -0.06, 0), 0.062, couleur=K['fonte'], cotes=20, proxy='objet'))
    for y in (-0.33, -0.08):
        o.forme(Cy(f'bague{y}', None, V(0, y - 0.012, 0), V(0, y + 0.012, 0), 0.067, couleur=K['laiton'], cotes=20))
    o.forme(T('anneau', None, V(0, -0.03, 0), 0.026, 0.007, R=Rx(np.pi / 2), couleur=K['laiton'], maille=0.5))
    return o


def balancier():
    """Le balancier. Origine : son pivot, en haut."""
    o = _objet('gare_balancier', "Le balancier de l'horloge", 128)
    K = o.couleurs(acier='#8C9298', laiton=LAITON)
    o.forme(Bo('tige', None, V(0, -0.1, 0), V(0.009, 0.1, 0.005), couleur=K['acier']))
    o.forme(Cy('disque', None, V(0, -0.2, -0.012), V(0, -0.2, 0.012), 0.07, couleur=K['laiton'], cotes=28, proxy='objet'))
    return o


def notice():
    """Le panneau de la notice, au mur. Origine : son milieu, contre le mur."""
    o = _objet('gare_notice', "La notice de l'horloge", 256)
    K = o.couleurs(papier='#F6EFDC', laiton=LAITON)
    o.forme(Bo('cadre', None, V(0, 0, 0.015), V(0.4, 0.31, 0.015), paint=bois((1, 0, 0))))
    o.forme(Bo('papier', None, V(0, 0, 0.032), V(0.365, 0.275, 0.004), couleur=K['papier']))
    for sx in (-1, 1):
        for sy in (-1, 1):
            o.forme(E(f'clou{sx}{sy}', None, V(sx * 0.382, sy * 0.292, 0.032), V(0.012, 0.012, 0.008), couleur=K['laiton'], maille=0.5))
    o.etiquette('notice', [0, 0, 0.0365], 0.69, 0.5)
    o.zone('notice', [0, 0, 0.03], [0.4, 0.31, 0.05])
    return o


def dans_un_colis(quoi):
    """Ce qui dépasse d'un colis dont Hector soulève un coin (lot JH2) : une roue de vélo, une pale de roue de moulin. Origine : le milieu
    du dessous ; la page la glisse derrière le carton et la fait monter."""
    if quoi == 'velo':
        o = _objet('gare_colis_velo', 'La roue de vélo du colis', 128)
        K = o.couleurs(pneu='#33363B', jante='#C9CED4', rouge='#D9503F')
        r, c = 0.2, V(0, 0.2, 0)
        o.forme(T('pneu', None, c, r, 0.014, R=Rx(np.pi / 2), couleur=K['pneu'], maille=0.6))
        o.forme(T('jante', None, c, r - 0.018, 0.006, R=Rx(np.pi / 2), couleur=K['jante'], maille=0.6))
        o.forme(Cy('moyeu', None, c - V(0, 0, 0.025), c + V(0, 0, 0.025), 0.016, couleur=K['rouge'], cotes=12))
        for k in range(12):
            a = k * np.pi / 6
            o.forme(C(f'rayon{k}', None, c, c + (r - 0.018) * V(np.cos(a), np.sin(a), 0), 0.0024, couleur=K['jante'], maille=0.5))
        o.info['pose'] = dict(hauteur=0.0)
        return o
    o = _objet('gare_colis_pale', 'La pale de roue de moulin du colis', 128)
    K = o.couleurs(fer=FER)
    o.forme(Bo('bras', None, V(0, 0.2, 0), V(0.024, 0.2, 0.018), paint=planche((0, 1, 0))))
    o.forme(Bo('pale', None, V(0, 0.32, 0.024), V(0.15, 0.085, 0.012), paint=planche()))
    for x in (-0.012, 0.012):
        o.forme(E(f'clou{x}', None, V(x, 0.32, 0.038), V(0.007, 0.007, 0.004), couleur=K['fer'], maille=0.4))
    o.info['pose'] = dict(hauteur=0.0)
    return o

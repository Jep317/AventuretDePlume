# Décor de la place : le théâtre du village, entre l'auberge et la boulangerie (Jérémie, 22/12 : l'estrade prenait trop de
# place ; c'est la maison du coin qui devient le théâtre). Une maison comme les autres, mitoyenne des deux côtés, avec une
# TÊTE de théâtre : un fronton rond et ses deux masques, le bandeau où le jeu écrit THÉÂTRE, une marquise à festons, une
# double porte ouverte sur un rideau rouge, une affiche de chaque côté (accroche « affiche » : la pièce de l'enfant).
# L'angle : une aile dans le prolongement de la boulangerie (mêmes murs, même toit) ferme le coin de la place.
# Origine au pied du milieu du mur ; elle regarde +z. À poser en [4,925 ; -4,2] : son bord gauche touche l'auberge
# (x = 3,65), son bord droit le nu de la boulangerie (x = 6,2), l'aile le pignon de la boulangerie (z = -3,7).
import numpy as np

from fabrique.base import Bo, C, Cy, E, Rx, Rz, V, hexa
from fabrique.ouvrage import Objet
from objets._theatre import CREME, OR, ROUGE, ROUGE2, lanterne, masque
from objets._village import bandeau, enduit, fenetre, planches, pot, tuiles

LX, LZ, H = 1.275, 0.9, 3.15          # la hauteur et la profondeur de l'auberge : les toits se suivent
PL, PH = 0.5, 1.45                    # la double porte
PARAPET = 3.5
AILE_X, AILE_Z, AILE_H = 1.7, 0.5, 3.45          # l'aile : la profondeur de la boulangerie, l'écart jusqu'à son pignon, sa hauteur


def decrire():
    o = Objet('place_theatre', 'Le théâtre du village', image=1024, mode='assemble', lisse=False)
    o.decor()
    K = dict(mur=hexa('#BFD8E0'), toit=hexa('#943C2A'), porte=hexa(ROUGE), cadre=hexa('#F4F0E6'), volet=hexa(ROUGE), vitre=hexa('#7FA9C6'),
             pierre=hexa('#B5AC9C'), joint=hexa('#8F887B'), sombre=hexa('#2B2F36'), terre=hexa('#C8693F'), feuille=hexa('#4F8A3C'),
             feuille2=hexa('#6AA64A'), metal=hexa('#3D4148'), or_=hexa(OR), creme=hexa(CREME), rouge2=hexa(ROUGE2))
    I = np.eye(3)
    P_ = lambda x, y, z: V(x, y, z)

    # ─── La maison : le mur, le toit (la pente de derrière et ce qui dépasse du fronton) ─────────
    o.forme(Bo('murs0', None, V(0, H / 2, -LZ), V(LX, H / 2, LZ), paint=enduit(K['mur'], K['pierre'], K['joint'], LX, chaine=False)))
    tt = tuiles(K['toit'], hexa('#7C3022'))
    d = LZ + 0.02
    o.forme(Bo('toit0', None, V(0, H, -LZ), V(LX, d / np.sqrt(2), d / np.sqrt(2)), R=Rx(np.pi / 4), paint=lambda P: tt(P - V(0, H, -LZ))))

    # ─── La tête de théâtre : un mur plus haut que le toit, un rond au milieu, les deux masques ──
    e = 0.07
    o.forme(Bo('murs0_parapet', None, V(0, (H + PARAPET) / 2, -e), V(LX, (PARAPET - H) / 2, e), couleur=K['mur']))
    yr, rr = PARAPET - 0.02, 0.74
    o.forme(Cy('murs0_rond', None, V(0, yr, -2 * e), V(0, yr, -0.002), rr, couleur=K['mur'], cotes=36))
    o.forme(Cy('rond_bord', None, V(0, yr, -2 * e - 0.01), V(0, yr, -0.02), rr + 0.06, couleur=K['cadre'], cotes=36))
    for i, s in enumerate((-1, 1)):
        o.forme(Bo(f'couronne{i}', None, V(s * (LX + rr) / 2, PARAPET + 0.03, -0.03), V((LX - rr) / 2, 0.035, 0.1), couleur=K['cadre']))
        o.forme(Cy(f'pied_boule{i}', None, V(s * (LX - 0.12), PARAPET + 0.06, -0.03), V(s * (LX - 0.12), PARAPET + 0.14, -0.03), 0.06, couleur=K['cadre'], cotes=12))
        o.forme(E(f'boule{i}', None, V(s * (LX - 0.12), PARAPET + 0.22, -0.03), V(0.1, 0.1, 0.1), couleur=K['or_'], maille=0.6))
        # Deux pilastres : la façade se tient entre ses deux voisines.
        o.forme(Bo(f'pilastre{i}', None, V(s * (LX - 0.075), PARAPET / 2, 0.02), V(0.075, PARAPET / 2, 0.03), couleur=K['cadre']))
        o.forme(Bo(f'pilastre_pied{i}', None, V(s * (LX - 0.08), 0.16, 0.03), V(0.08, 0.16, 0.045), couleur=K['pierre']))
    o.forme(Bo('corniche0', None, V(0, H + 0.02, 0.05), V(LX - 0.02, 0.035, 0.05), couleur=K['cadre']))
    masque(o, 'masque_rit', V(-0.27, yr + 0.27, 0.05), 0.29, True)
    masque(o, 'masque_pleure', V(0.3, yr + 0.14, 0.03), 0.27, False)

    # ─── L'étage : trois fenêtres, celle du milieu a un petit balcon et des rideaux rouges ───────
    y = 2.72
    for k, x in enumerate((-0.86, 0.0, 0.86)):
        if k == 1:
            fenetre(o, f'f0_{k}', P_, I, x, y, K, None, balcon=True, l=0.22, hf=0.3, sans_volet=None)
            for j, s in enumerate((-1, 1)):
                o.forme(Bo(f'drape{j}', None, V(x + s * 0.15, y + 0.02, 0.05), V(0.065, 0.27, 0.008), R=Rz(s * 0.1), couleur=K['porte']))
        else:
            # (Volets courts : les fenêtres de côté sont près des pilastres.)
            o.forme(Bo(f'f0_{k}_cadre', None, V(x, y, 0.02), V(0.2, 0.29, 0.02), couleur=K['cadre']))

            def vitre(P, x=x):
                col = np.tile(K['vitre'], (len(P), 1))
                col[((P[:, 0] - x) + P[:, 1] * 0.6) % 0.5 < 0.06] = np.clip(K['vitre'] * 1.18, 0, 1)
                col[(np.abs(P[:, 0] - x) < 0.013) | (np.abs(P[:, 1] - y - 0.07) < 0.013)] = K['cadre']
                return col
            o.forme(Bo(f'f0_{k}_vitre', None, V(x, y, 0.042), V(0.165, 0.255, 0.004), paint=vitre))
            o.forme(Bo(f'f0_{k}_bac', None, V(x, y - 0.3, 0.1), V(0.21, 0.045, 0.06), couleur=K['terre']))
            for j in range(5):
                xx = x - 0.17 + j * 0.085
                o.forme(E(f'f0_{k}_feuille{j}', None, V(xx, y - 0.24, 0.11), V(0.055, 0.05, 0.05), couleur=K['feuille' if j % 2 else 'feuille2'], maille=0.3))
                o.forme(E(f'f0_{k}_fleur{j}', None, V(xx + 0.015, y - 0.2, 0.14), V(0.024, 0.02, 0.02), couleur=hexa('#F4C542'), maille=0.3))

    # ─── Le nom, la marquise, la porte ouverte sur le rideau ─────────────────────────────────────
    bandeau(o, 0, 2.06, ROUGE, y=2.13, hauteur=0.32, z=0.02)
    ym, zm = 1.72, 0.46
    raye = lambda P: np.where((((P[:, 0] + 0.81) / 0.27) % 1 < 0.5)[:, None], K['porte'], K['creme'])
    o.forme(Bo('marquise', None, V(0, ym + 0.09, zm / 2), V(0.81, 0.014, zm / 2 + 0.02), R=Rx(0.3), paint=raye))
    for j in range(12):
        o.forme(E(f'feston{j}', None, V(-0.7425 + j * 0.135, ym + 0.01, zm + 0.0), V(0.066, 0.07, 0.012), couleur=K['porte'] if j % 2 == 0 else K['creme'], maille=0.4))
    o.forme(Bo('marquise_filet', None, V(0, ym + 0.035, zm + 0.008), V(0.82, 0.012, 0.014), couleur=K['or_']))
    o.forme(Bo('chambranle0', None, V(0, PH / 2 + 0.04, 0.025), V(PL + 0.07, PH / 2 + 0.06, 0.025), couleur=K['or_']))

    # Le vestibule : la lumière chaude au fond, puis deux pans de rideau (en relief) écartés et retenus à mi-hauteur.
    def entree(P):
        col = np.tile(hexa('#5A2A20'), (len(P), 1))
        col[P[:, 1] < 0.16] = hexa('#9A6A40')
        return col
    o.forme(Bo('ouverture', None, V(0, PH / 2 + 0.02, 0.052), V(PL, PH / 2, 0.003), paint=entree))
    for k, (l, c) in enumerate(((0.21, '#C98A44'), (0.16, '#F0BE68'))):          # au fond, la salle éclairée, par une porte en arche
        o.forme(Bo(f'lueur{k}', None, V(0, 0.52, 0.054 + 0.003 * k), V(l, 0.36, 0.004), couleur=hexa(c)))
        o.forme(Cy(f'lueur_arche{k}', None, V(0, 0.88, 0.05), V(0, 0.88, 0.058 + 0.003 * k), l, couleur=hexa(c), cotes=24))
    for j, s in enumerate((-1, 1)):
        for k in range(6):
            q = [V(s * (0.03 + 0.085 * k), PH - 0.06, 0.075), V(s * (0.2 + 0.055 * k), 1.0, 0.075), V(s * (0.37 + 0.02 * k), 0.62, 0.08), V(s * (0.335 + 0.027 * k), 0.09, 0.075)]
            for m, (ra, rb) in enumerate(((0.05, 0.04), (0.04, 0.026), (0.026, 0.036))):
                o.forme(C(f'rideau{j}{k}{m}', None, q[m], q[m + 1], ra, rb, couleur=K['porte'] if k % 2 else K['rouge2'], maille=0.22))
        o.forme(Bo(f'embrasse{j}', None, V(s * 0.42, 0.62, 0.095), V(0.075, 0.02, 0.022), couleur=K['or_']))
    for k in range(7):
        o.forme(E(f'cantonniere{k}', None, V(-0.42 + 0.14 * k, PH - 0.05, 0.09), V(0.075, 0.12, 0.03), couleur=K['porte'], maille=0.4))
    battant = planches(K['porte'], K['porte'] * 0.72, axe=2, pas=0.105, part=0.09)
    for j, s in enumerate((-1, 1)):
        L = 0.19
        o.forme(Bo(f'porte0_{j}', None, V(s * (PL + 0.03), PH / 2 + 0.02, 0.07 + L), V(0.018, PH / 2, L), paint=battant))
        o.forme(E(f'poignee{j}', None, V(s * (PL + 0.0), PH * 0.47, 0.07 + 1.7 * L), V(0.02, 0.026, 0.026), couleur=K['or_'], maille=0.4))
        lanterne(o, f'lanterne{j}', V(s * 0.93, 1.52, 0.02))
    o.forme(Bo('seuil0', None, V(0, 0.035, 0.24), V(PL + 0.1, 0.035, 0.22), couleur=K['pierre']))
    o.forme(Bo('tapis', None, V(0, 0.074, 0.25), V(0.3, 0.004, 0.2), couleur=K['porte']))

    # ─── Les deux affiches encadrées : à gauche la pièce de l'enfant (le jeu l'y pose), à droite les deux masques ───
    AX, AY, AL, AH = 0.885, 1.02, 0.225, 0.3
    for j, s in enumerate((-1, 1)):
        o.forme(Bo(f'affiche_cadre{j}', None, V(s * AX, AY, 0.018), V(AL + 0.03, AH + 0.03, 0.018), couleur=K['or_']))
        o.forme(Bo(f'affiche_fond{j}', None, V(s * AX, AY, 0.037), V(AL, AH, 0.003), couleur=K['creme']))
    o.accroche('affiche', (-AX, AY, 0.042), normale=(0, 0, 1), haut=(0, 1, 0))
    o.accroche('affiche.2', (AX, AY, 0.042), normale=(0, 0, 1), haut=(0, 1, 0))
    for j, s in enumerate((-1, 1)):
        pot(o, f'pot{j}', V(s * 0.93, 0, 0.2), K, ('#E0414B', '#F4C542')[j])

    # ─── L'angle : l'aile, dans le prolongement de la boulangerie (mur, soubassement, tuiles : ses couleurs) ─────
    mb, sb, cb = hexa('#F2D9A8'), hexa('#B9876A'), hexa('#E5C890')

    def aile(P):
        col = np.tile(mb, (len(P), 1))
        col[((P[:, 2] * 7 + P[:, 1] * 5) % 1 < 0.04)] = cb
        col[P[:, 1] < 0.32] = sb
        return col
    x0, z1 = LX, AILE_Z
    zb = -2 * LZ
    o.forme(Bo('aile', None, V(x0 + AILE_X / 2, AILE_H / 2, (z1 + zb) / 2), V(AILE_X / 2 - 0.001, AILE_H / 2, (z1 - zb) / 2), paint=aile))
    tb = tuiles(hexa('#C0533A'), hexa('#943C2A'))
    cx = x0 + AILE_X / 2

    def toit_aile(P):
        Q = P - V(cx, AILE_H, 0)
        return tb(np.stack([Q[:, 2], Q[:, 1], Q[:, 0]], 1))
    # Devant le nu du théâtre, l'avant-toit de la boulangerie se prolonge ; derrière, il s'arrête au mur du théâtre.
    for i, (za, zc, d2, dx) in enumerate(((0.03, z1, AILE_X / 2 + 0.15, 0.0), (zb, 0.03, AILE_X / 2 + 0.075, 0.075))):
        o.forme(Bo(f'aile_toit{i}', None, V(cx + dx, AILE_H + dx, (za + zc) / 2), V(d2 / np.sqrt(2), d2 / np.sqrt(2), (zc - za) / 2), R=Rz(np.pi / 4), paint=toit_aile))

    o.zone('porte', (0, PH / 2, 0.1), (PL + 0.1, PH / 2 + 0.08, 0.25))
    o.place('seuil', (0, 0.75), 0.0)
    return o

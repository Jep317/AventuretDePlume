# Les farces de la nuit de tempête, à la poste quartier général (lot F5 des farces, 22/12) : des choses en plus dans la
# pièce, juste pour le plaisir de les toucher (src/qg-farces.ts les anime). Repère de la poste (poste.py) : le mur de
# droite (la porte) en x = 1,8, le fond en z = -1,25, la fenêtre au mur de gauche (x = -1,6, z de -0,68 à -0,02).
# Rien n'y est écrit ; aucune de ces choses n'est utile à l'histoire.
import math

import numpy as np

from fabrique.base import Bo, C, E, T, V, Rx, Ry, Rz, unit
from fabrique.ouvrage import Objet

# Le parapluie ouvert qui sèche, couché sur le côté : manche le long de y avant de le coucher de INCLINE vers +x.
MANCHE, SOMMET, BORD, RAYON = 0.0, 0.52, 0.40, 0.28      # pied du manche, pointe de la toile, bord de la toile, rayon
INCLINE = math.atan2(BORD, RAYON)                         # le bord de la toile et le bas du manche touchent le sol


def bougie():
    """Une bougie dans son bougeoir de laiton (sur le comptoir) ; la flamme est à part (qg_bougie_flamme, accroche « meche »)."""
    o = Objet('qg_bougie', 'Bougie dans son bougeoir', image=128, mode='assemble', lisse=True)
    K = o.couleurs(laiton='#C9A040', cire='#F6EEDC', coulure='#EDE0C4', meche='#2A2018')
    o.forme(C('coupelle', None, V(0, 0.0, 0), V(0, 0.012, 0), 0.055, 0.06, couleur=K['laiton'], maille=0.35))
    o.forme(C('tube', None, V(0, 0.012, 0), V(0, 0.03, 0), 0.02, 0.018, couleur=K['laiton'], maille=0.35))
    o.forme(T('anse', None, V(0.068, 0.02, 0), 0.016, 0.004, R=Rx(math.pi / 2), couleur=K['laiton'], maille=0.4))
    o.forme(C('cierge', None, V(0, 0.03, 0), V(0, 0.13, 0), 0.016, 0.015, couleur=K['cire'], maille=0.35))
    for i, (a, l) in enumerate(((0.3, 0.035), (2.2, 0.05), (4.0, 0.025))):
        o.forme(E(f'coulure{i}', None, V(0.016 * math.cos(a), 0.13 - l / 2, 0.016 * math.sin(a)), V(0.005, l / 2, 0.005), couleur=K['coulure'], maille=0.4))
    o.forme(C('meche', None, V(0, 0.13, 0), V(0, 0.142, 0), 0.0018, couleur=K['meche']))
    o.accroche('meche', (0, 0.14, 0), normale=(0, 1, 0), haut=(0, 0, -1))
    return o


def flamme():
    """La flamme de la bougie : une goutte jaune au cœur orangé. La page l'allume (emissive) et la fait vaciller."""
    o = Objet('qg_bougie_flamme', 'Flamme de la bougie', image=64, mode='assemble', lisse=True)
    K = o.couleurs(jaune='#FFD970', coeur='#FF9A3C')
    o.forme(E('goutte', None, V(0, 0.02, 0), V(0.009, 0.022, 0.009), couleur=K['jaune'], maille=0.4))
    o.forme(E('coeur', None, V(0, 0.01, 0), V(0.006, 0.01, 0.006), couleur=K['coeur'], maille=0.4))
    return o


def _couche(p):
    """Couche un point du parapluie droit (manche le long de y) sur le sol."""
    return Rz(-INCLINE) @ np.asarray(p, float)


def parapluie():
    """Le parapluie ouvert qui sèche par terre, couché sur le côté : le manche et sa crosse ; la toile est à part
    (qg_parapluie_toile, accroche « pointe »), pour qu'elle puisse se retourner."""
    o = Objet('qg_parapluie', 'Parapluie qui sèche', image=128, mode='assemble', lisse=True)
    K = o.couleurs(manche='#6E4A2E', tige='#3A3A40', laiton='#C9A040')
    R = Rz(-INCLINE)
    o.forme(C('tige', None, _couche((0, 0.04, 0)), _couche((0, SOMMET + 0.03, 0)), 0.006, couleur=K['tige']))
    o.forme(C('bout', None, _couche((0, SOMMET, 0)), _couche((0, SOMMET + 0.05, 0)), 0.006, 0.002, couleur=K['laiton']))
    o.forme(C('poignee', None, _couche((0, 0.04, 0)), _couche((0, 0.12, 0)), 0.014, 0.012, couleur=K['manche'], maille=0.4))
    # La crosse : un demi-tore au bas du manche.
    o.forme(T('crosse', None, _couche((0.035, 0.04, 0)), 0.035, 0.011, R=R @ Rx(math.pi / 2), couleur=K['manche'], maille=0.4))
    pointe = _couche((0, SOMMET, 0))
    axe = unit(_couche((0, 1, 0)))
    o.accroche('pointe', tuple(pointe), normale=tuple(axe), haut=(0, 0, -1))
    return o


def toile():
    """La toile du parapluie, droite : la pointe à l'origine, la toile vers -y (vers le manche), huit pans bleus et
    jaunes. La page l'étire en y : -1, elle est retournée par le vent."""
    o = Objet('qg_parapluie_toile', 'Toile du parapluie', image=128, mode='assemble', lisse=True)
    K = o.couleurs(bleu='#2F6DB5', jaune='#F2C14E', bord='#1F3F6E')

    def pans(P):
        a = np.arctan2(P[:, 2], P[:, 0])
        col = np.tile(K['bleu'], (len(P), 1))
        col[(np.floor((a + math.pi) / (math.pi / 4)) % 2) == 0] = K['jaune']
        col[(np.hypot(P[:, 0], P[:, 2]) > RAYON * 0.92) & (P[:, 1] < -(SOMMET - BORD) + 0.01)] = K['bord']
        return col
    o.forme(C('toile', None, V(0, -(SOMMET - BORD), 0), V(0, -0.005, 0), RAYON, 0.02, paint=pans, maille=0.4))
    for k in range(8):
        a = k * math.pi / 4 + math.pi / 8
        o.forme(E(f'baleine{k}', None, V(RAYON * math.cos(a), -(SOMMET - BORD) - 0.004, RAYON * math.sin(a)), V(0.006, 0.006, 0.006), couleur=K['bord'], maille=0.3))
    return o


def chapeau():
    """Un chapeau de pluie jaune (un suroît) pendu au crochet du milieu de la patère : la calotte vers +z (la pièce,
    une fois posé tourné), le bord à plat contre le mur. Origine au milieu du bord."""
    o = Objet('qg_chapeau', 'Chapeau de pluie', image=128, mode='assemble', lisse=True)
    K = o.couleurs(jaune='#F2C230', ombre='#D9A21C', ruban='#3D5F95')
    o.forme(C('bord', None, V(0, 0, 0), V(0, 0, 0.008), 0.085, 0.083, R=Rx(0), couleur=K['ombre'], maille=0.35))
    o.forme(E('calotte', None, V(0, 0.0, 0.03), V(0.052, 0.05, 0.04), couleur=K['jaune'], maille=0.35))
    o.forme(T('ruban', None, V(0, 0, 0.018), 0.05, 0.006, R=Rx(math.pi / 2), couleur=K['ruban'], maille=0.4))
    # Le bord descend un peu derrière (la nuque), comme un vrai suroît.
    o.forme(E('nuque', None, V(0, -0.07, 0.004), V(0.07, 0.03, 0.005), couleur=K['ombre'], maille=0.35))
    return o


def volet():
    """Un volet de bois bleu, dehors, sur le côté gauche de la fenêtre : l'origine sur ses gonds (côté mur), il s'étend
    vers +z quand il est fermé ; la page le laisse entrouvert dans le vent et le fait claquer."""
    o = Objet('qg_volet', 'Volet battant', image=128, mode='assemble', lisse=False)
    K = o.couleurs(bleu='#A9D3E0', fonce='#6E9DB5', fer='#3A3A40')
    L, H = 0.33, 0.62

    def planches(P):
        col = np.tile(K['bleu'], (len(P), 1))
        col[((P[:, 2] / (L / 4)) % 1) < 0.06] = K['fonce']
        col[np.abs(np.abs(P[:, 1]) - H * 0.32) < 0.018] = K['fonce']
        return col
    o.forme(Bo('battant', None, V(0, 0, L / 2), V(0.012, H / 2, L / 2), paint=planches))
    # la barre en Z, côté pièce (on la voit par la fenêtre)
    o.forme(Bo('echarpe', None, V(0.013, 0, L / 2), V(0.004, 0.018, L * 0.6), R=Rx(math.atan2(H * 0.64, L)), couleur=K['fonce']))
    for s in (-1, 1):
        o.forme(Bo(f'penture{s}', None, V(0.014, s * H * 0.32, 0.08), V(0.003, 0.012, 0.09), couleur=K['fer']))
        o.forme(C(f'gond{s}', None, V(0, s * H * 0.32 - 0.02, -0.005), V(0, s * H * 0.32 + 0.02, -0.005), 0.007, couleur=K['fer']))
    return o


def seau():
    """Un seau de fer-blanc sous une fuite du toit (la tempête), un peu d'eau dedans. La goutte est jouée par la page."""
    o = Objet('qg_seau', 'Seau sous la fuite', image=128, mode='assemble', lisse=True)
    K = o.couleurs(fer='#AEB6BE', fonce='#7D868F', eau='#6FA3C8', anse='#5A5F66')
    o.forme(C('corps', None, V(0, 0, 0), V(0, 0.16, 0), 0.085, 0.105, couleur=K['fer'], maille=0.35))
    o.forme(T('cercle_bas', None, V(0, 0.02, 0), 0.088, 0.005, couleur=K['fonce'], maille=0.4))
    o.forme(T('cercle_haut', None, V(0, 0.158, 0), 0.105, 0.006, couleur=K['fonce'], maille=0.4))
    o.forme(C('eau', None, V(0, 0.12, 0), V(0, 0.128, 0), 0.098, couleur=K['eau'], maille=0.35))
    o.forme(T('anse', None, V(0, 0.16, 0), 0.105, 0.004, R=Rx(math.pi / 2) @ Rz(0.3), couleur=K['anse'], maille=0.4))
    return o

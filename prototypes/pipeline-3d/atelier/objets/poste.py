# Le décor de la poste du village : un coin de pièce (deux murs et le sol), des casiers à lettres,
# un comptoir, un tapis. Un décor est un objet comme un autre (formes, peinture, volumes surveillés) :
# ce qui a une forme se fabrique à l'atelier ; la lumière et la caméra restent au jeu (three.js).
# Repère : x vers la droite de l'image, z vers le spectateur. Le coin est derrière et à gauche ; le
# milieu de la pièce (où jouent les personnages) est à l'origine.
# Aucun nom ni texte n'est écrit sur le décor : ce qui se lit dans le jeu attend la relecture de Jérémie.
import numpy as np

from fabrique.base import Bo, E, V
from fabrique.ouvrage import Objet

FOND, GAUCHE = -1.25, -1.6           # où sont les deux murs
LARGEUR, HAUTEUR = 3.4, 1.9          # le mur du fond


def decrire():
    o = Objet('poste', 'Poste du village', image=1024, mode='assemble', lisse=False)
    K = o.couleurs(papier='#F2E2C2', motif='#E3CDA4', lambris='#B98A5E', joint='#9C6F47', plinthe='#7E5536',
                   bois='#B07A4F', fonce='#5A3B25', tapis='#C8573F', bordure='#EBC37E', sol='#D7B88E',
                   ciel='#BFE0F2', cadre='#8C5E3A')
    o.decor()

    def mur(P, u):
        # papier peint à petits losanges au-dessus, lambris de bois en bas, plinthe.
        y = P[:, 1]
        col = np.tile(K['papier'], (len(P), 1))
        los = (np.abs(((u * 9) % 1) - 0.5) + np.abs(((y * 9) % 1) - 0.5)) < 0.07
        col[los] = K['motif']
        bas = y < 0.5
        col[bas] = K['lambris']
        col[bas & ((u * 7.5) % 1 < 0.05)] = K['joint']
        col[np.abs(y - 0.5) < 0.012] = K['joint']
        col[y < 0.06] = K['plinthe']
        return col

    def fond(P):
        return mur(P, P[:, 0])

    def cote(P):
        col = mur(P, P[:, 2])
        # une fenêtre peinte : ciel dans un cadre de bois
        f = (np.abs(P[:, 2] + 0.35) < 0.33) & (np.abs(P[:, 1] - 1.15) < 0.3)
        c = (np.abs(P[:, 2] + 0.35) < 0.36) & (np.abs(P[:, 1] - 1.15) < 0.33)
        col[c] = K['cadre']
        col[f] = K['ciel']
        col[f & ((np.abs(P[:, 2] + 0.35) < 0.012) | (np.abs(P[:, 1] - 1.15) < 0.012))] = K['cadre']
        return col

    o.forme(Bo('mur_fond', None, V(0.1, HAUTEUR / 2, FOND - 0.03), V(LARGEUR / 2, HAUTEUR / 2, 0.03), paint=fond, proxy='meuble', partie='meuble'))
    o.forme(Bo('mur_gauche', None, V(GAUCHE - 0.03, HAUTEUR / 2, FOND + 1.1), V(0.03, HAUTEUR / 2, 1.1), paint=cote, proxy='meuble', partie='meuble'))

    # Les casiers à lettres, contre le mur du fond : une caisse de bois, trois colonnes, deux rangées.
    cx, cy, lx, ly, lz = 0.45, 1.12, 0.5, 0.33, 0.14
    z0 = FOND + lz

    def casiers(P):
        col = np.tile(K['bois'], (len(P), 1))
        avant = P[:, 2] > z0 + lz - 0.002
        u = (P[:, 0] - (cx - lx)) / (2 * lx) * 3
        v = (P[:, 1] - (cy - ly)) / (2 * ly) * 2
        creux = avant & ((u % 1) > 0.07) & ((u % 1) < 0.93) & ((v % 1) > 0.1) & ((v % 1) < 0.9)
        col[creux] = K['fonce']
        etiquette = avant & ((u % 1) > 0.3) & ((u % 1) < 0.7) & ((v % 1) > 0.02) & ((v % 1) < 0.09)
        col[etiquette] = K['bordure']
        return col
    o.forme(Bo('casiers', None, V(cx, cy, z0), V(lx, ly, lz), paint=casiers, proxy='meuble', partie='meuble'))

    # Le comptoir, à droite, et son plateau.
    o.forme(Bo('comptoir', None, V(1.05, 0.36, FOND + 0.42), V(0.42, 0.36, 0.22), couleur=K['bois'], proxy='meuble', partie='meuble'))
    o.forme(Bo('plateau', None, V(1.05, 0.74, FOND + 0.42), V(0.46, 0.025, 0.26), couleur=K['fonce'], proxy='meuble', partie='meuble'))

    # Le tapis rond (posé sur le sol, trop fin pour être surveillé).
    def tapis(P):
        r = np.hypot(P[:, 0] / 0.95, (P[:, 2] - 0.05) / 0.62)
        col = np.tile(K['tapis'], (len(P), 1))
        col[(np.abs(r - 0.85) < 0.035) | (np.abs(r - 0.55) < 0.025)] = K['bordure']
        return col
    o.forme(E('tapis', None, V(0, 0.0, 0.05), V(0.95, 0.004, 0.62), paint=tapis))
    return o

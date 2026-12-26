# L'établi des écureuils (lot JH2 de l'horloge détraquée, 24/12) : un établi bas de branches et de planches, sur le haut de la
# berge aux saules. À gauche, un présentoir penché où sont calées trois roues de bois (accroches roue.0 à roue.2, l'étiquette
# de chaque roue face à l'enfant) ; à droite, la petite machine à essayer : un montant, un axe carré (accroche « essai »), un
# pignon en prise avec une roue de douze dents (accroche « pignon », gare_pignon : même pas que la tour).
# Origine : au sol, au milieu ; l'enfant est du côté +z, les écureuils à côté. Aucun écrit n'est peint.
import numpy as np

from fabrique.base import Bo, C, Cy, E, V
from fabrique.matieres import planche
from fabrique.ouvrage import Objet
from objets._gare import MODULE

HAUT_ETABLI, DEMI = 0.32, 0.9          # le dessus ; la demi-longueur
PENTE = 1.02                           # l'angle du présentoir : les étiquettes regardent l'enfant
MACHINE = V(0.55, 0.56, -0.02)         # l'axe d'essai
PRISE = (12 + 9) * MODULE              # la distance de deux roues en prise


def decrire():
    o = Objet('berge_etabli', "L'établi des écureuils", image=512, mode='assemble', lisse=False)
    K = o.couleurs(branche='#7B5434', clair='#C99B62', ecorce='#6A4A30', fer='#3D4148', copeau='#E6C48C', coin='#9A6C45')
    o.forme(Bo('dessus', None, V(0, HAUT_ETABLI - 0.025, 0), V(DEMI, 0.025, 0.24), paint=planche(), proxy='meuble', partie='meuble'))
    for sx in (-1, 1):
        for sz in (-1, 1):                                                       # quatre pieds de branche, un peu écartés
            o.forme(Cy(f'pied{sx}{sz}', None, V(sx * (DEMI - 0.06), -0.1, sz * 0.21), V(sx * (DEMI - 0.16), HAUT_ETABLI - 0.04, sz * 0.15), 0.04, 0.034, couleur=K['branche'], cotes=8, proxy='meuble', partie='meuble'))
        o.forme(Cy(f'traverse{sx}', None, V(sx * (DEMI - 0.1), 0.12, -0.18), V(sx * (DEMI - 0.1), 0.12, 0.18), 0.02, couleur=K['ecorce'], cotes=7))
    # le présentoir : une planche penchée, un rebord où les roues reposent, deux joues
    n, h = V(0, np.cos(PENTE), np.sin(PENTE)), V(0, np.sin(PENTE), -np.cos(PENTE))
    base = np.stack([V(1, 0, 0), n, -h], axis=1)
    c = V(-0.33, HAUT_ETABLI + 0.165, -0.04)
    o.forme(Bo('presentoir', None, c - 0.014 * n, V(0.54, 0.014, 0.18), R=base, paint=planche(), proxy='meuble', partie='meuble'))
    o.forme(Bo('rebord', None, c - 0.17 * h + 0.022 * n, V(0.54, 0.022, 0.012), R=base, couleur=K['branche']))
    for s in (-1, 1):
        o.forme(Bo(f'joue{s}', None, V(c[0] + s * 0.5, HAUT_ETABLI + 0.08, -0.15), V(0.014, 0.085, 0.045), couleur=K['coin']))
    for k in range(3):
        o.accroche(f'roue.{k}', c + V((k - 1) * 0.355, 0, 0) - 0.004 * h, normale=n, haut=h)
    # la petite machine : deux planches debout, l'axe carré, l'axe rond du pignon, deux jambes de force
    a = 0.72
    p = MACHINE + PRISE * V(np.cos(a), np.sin(a), 0)
    o.forme(Bo('montant', None, V(MACHINE[0] + 0.09, HAUT_ETABLI + 0.24, MACHINE[2] - 0.075), V(0.2, 0.245, 0.018), paint=planche(), proxy='meuble', partie='meuble'))
    for s in (-1, 1):
        o.forme(C(f'force{s}', None, V(MACHINE[0] + 0.09 + s * 0.13, HAUT_ETABLI, -0.21), V(MACHINE[0] + 0.09 + s * 0.13, HAUT_ETABLI + 0.3, MACHINE[2] - 0.1), 0.016, couleur=K['branche']))
    o.forme(Cy('palier', None, MACHINE + V(0, 0, -0.06), MACHINE + V(0, 0, -0.004), 0.03, couleur=K['fer'], cotes=14))
    o.forme(Bo('axe', None, MACHINE + V(0, 0, 0.02), V(0.0125, 0.0125, 0.03), couleur=K['fer']))
    o.forme(Cy('axe.pignon', None, p + V(0, 0, -0.06), p + V(0, 0, 0.042), 0.012, couleur=K['fer'], cotes=10))
    o.accroche('essai', MACHINE)
    o.accroche('pignon', p)
    # un maillet, un reste de bois et des copeaux, à l'écart
    o.forme(Cy('maillet.manche', None, V(0.2, HAUT_ETABLI + 0.02, 0.17), V(0.36, HAUT_ETABLI + 0.02, 0.2), 0.011, couleur=K['clair'], cotes=8))
    o.forme(Cy('maillet.tete', None, V(0.165, HAUT_ETABLI + 0.032, 0.21), V(0.185, HAUT_ETABLI + 0.032, 0.12), 0.031, couleur=K['branche'], cotes=10))
    g = np.random.default_rng(4)
    for k in range(9):
        o.forme(E(f'copeau{k}', None, V(g.uniform(0.42, 0.84), HAUT_ETABLI + 0.005, g.uniform(0.06, 0.2)), V(g.uniform(0.01, 0.02), 0.005, 0.009), couleur=K['copeau'], maille=0.4))
    o.appui('dessus', HAUT_ETABLI, 2 * DEMI, 0.4)
    o.zone('etabli', V(0, 0.4, 0), V(DEMI, 0.42, 0.3))
    o.place('devant', [-1.65, 0.8], 1.95)               # à côté : devant, Plume cacherait les étiquettes
    o.place('noisette', [-1.2, 0.2], 0.35)
    o.place('moka', [1.25, 0.1], -0.45)
    return o

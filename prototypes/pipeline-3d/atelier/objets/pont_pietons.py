# Le pont des piétons léger (lot T1, voie « partagée » du pont en trois voies) : les poutres du tas ont été
# partagées ; une seule grosse poutre est montée sur le pont, en travers d'une pile à l'autre le long du passage,
# côté voie (elle borde le passage et barre la voie : pas de train) ; le trou du passage est comblé de rondins que
# Copeau a taillés, liés au saule ; côté aval, une main courante de corde sur des piquets. Les rails pendent
# toujours (pont_casse reste visible). Repère du pont (pont.py) ; la page le montre seulement dans cet état.
import numpy as np

from fabrique.base import Bo, C, Cy, V
from fabrique.ouvrage import Objet
from objets._poutres import DEMI, bois_vieux
from objets.pont import PASSE0, PASSE1, PASSE_H, PILE_X, TROU


def _objet(id, nom):
    o = Objet(id, nom, image=512, mode='assemble', lisse=False)
    o.decor()
    return o, o.couleurs(bois='#8A7558', veine='#6E5B43', fente='#4E4030', rondin='#A88458', coupe='#E3D3A6', lien='#8E8A55',
                         corde='#C9AE72', piquet='#6B5236')


ZB = PASSE0 + DEMI[0] + 0.01


def poutre(o, K):
    """La grosse poutre partagée, posée à plat sur le bord amont du passage, de pile à pile."""
    o.forme(Bo('poutre', None, V(0, PASSE_H + DEMI[1], ZB), V(PILE_X + 0.25, DEMI[1], DEMI[0]), paint=bois_vieux(K)))
    for k, x in enumerate((-PILE_X, -TROU - 0.1, TROU + 0.1, PILE_X)):
        o.forme(Bo(f'lien_poutre{k}', None, V(x, PASSE_H + DEMI[1], ZB), V(0.03, DEMI[1] + 0.012, DEMI[0] + 0.012), couleur=K['lien']))


def rondins(o, K, n=10):
    """Les rondins dans le trou, en travers du passage (le long de z), liés deux par deux (`n` : moins il y en a, plus ils sont gros)."""
    r = TROU / n
    for k in range(n):
        x = -TROU + r * (2 * k + 1)
        a, b = V(x, PASSE_H - r + 0.012, PASSE0 + 0.02), V(x, PASSE_H - r + 0.012, PASSE1 - 0.02)
        o.forme(Cy(f'rondin{k}', None, a, b, r * 0.97, couleur=K['rondin'] * (0.92 + 0.08 * (k % 2)), cotes=10))
        for j, z in enumerate((a[2] - 0.004, b[2] + 0.004)):
            o.forme(Cy(f'coupe{k}_{j}', None, V(x, a[1], z), V(x, a[1], z + (0.004 if j else -0.004)), r * 0.85, couleur=K['coupe'], cotes=10))
    for j, z in enumerate((PASSE0 + 0.2, PASSE1 - 0.2)):
        o.forme(Bo(f'lien_rondins{j}', None, V(0, PASSE_H + 0.003, z), V(TROU, 0.008, 0.018), couleur=K['lien']))


def main_courante(o, K):
    """La main courante de corde, côté aval, sur quatre piquets liés au bord du passage."""
    xs = (-PILE_X + 0.1, -0.7, 0.7, PILE_X - 0.1)
    zc, hc = PASSE1 - 0.05, 0.62
    for k, x in enumerate(xs):
        o.forme(Cy(f'piquet{k}', None, V(x, PASSE_H - 0.25, zc), V(x, PASSE_H + hc + 0.04, zc), 0.025, couleur=K['piquet'], cotes=6))
    for k in range(len(xs) - 1):
        x0, x1 = xs[k], xs[k + 1]
        m = 6
        pts = [V(x0 + (x1 - x0) * t / m, PASSE_H + hc - 0.08 * np.sin(np.pi * t / m), zc) for t in range(m + 1)]
        for j in range(m):
            o.forme(C(f'corde{k}_{j}', None, pts[j], pts[j + 1], 0.012, couleur=K['corde'], maille=0.3))


def morceau(id, nom, forme, **k):
    """Un seul morceau du pont (le chantier à trois, 23/12) : même repère que le pont entier, la page l'y amène."""
    o, K = _objet(id, nom)
    forme(o, K, **k)
    return o


def decrire():
    o, K = _objet('pont_pietons', 'Le pont des piétons (poutres partagées)')
    poutre(o, K)
    rondins(o, K)
    main_courante(o, K)
    o.appui('passage', hauteur=PASSE_H, largeur=2 * PILE_X, profondeur=PASSE1 - ZB - DEMI[0], centre=(0, (ZB + DEMI[0] + PASSE1) / 2))
    return o

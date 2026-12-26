# Ce qui sert à plusieurs objets du décor de la poste (poste_*.py) : un colis ficelé, des mailles
# grossières pour les formes rondes. Le nom commence par « _ » : la fabrique ne le prend pas pour un objet.
import numpy as np

from fabrique.base import Bo, hexa


def grossir(o, maille=0.35):
    """Les formes rondes d'un décor se voient de loin : moins de triangles (le poids suit leur nombre).
    Les grandes (plus de 10 cm) en gardent assez pour rester rondes."""
    for p in o.parts():
        if p.k != 'b':
            gros = max(p.ra, p.rb) if p.k in ('c', 'y') else (float(max(p.r)) if p.k == 'e' else p.M)
            p.maille = maille * 2 if gros > 0.1 else maille


def colis(o, nom, c, r, R, papier='#C9A06A', ficelle='#F3E6C8', timbre='#C8573F', proxy=None):
    """Un colis de papier kraft, ficelé en croix, un timbre dans un coin (aucun texte)."""
    papier, ficelle, timbre = hexa(papier), hexa(ficelle), hexa(timbre)
    c, r = np.asarray(c, float), np.asarray(r, float)

    def peindre(P):
        q = (P - c) @ R
        col = np.tile(papier, (len(P), 1))
        col[(np.abs(q[:, 0]) < 0.006) | (np.abs(q[:, 2]) < 0.006)] = ficelle
        dessus = q[:, 1] > r[1] - 0.002
        col[dessus & (np.abs(q[:, 0] - r[0] * 0.6) < r[0] * 0.18) & (np.abs(q[:, 2] - r[2] * 0.55) < r[2] * 0.2)] = timbre
        return col
    return o.forme(Bo(nom, None, c, r, R=R, paint=peindre, proxy=proxy, partie='meuble' if proxy else None))

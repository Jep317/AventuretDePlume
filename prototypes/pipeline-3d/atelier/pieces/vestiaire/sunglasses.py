# Les lunettes de soleil : la monture des lunettes, presque carrée, avec des verres sombres et un reflet.
import numpy as np

from fabrique.base import hexa
from pieces import lunettes

COULEURS = ['noir', 'rouge', 'bleu', 'jaune', 'rose']


def verre(c, G, R):
    def f(P):
        q = (P - c) @ G / R
        k = np.clip(0.5 + 0.5 * q[:, 1], 0, 1)[:, None]            # plus clair vers le bas
        col = hexa('#20222F') * k + hexa('#4A4F70') * (1 - k)
        s = q[:, 0] + 0.7 * q[:, 1]
        col[((np.abs(s + 0.35) < 0.09) | (np.abs(s + 0.1) < 0.035)) & (np.hypot(q[:, 0], q[:, 1]) < 0.75)] = hexa('#8E95BC')
        return col
    return f


def decrire(p, c):
    a = lunettes.decrire(p, ident='sunglasses', monture=c, epais=0.12, lacets=(0.95, 1.1, 1.25), verre=verre)
    a.nom, a.image = 'Lunettes de soleil', 256
    return a

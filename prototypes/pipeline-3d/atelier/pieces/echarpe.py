# L'écharpe : un tour de cou rayé, un nœud sur le devant, et deux pans souples qui pendent sur le
# ventre. Forme d'origine : makePlume (prototypes/personnages-libres/src/characters.ts).
# Elle se taille sur l'ancre « cou » et sur la surface du buste, lue sur les formes du personnage.
import numpy as np

from fabrique.base import C, E, T, V, Yu, Zf, rayures, unit
from fabrique.ouvrage import Piece


def decrire(p):
    a = Piece('echarpe', p, 'cou', 'Écharpe', image=256, tris=3000)
    K = a.couleurs(echarpe='#F0655A', fonce='#D44F47', clair='#FFD9A8')
    cou = p.info['ancres']['cou']
    c, r = cou['centre'], cou['rayon']
    epais = 0.3 * r                                                # le petit rayon du tour de cou
    tour = rayures(c, Yu, Zf, 9, K['echarpe'], K['fonce'], part=0.2)
    a.forme(T('tour', 'chest', c, 1.08 * r, epais, couleur=K['echarpe'], paint=tour, proxy='corps', partie='chest'))
    # Le nœud : sur le devant du tour, un peu de côté, à cheval sur le tour (il le touche toujours).
    cote = 0.35
    noeud = c + V(1.08 * r * np.sin(cote), -0.8 * epais, 1.08 * r * np.cos(cote) + 0.6 * epais)
    rn = 0.75 * epais
    a.forme(E('noeud', 'chest', noeud, V(1.1 * rn, 1.2 * rn, 0.85 * rn), couleur=K['echarpe']))
    # Les deux pans : trois morceaux chacun, qui partent du nœud et tombent devant le ventre.
    long = 0.32 * p.mes['cou']                                     # un pan fait à peu près un tiers du buste
    larg = 0.85 * epais
    # les pans s'écartent du buste, du ventre, et de la tête quand elle se baisse
    evite = [q.nom for q in p.parts() if q.proxy == 'corps' and q.os in ('chest', 'hips', 'head', 'jaw') and q.k == 'e']
    for nom, sx in (('panA', 1), ('panB', -1)):
        d0 = unit(V(0.4 * sx, -1, 0.35))                         # les deux pans s'écartent l'un de l'autre
        pt = noeud + V(0.7 * sx * rn, -0.5 * rn, 0.3 * rn)
        parent, noms = 'chest', []
        for i in range(3):
            q = pt + (long / 3) * d0
            os_ = f'{nom}{i + 1}'
            a.os(os_, pt, q, parent)
            a.forme(C(f'{nom}m{i + 1}', os_, pt, q, larg, larg * 0.95, plat=0.4, face=Zf, couleur=K['echarpe'], proxy='souple', partie='souple'))
            parent, pt = os_, q
            noms.append(os_)
        a.forme(E(f'{nom}Frange', noms[-1], pt, V(larg, 0.25 * larg, 0.4 * larg), couleur=K['clair']))
        a.souple(nom, noms, d0, [0.4, 1.2, 2.0], [larg * 0.6] * 3, evite=evite, parent='chest', bout=0.25 * larg)
    return a

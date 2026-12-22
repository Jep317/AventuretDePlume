# Le monocle : un cerclage devant l'œil gauche, sa chaînette qui pend le long de la joue.
from fabrique.base import C, E, T, V, frame_y, unit
from fabrique.ouvrage import Piece

COULEURS = ['dore', 'argent', 'noir', 'marron']


def decrire(p, c):
    a = Piece('owlmonocle', p, 'yeux', 'Monocle', image=128, tris=2400, voxel=0.0024, plusieurs=True)
    y = p.info['ancres']['yeux']
    n, h, R = y['regardL'], y['hautL'], 1.2 * y['rayonL']
    fil = 0.0088
    m = y['sommetL'] + 1.6 * fil * n
    F = frame_y(n, h)
    a.forme(T('cerclage', 'head', m, R, fil, R=F, couleur=c))
    cote = F[:, 0] * (1 if F[0, 0] > 0 else -1)
    pt = m + unit(cote - 0.35 * h) * (R + 0.8 * fil)
    a.forme(T('anneau', 'head', pt, 0.008, 0.0035, couleur=c))
    # La chaînette : trois os, trois perles par os.
    noms, parent, d0 = [], 'head', V(0, -1, 0)
    for i in range(3):
        q = pt + 0.042 * d0
        a.os(f'chaine{i + 1}', pt, q, parent)
        a.forme(C(f'fil{i}', f'chaine{i + 1}', pt, q, 0.0032, couleur=c))
        for k in (0.2, 0.53, 0.86):
            a.forme(E(f'maille{i}{k}', f'chaine{i + 1}', pt + k * (q - pt), V(0.0052, 0.0068, 0.0052), couleur=c))
        parent, pt = f'chaine{i + 1}', q
        noms.append(parent)
    a.forme(E('perle', parent, pt, V(0.0095, 0.0095, 0.0095), couleur=c))
    evite = [q.nom for q in p.parts() if q.proxy == 'corps' and q.os in ('chest', 'hips', 'head') and q.k == 'e']
    a.souple('chaine', noms, d0, [0.0, 0.0, 0.0], [0.007] * 3, evite=evite, parent='head', bout=0.009)
    return a

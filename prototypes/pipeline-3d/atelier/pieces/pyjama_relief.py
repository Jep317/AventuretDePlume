# Le relief du pyjama : le col, les boutons, les revers, les poignets et les chevilles.
# Les rayures, elles, sont peintes sur la peau (tenue « pyjama » du personnage).
from fabrique.base import SIDES, E, T, V, Zf, euler, frame_y
from fabrique.ouvrage import Piece


def decrire(p):
    a = Piece('pyjama_relief', p, 'corps', 'Pyjama (col, boutons, poignets)', image=128, tris=2600, plusieurs=True)
    K = a.couleurs(creme='#FFF3D6')
    W, M = p.WAIST, p.membres
    cou = p.info['ancres']['cou']
    a.forme(T('col', 'chest', cou['centre'], cou['rayon'], 0.03, couleur=K['creme']))
    for i, (y, z) in enumerate([(0.205, 0.158), (0.13, 0.178), (0.055, 0.17)]):
        a.forme(E(f'bouton{i}', 'chest', W + V(0, y, z), V(0.02, 0.02, 0.012), couleur=K['creme']))
    for nom, s in SIDES:
        m = M[nom]
        a.forme(E('revers' + nom, 'chest', W + V(s * 0.05, 0.25, 0.108), V(0.05, 0.026, 0.014), R=euler(-0.5, s * 0.35, -s * 0.55), couleur=K['creme']))
        long = p.mes['avantbras']
        a.forme(T('poignet' + nom, 'foreArm' + nom, m['el'] + (long - 0.02) * m['d'], p.part('avantbras' + nom).rb - 0.003, 0.014, R=frame_y(m['d'], Zf), couleur=K['creme']))
        a.forme(T('cheville' + nom, 'shin' + nom, m['kn'] + (m['an'] - m['kn']) * 0.85, p.part('jambe' + nom).rb - 0.005, 0.014, R=frame_y(m['an'] - m['kn'], Zf), couleur=K['creme']))
    return a

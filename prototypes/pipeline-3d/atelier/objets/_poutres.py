# Les grosses poutres du vieux pont (lot T1 du pont en trois voies, 21/12) : un seul tas, échoué par la crue sur la
# berge ouest, juste en aval du pont ; Augustin les veut pour la charpente du pont, Firmin pour la base de son
# barrage (plume-castors-role.md : « un seul tas de GROSSES POUTRES, réclamé par les deux »).
# Commun au tas (pont_poutres) et aux deux poutres qu'on tire (pont_poutre). Le « _ » : pas un objet.
#
# Repère du tas : origine au bord de la berge ouest, au niveau du haut de la berge (y = 0) ; +x vers la rivière.
# Près du pont, la berge descend à 45° (src/riviere-relief.ts) : son arête est en x = ARETE, l'eau en y = EAU.
# Une poutre échouée s'appuie sur l'arête, son bout haut dépasse au-dessus de l'herbe (Augustin le prend à hauteur
# de poitrine depuis la berge), son bout bas trempe dans l'eau (Firmin le prend en nageant).
import numpy as np

from fabrique.base import Bo, Cy, V

ARETE = 0.4                 # l'arête de la berge dans le repère du tas
EAU = -1.6
DEMI = (0.11, 0.13)         # demi-section d'une grosse poutre (22 × 26 cm, comme les longerons du vieux pont)
HAUT = np.array([0.05, 0.42])       # bout haut (x, y) de l'axe d'une poutre échouée
BAS = np.array([2.45, -1.62])       # bout bas, dans l'eau


def axe(dz=0.0, haut=HAUT, bas=BAS):
    a, b = V(haut[0], haut[1], dz), V(bas[0], bas[1], dz)
    return a, b


def bois_vieux(K, u=(1.0, 0.0, 0.0)):
    """Un vieux bois de charpente, gris-brun, veiné dans le sens de la poutre (`u`), plus sombre et mouillé là où
    l'eau l'a pris."""
    u = np.asarray(u, float) / np.linalg.norm(u)
    n = np.cross(u, [0.0, 0.0, 1.0]) if abs(u[2]) < 0.9 else np.array([1.0, 0.0, 0.0])
    n /= np.linalg.norm(n)
    m = np.cross(u, n)

    def f(P):
        col = np.tile(K['bois'], (len(P), 1))
        a, b, c = P @ u, P @ n, P @ m
        veine = np.sin(b * 55 + np.sin(a * 3.1) * 1.5) + np.sin(c * 47 + np.sin(a * 2.3 + 1) * 1.5)
        col[veine > 1.35] = K['veine']
        col[(np.abs(np.sin(b * 9 + a * 0.4)) < 0.05) & (np.sin(a * 5) > 0)] = K['fente']
        col = np.where((P[:, 1] < EAU + 0.35 + 0.05 * np.sin(P[:, 0] * 9))[:, None], col * 0.62, col)    # mouillé
        return col
    return f


def poutre(o, n, a, b, K, demi=DEMI, roule=0.0, prises=False):
    """Une grosse poutre carrée de a à b : le corps, deux ferrures, un boulon arraché, un bout éclaté (le haut).
    `prises` : les deux bouts se prennent à deux mains (« tirer.haut » depuis la berge, « tirer.bas » depuis l'eau)."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    L = np.linalg.norm(d)
    u = d / L
    w = np.array([0.0, 0.0, 1.0])
    v = np.cross(w, u)
    v /= np.linalg.norm(v)
    c, s = np.cos(roule), np.sin(roule)
    v, w = v * c + w * s, -v * s + w * c
    R = np.stack([u, v, w], axis=1)
    o.forme(Bo(f'{n}', None, (a + b) / 2, V(L / 2, demi[1], demi[0]), R=R, paint=bois_vieux(K, u), proxy='objet' if prises else None,
               partie='objet' if prises else None))
    # un bout éclaté (en haut) : trois échardes qui dépassent
    for k, (dv, dw, l) in enumerate(((0.06, -0.05, 0.12), (-0.05, 0.04, 0.08), (0.02, 0.07, 0.1))):
        p0 = a + v * dv + w * dw
        o.forme(Bo(f'{n}_echarde{k}', None, p0 - u * l / 2, V(l / 2 + 0.02, 0.018, 0.014), R=R, couleur=K['clair']))
    # deux ferrures (bandes de fer rouillé) et le boulon arraché
    for k, t in enumerate((0.3, 0.72)):
        p = a + u * L * t
        o.forme(Bo(f'{n}_fer{k}', None, p, V(0.025, demi[1] + 0.006, demi[0] + 0.006), R=R, couleur=K['fer']))
    p = a + u * L * 0.52 + v * (demi[1] + 0.005)
    o.forme(Cy(f'{n}_boulon', None, p, p + v * 0.05, 0.022, couleur=K['fer'], cotes=6))
    if prises:
        # Les mains passent de part et d'autre du bout (paumes vers la poutre) ; « ecart » : entre les deux paumes.
        for nom, t in (('tirer.haut', 0.1), ('tirer.bas', 0.9)):
            p = a + u * L * t
            o.prise(nom, 'deux-mains', centre=[round(float(x), 4) for x in p], ecart=2 * demi[0], largeur=2 * demi[0], hauteur=2 * demi[1],
                    profondeur=0.2, mains=dict(L=dict(point=[round(float(x), 4) for x in p + w * demi[0]], paume=[float(-x) for x in w]),
                                               R=dict(point=[round(float(x), 4) for x in p - w * demi[0]], paume=[float(x) for x in w])))
        # les deux bouts de l'axe (la page fait glisser la poutre de l'un vers l'autre pour montrer qui tire)
        o.accroche('bout.haut', [round(float(x), 4) for x in a], normale=(0, 1, 0), haut=(0, 0, -1))
        o.accroche('bout.bas', [round(float(x), 4) for x in b], normale=(0, 1, 0), haut=(0, 0, -1))


def couleurs(o):
    return o.couleurs(bois='#8A7558', veine='#6E5B43', fente='#4E4030', clair='#B8A07A', fer='#5E4636')

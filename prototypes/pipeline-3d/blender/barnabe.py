# Fabrique Barnabé en UN maillage à squelette, sans écran, avec Blender (paquet Python bpy).
#
#   python blender/barnabe.py modele
#
# Ce que fait le script, dans l'ordre :
#   1. décrit Barnabé par ses formes (les mêmes mesures que prototypes/personnages-libres) ;
#   2. demande à Blender de les fondre en une seule peau (remaillage par voxels), de la lisser et
#      de l'alléger ;
#   3. déplie la peau (UV) et peint UNE image de couleurs, forme par forme ;
#   4. pose le squelette et calcule de quel os dépend chaque point de la peau ;
#   5. écrit deux mouvements du corps (« repos », « pencher ») ;
#   6. exporte : barnabe.glb (peau, squelette, mouvements), barnabe.png (couleurs),
#      barnabe.json (ce que le jeu doit savoir : mains, charnières, volumes de contrôle),
#      barnabe.blend (le même Barnabé, à ouvrir et retoucher dans Blender).
#
# Repère du jeu partout dans ce fichier : x vers la gauche du personnage, y vers le haut, z vers
# l'avant, en mètres. La conversion vers Blender (z en haut) ne se fait qu'au moment d'écrire.
import json
import math
import os
import sys
import time

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector
from PIL import Image

OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'modele')
TEX = int(os.environ.get('TEX', 1024))          # hauteur de l'image ; elle est deux fois plus large
TRIS_CORPS = int(os.environ.get('TRIS_CORPS', 16000))
TRIS_TETE = int(os.environ.get('TRIS_TETE', 12000))
VOXEL = float(os.environ.get('VOXEL', 0.004))
os.makedirs(OUT, exist_ok=True)
T0 = time.time()


def log(*a):
    print(f'[{time.time() - T0:6.1f} s]', *a, flush=True)


# ─── Petites mathématiques ────────────────────────────────────────────────────
def V(*a):
    return np.array(a, dtype=float)


def unit(v):
    v = np.asarray(v, dtype=float)
    return v / np.linalg.norm(v)


def Rx(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def Ry(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def Rz(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


def euler(x, y, z):
    """Le même ordre que three.js (XYZ)."""
    return Rx(x) @ Ry(y) @ Rz(z)


def axis_angle(axis, a):
    x, y, z = unit(axis)
    c, s = math.cos(a), math.sin(a)
    C = 1 - c
    return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])


def frame_y(y, hint):
    """Un repère dont l'axe y est donné, et dont l'axe z est au plus près de `hint`."""
    y = unit(y)
    z = unit(np.asarray(hint, dtype=float) - y * np.dot(hint, y))
    return np.stack([np.cross(y, z), y, z], axis=1)


def hexa(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])


def B3(p):
    """Du repère du jeu vers celui de Blender."""
    p = np.asarray(p, dtype=float)
    return np.stack([p[..., 0], -p[..., 2], p[..., 1]], axis=-1)


def G3(p):
    """Du repère de Blender vers celui du jeu."""
    p = np.asarray(p, dtype=float)
    return np.stack([p[..., 0], p[..., 2], -p[..., 1]], axis=-1)


# ─── Formes de base ───────────────────────────────────────────────────────────
def sphere_mesh(nu=28, nv=14, upto=None):
    """Sphère de rayon 1, pôle sur +y. `upto` : ne garde que les anneaux jusqu'à cet angle (coque ouverte)."""
    verts = [(0.0, 1.0, 0.0)]
    rings = nv - 1 if upto is None else nv
    for i in range(1, rings + 1):
        ph = (math.pi if upto is None else upto) * i / nv
        for j in range(nu):
            th = 2 * math.pi * j / nu
            verts.append((math.sin(ph) * math.cos(th), math.cos(ph), math.sin(ph) * math.sin(th)))
    faces = []
    for j in range(nu):
        faces.append((0, 1 + (j + 1) % nu, 1 + j))
    for i in range(rings - 1):
        a, b = 1 + i * nu, 1 + (i + 1) * nu
        for j in range(nu):
            k = (j + 1) % nu
            faces.append((a + j, a + k, b + k))
            faces.append((a + j, b + k, b + j))
    if upto is None:
        last = len(verts)
        verts.append((0.0, -1.0, 0.0))
        a = 1 + (rings - 1) * nu
        for j in range(nu):
            faces.append((last, a + j, a + (j + 1) % nu))
    return np.array(verts), np.array(faces)


def torus_mesh(major, minor, nu=36, nv=12):
    verts = []
    for i in range(nu):
        u = 2 * math.pi * i / nu
        for j in range(nv):
            v = 2 * math.pi * j / nv
            r = major + minor * math.cos(v)
            verts.append((r * math.cos(u), minor * math.sin(v), r * math.sin(u)))
    faces = []
    for i in range(nu):
        for j in range(nv):
            a, b, c, d = i * nv + j, ((i + 1) % nu) * nv + j, ((i + 1) % nu) * nv + (j + 1) % nv, i * nv + (j + 1) % nv
            faces.append((a, c, b))
            faces.append((a, d, c))
    return np.array(verts), np.array(faces)


class Part:
    """Une forme de Barnabé : où elle est, quel os la porte, comment on la peint."""

    def __init__(self, nom, os_, k, couleur='#FFFFFF', paint=None, proxy=None, partie=None, sig=None, **kw):
        self.nom, self.os, self.k = nom, os_, k
        self.couleur = hexa(couleur)
        self.paint = paint
        self.proxy = proxy      # genre du volume de contrôle (None : pas de volume)
        self.partie = partie or os_
        self.__dict__.update(kw)
        if k == 'e':
            self.c, self.r = np.asarray(self.c, float), np.asarray(self.r, float)
            self.R = np.asarray(kw.get('R', np.eye(3)), float)
            self.taille = float(min(self.r))
        elif k == 'c':
            self.a, self.b = np.asarray(self.a, float), np.asarray(self.b, float)
            self.taille = float(min(self.ra, self.rb))
        else:
            self.c = np.asarray(self.c, float)
            self.R = np.asarray(kw.get('R', np.eye(3)), float)
            self.taille = float(self.m)
        self.sig = sig or max(0.08 * (max(self.ra, self.rb) if k == 'c' else (float(np.mean(self.r)) if k == 'e' else self.m)), 0.0012)

    def sdf(self, P):
        if self.k == 'e':
            L = (P - self.c) @ self.R
            k0 = np.linalg.norm(L / self.r, axis=1)
            k1 = np.linalg.norm(L / (self.r * self.r), axis=1)
            return np.where(k1 < 1e-9, -self.taille, k0 * (k0 - 1) / np.maximum(k1, 1e-9))
        if self.k == 'c':
            ab = self.b - self.a
            t = np.clip(((P - self.a) @ ab) / float(ab @ ab), 0, 1)
            return np.linalg.norm(P - self.a - t[:, None] * ab, axis=1) - (self.ra + (self.rb - self.ra) * t)
        L = (P - self.c) @ self.R
        return np.hypot(np.hypot(L[:, 0], L[:, 2]) - self.M, L[:, 1]) - self.m

    def mesh(self):
        if self.k == 'e':
            v, f = sphere_mesh(32, 16)
            return self.c + (v * self.r) @ self.R.T, f
        if self.k == 'c':
            v, f = sphere_mesh(20, 10)
            F = frame_y(self.b - self.a, V(0.0123, 0.31, 1))
            haut = v[:, 1] >= -1e-9
            w = np.where(haut[:, None], v * self.rb, v * self.ra) @ F.T
            return np.where(haut[:, None], self.b, self.a) + w, f
        v, f = torus_mesh(self.M, self.m)
        return self.c + v @ self.R.T, f

    def color(self, P):
        if self.paint:
            return self.paint(P)
        return np.tile(self.couleur, (len(P), 1))


def E(nom, os_, c, r, R=None, **kw):
    return Part(nom, os_, 'e', c=c, r=r, R=np.eye(3) if R is None else R, **kw)


def C(nom, os_, a, b, ra, rb=None, **kw):
    return Part(nom, os_, 'c', a=a, b=b, ra=ra, rb=ra if rb is None else rb, **kw)


def T(nom, os_, c, M, m, R=None, **kw):
    return Part(nom, os_, 't', c=c, M=M, m=m, R=np.eye(3) if R is None else R, **kw)


# ─── Barnabé : les mesures (reprises de personnages-libres/src/characters.ts) ──
COL = dict(fur='#9A9BA8', dark='#3F3E4B', white='#FBF6EC', nose='#2A2630', pyj='#7DB3E8', pyjDeep='#5E97D3', cream='#FFF3D6',
           cap='#E8675C', pink='#F2A0A0', ink='#2D3047', eye='#FFFDF6', iris='#9A6B3F', irisLight='#C9925A', pupil='#1B1410')
K = {k: hexa(v) for k, v in COL.items()}

JAMBE = math.radians(5)                                   # les jambes s'écartent un peu
HIPS = V(0, 0.05 + 0.05 + 0.4 * math.cos(JAMBE), 0)       # le bassin, debout
WAIST = HIPS + V(0, 0.16, 0)
NECK = WAIST + V(0, 0.28, 0)
HEADC = NECK + V(0, 0.16, 0)
HEADR = V(0.225, 0.2, 0.2)
BRAS = math.radians(45)                                   # pose de fabrication : les bras à 45°
SIDES = (('L', 1.0), ('R', -1.0))
Zf = V(0, 0, 1)
Yu = V(0, 1, 0)

bones = {}       # nom -> dict(tete, bout, parent, deform)
hinges = {}      # nom de l'os -> dict(axe, ...)
corps, tete, coques = [], [], []
info = {'mains': {}, 'pieds': {}, 'bras': {}, 'yeux': {}, 'bonnet': None}


def bone(nom, a, b, parent=None, deform=True):
    bones[nom] = dict(tete=np.asarray(a, float), bout=np.asarray(b, float), parent=parent, deform=deform)


def stripes(origin, axis, ref, n):
    """Les rayures du pyjama : n bandes crème autour d'un axe."""
    axis, ref = unit(axis), unit(ref)
    ref = unit(ref - axis * (ref @ axis))
    side = np.cross(axis, ref)

    def f(P):
        v = P - origin
        u = (np.arctan2(v @ side, v @ ref) / (2 * math.pi) * n) % 1.0
        # un bord adouci sur un huitième de la bande : le trait reste net sans crénelage
        k = np.clip((0.125 - np.abs(u - 0.5)) / 0.02 + 0.5, 0, 1)
        return K['pyj'] + (K['cream'] - K['pyj']) * k[:, None]
    return f


def ellipse(P, c, R, rx, ry, depth=0.05):
    q = (P - c) @ R
    return ((q[:, 0] / rx) ** 2 + (q[:, 1] / ry) ** 2 < 1) & (np.abs(q[:, 2]) < depth)


# Le tronc ----------------------------------------------------------------------
bone('hips', HIPS, WAIST)
bone('chest', WAIST, NECK, 'hips')
bone('head', NECK, NECK + V(0, 0.2, 0), 'chest')
BELLYC = HIPS + V(0, 0.09, 0.012)
torse = stripes(V(0, 0, 0.006), Yu, Zf, 14)
HEM_Y = BELLYC[1] + 0.235 * math.cos(1.78)


def paint_belly(P):
    col = torse(P)
    col[np.abs(P[:, 1] - HEM_Y) < 0.006] = K['cream']       # le liseré au bas de la veste
    return col


POCKET_C = WAIST + V(0.105, 0.14, 0.143)
POCKET_R = euler(-0.12, 0.62, 0)


def paint_chest(P):
    col = torse(P)
    devant = P[:, 2] > 0.05
    for (c, rx, ry, rz, key) in [((0, 0, 0), 0.05, 0.045, 0, 'pyjDeep'), ((0, -0.004, 0), 0.043, 0.038, 0, 'pyj'), ((0.008, 0.034, 0), 0.024, 0.02, 0.3, 'white'), ((0.012, 0.04, 0), 0.01, 0.01, 0, 'cap')]:
        col[devant & ellipse(P, POCKET_C + POCKET_R @ V(*c), POCKET_R @ Rz(rz), rx, ry)] = K[key]
    return col


corps.append(E('ventre', 'hips', BELLYC, V(0.24, 0.235, 0.22), paint=paint_belly, proxy='corps'))
corps.append(E('buste', 'chest', WAIST + V(0, 0.12, 0), V(0.2, 0.19, 0.18), paint=paint_chest, proxy='corps'))
corps.append(T('col', 'chest', WAIST + V(0, 0.265, 0.005), 0.1, 0.03, couleur=COL['cream']))
for i, (y, z) in enumerate([(0.205, 0.158), (0.13, 0.178), (0.055, 0.17)]):
    corps.append(E(f'bouton{i}', 'chest', WAIST + V(0, y, z), V(0.02, 0.02, 0.012), couleur=COL['cream']))
for nom, s in SIDES:
    corps.append(E('revers' + nom, 'chest', WAIST + V(s * 0.05, 0.25, 0.108), V(0.05, 0.026, 0.014), R=euler(-0.5, s * 0.35, -s * 0.55), couleur=COL['cream']))
# La queue.
TAIL0 = HIPS + V(0, -0.03, -0.17)
TR = Rx(-0.3)
bone('tail', TAIL0, TAIL0 + TR @ V(0, 0, -0.13), 'hips')
corps.append(E('queue', 'tail', TAIL0 + TR @ V(0, 0, -0.05), V(0.06, 0.055, 0.085), R=TR, couleur=COL['fur'], proxy='corps', partie='hips'))
corps.append(E('queueBout', 'tail', TAIL0 + TR @ V(0, 0.005, -0.115), V(0.04, 0.036, 0.04), R=TR, couleur=COL['white']))

# Les bras ----------------------------------------------------------------------
HAND = dict(xs=[-0.035, 0, 0.035], y=0.09, len=[0.04, 0.034], r=0.017, open=[0.1, 0.08], closed=[1.0, 1.15], splay=0.2)
for nom, s in SIDES:
    d = V(s * math.sin(BRAS), -math.cos(BRAS), 0)             # le long du bras
    Zp = V(-s * math.cos(BRAS), -math.sin(BRAS), 0)           # la paume regarde le corps et le sol
    sh = WAIST + V(s * 0.2, 0.2, 0)
    el = sh + 0.22 * d
    wr = el + 0.22 * d
    bone('upperArm' + nom, sh, el, 'chest')
    bone('foreArm' + nom, el, wr, 'upperArm' + nom)
    bone('hand' + nom, wr, wr + 0.1 * d, 'foreArm' + nom)
    raies = stripes(sh, d, Zf, 7)

    def manche(P, raies=raies, sh=sh, d=d):
        col = raies(P)
        col[(P - sh) @ d > 0.42] = K['dark']                 # au-delà du revers, c'est déjà la patte
        return col
    corps.append(C('bras' + nom, 'upperArm' + nom, sh, el, 0.074, 0.066, paint=manche, proxy='membre'))
    corps.append(C('avantbras' + nom, 'foreArm' + nom, el, wr - 0.03 * d, 0.066, 0.057, paint=manche, proxy='membre'))   # la manche s'arrête au poignet : pas de bosse sous la paume
    corps.append(T('poignet' + nom, 'foreArm' + nom, el + 0.2 * d, 0.054, 0.014, R=frame_y(d, Zf), couleur=COL['cream']))
    HF = np.stack([Zf, d, Zp], axis=1)                        # repère de la main : travers, doigts, paume

    def paint_palm(P, wr=wr, HF=HF):
        col = np.tile(K['dark'], (len(P), 1))
        q = (P - wr) @ HF
        cote = q[:, 2] > 0.008
        for (cx, cy, rx, ry) in [(0, 0.046, 0.024, 0.02), (-0.028, 0.08, 0.009, 0.009), (0.028, 0.08, 0.009, 0.009)]:
            col[cote & (((q[:, 0] - cx) / rx) ** 2 + ((q[:, 1] - cy) / ry) ** 2 < 1)] = K['pink']
        return col
    corps.append(E('paume' + nom, 'hand' + nom, wr + 0.05 * d, V(0.054, 0.052, 0.027), R=HF, paint=paint_palm, proxy='corps'))
    doigts = []
    for i, x in enumerate(HAND['xs']):
        base = wr + HAND['y'] * d + x * Zf
        dr = d * math.cos(HAND['splay'] * (i - 1)) + Zf * math.sin(HAND['splay'] * (i - 1))
        axe = unit(np.cross(dr, Zp))
        d1 = axis_angle(axe, HAND['open'][0]) @ dr
        d2 = axis_angle(axe, HAND['open'][0] + HAND['open'][1]) @ dr
        p1 = base + HAND['len'][0] * d1
        p2 = p1 + HAND['len'][1] * d2
        na, nb = f'finger{i + 1}a{nom}', f'finger{i + 1}b{nom}'
        bone(na, base, p1, 'hand' + nom)
        bone(nb, p1, p2, na)
        hinges[na] = dict(axe=axe, de=HAND['open'][0], a=HAND['closed'][0])
        hinges[nb] = dict(axe=axe, de=HAND['open'][1], a=HAND['closed'][1])
        corps.append(C(f'doigt{i + 1}a{nom}', na, base, p1, HAND['r'], couleur=COL['dark'], proxy='doigt', partie='hand' + nom))
        corps.append(C(f'doigt{i + 1}b{nom}', nb, p1, p2, HAND['r'] * 0.94, couleur=COL['dark'], proxy='doigt', partie='hand' + nom))
        doigts.append(dict(base=base, dir=dr, axe=axe, len=HAND['len'], r=HAND['r'], os=[na, nb]))
    tb = wr + 0.03 * d + 0.052 * Zf + 0.006 * Zp
    t0 = unit((d * math.cos(0.75) + Zf * math.sin(0.75)) * math.cos(0.15) + Zp * math.sin(0.15))
    t1 = unit(d * math.cos(1.5) + Zp * math.sin(1.5))
    bone('thumb' + nom, tb, tb + 0.036 * t0, 'hand' + nom)
    hinges['thumb' + nom] = dict(axe=unit(np.cross(t0, t1)), de=0.0, a=math.acos(float(t0 @ t1)))
    corps.append(C('pouce' + nom, 'thumb' + nom, tb, tb + 0.036 * t0, HAND['r'], couleur=COL['dark'], proxy='doigt', partie='hand' + nom))
    info['mains'][nom] = dict(os='hand' + nom, poignet=wr, doigts=d, paume=Zp, travers=Zf, centre=wr + 0.06 * d, demiEpaisseur=0.027,
                              chaine=doigts, pouce=dict(base=tb, dir=t0, len=0.036, r=HAND['r'], os='thumb' + nom))
    info['bras'][nom] = dict(epaule=sh, coude=el, poignet=wr, charniere=unit(np.cross(d, Zf)), os=['upperArm' + nom, 'foreArm' + nom, 'hand' + nom])

# Les jambes --------------------------------------------------------------------
for nom, s in SIDES:
    hp = HIPS + V(s * 0.105, -0.05, 0)
    dl = V(s * math.sin(JAMBE), -math.cos(JAMBE), 0)
    kn = hp + 0.2 * dl + V(0, 0, 0.012)                      # le genou un peu en avant : il sait de quel côté plier
    an = hp + 0.4 * dl
    bone('thigh' + nom, hp, kn, 'hips')
    bone('shin' + nom, kn, an, 'thigh' + nom)
    bone('foot' + nom, an, an + V(0, -0.012, 0.11), 'shin' + nom)
    bone('ikFoot' + nom, an, an + V(0, -0.012, 0.11), None, deform=False)
    raies = stripes(hp, dl, Zf, 9)

    def jambe(P, raies=raies, hp=hp, dl=dl):
        col = raies(P)
        col[(P - hp) @ dl > 0.365] = K['dark']
        return col
    corps.append(C('cuisse' + nom, 'thigh' + nom, hp, kn, 0.09, 0.081, paint=jambe, proxy='membre'))
    corps.append(C('jambe' + nom, 'shin' + nom, kn, an - 0.03 * unit(an - kn), 0.081, 0.073, paint=jambe, proxy='membre'))
    corps.append(T('cheville' + nom, 'shin' + nom, kn + (an - kn) * 0.85, 0.068, 0.014, R=frame_y(an - kn, Zf), couleur=COL['cream']))
    corps.append(E('pied' + nom, 'foot' + nom, an + V(0, -0.004, 0.04), V(0.068, 0.046, 0.1), couleur=COL['dark'], proxy='corps'))
    corps.append(E('talon' + nom, 'foot' + nom, an + V(0, 0, -0.01), V(0.05, 0.045, 0.05), couleur=COL['dark']))
    info['pieds'][nom] = dict(cheville=an, hanche=hp, genou=kn, os=['thigh' + nom, 'shin' + nom, 'foot' + nom])

# La tête -----------------------------------------------------------------------
BACK = Rx(-0.35) @ Zf


def paint_head(P):
    n = (P - HEADC) / HEADR
    n = n / np.linalg.norm(n, axis=1)[:, None]
    col = np.tile(K['white'], (len(P), 1))
    col[n @ BACK < 0] = K['fur']                             # l'arrière du crâne, gris comme le dos
    al = np.degrees(np.arctan2(n[:, 2], n[:, 1]))            # 0 en haut, 90 devant
    ax = np.abs(n[:, 0])
    col[(ax > math.cos(math.radians(80))) & (ax < math.cos(math.radians(50))) & (al > -72) & (al < 124)] = K['dark']
    for s in (1, -1):                                        # le rose des joues
        col[(P[:, 2] > HEADC[2]) & ellipse(P, NECK + V(s * 0.152, 0.118, 0.143), Ry(s * 0.85), 0.034 * 0.6, 0.024 * 0.6, 0.03)] = K['pink']
    return col


def paint_muzzle(P):
    col = np.tile(K['white'], (len(P), 1))
    q = P - NECK
    devant = q[:, 2] > 0.21
    trait = np.zeros(len(P), bool)
    for s in (1, -1):                                        # le sourire : deux petits arcs sous la truffe
        dx, dy = q[:, 0] - s * 0.024, (q[:, 1] - 0.094) / 1.08
        trait |= (dy < 0.003) & (np.abs(np.hypot(dx, dy) - 0.024) < 0.0036)
    trait |= (np.abs(q[:, 0]) < 0.0034) & (q[:, 1] > 0.092) & (q[:, 1] < 0.118)
    col[devant & trait] = K['ink']
    return col


tete.append(E('tete', 'head', HEADC, HEADR, paint=paint_head, proxy='corps'))
tete.append(E('museau', 'head', NECK + V(0, 0.105, 0.165), V(0.105, 0.082, 0.13), paint=paint_muzzle, proxy='corps'))
tete.append(E('machoire', 'head', NECK + V(0, 0.04, 0.175), V(0.074, 0.03, 0.09), paint=paint_muzzle))
tete.append(E('truffe', 'head', NECK + V(0, 0.135, 0.286), V(0.042, 0.032, 0.03), couleur=COL['nose']))
for nom, s in SIDES:
    for i, (y, z, r, l, a) in enumerate([(0.158, 0.02, 0.046, 0.066, 1.3), (0.106, 0.035, 0.052, 0.078, 1.62), (0.05, 0.045, 0.048, 0.07, 1.98)]):
        ax = Rz(-s * a) @ Yu                                 # les mèches des joues, pointues
        c = NECK + V(s * 0.172, y, z)
        tete.append(C(f'meche{i}{nom}', 'head', c - ax * l * 0.5, c + ax * l * 0.62, r * 0.8, 0.005, couleur=COL['white']))
    # Les sourcils blancs et broussailleux : leur os les lève et les penche.
    bc = NECK + V(s * 0.094, 0.272, 0.142)
    BR = Ry(s * 0.34)
    bone('brow' + nom, bc - BR @ V(0, 0, 0.03), bc + BR @ V(0, 0, 0.02), 'head')
    for j, (rx, ry, rz, x, y, z) in enumerate([(0.034, 0.022, 0.02, -s * 0.03, -0.004, 0.004), (0.036, 0.025, 0.022, 0, 0.004, 0.002), (0.03, 0.02, 0.018, s * 0.032, 0.002, -0.006), (0.02, 0.014, 0.014, s * 0.056, -0.004, -0.014)]):
        tete.append(E(f'sourcil{j}{nom}', 'brow' + nom, bc + BR @ V(x, y, z), V(rx, ry, rz), R=BR, couleur=COL['white'], sig=0.004))
    # Les oreilles.
    ec = NECK + V(s * 0.2, 0.262, -0.01)
    ER = euler(0, s * 0.3, -s * 0.85)
    bone('ear' + nom, ec - ER @ V(0, 0.05, 0), ec + ER @ V(0, 0.06, 0), 'head')
    tete.append(E('oreille' + nom, 'ear' + nom, ec, V(0.062, 0.062, 0.032), R=ER, couleur=COL['dark'], proxy='corps', partie='head'))
    tete.append(E('oreilleRose' + nom, 'ear' + nom, ec + ER @ V(0, 0.002, 0.02), V(0.036, 0.036, 0.02), R=ER, couleur=COL['pink']))
# Le bonnet de nuit : un bord, une calotte, une pointe qui retombe et son pompon.
CAPC = NECK + V(0, 0.318, -0.02)
CR = Rx(-0.2)
tete.append(T('bonnetBord', 'head', CAPC, 0.122, 0.034, R=CR, couleur=COL['white']))
tete.append(E('bonnet', 'head', CAPC + CR @ V(0, 0.028, 0), V(0.128, 0.1, 0.126), R=CR, couleur=COL['cap'], proxy='corps'))
p = NECK + V(0.015, 0.41, -0.05)
d0 = unit(V(0.55, 0.55, -0.45))
rayons = [0.08, 0.06, 0.042, 0.028]
parent = 'head'
for i, chute in enumerate([0.0, 0.9, 2.2]):
    dd = unit(d0 + V(0, -chute, 0))
    q = p + 0.085 * dd
    bone(f'cap{i + 1}', p, q, parent)
    tete.append(C(f'pointe{i + 1}', f'cap{i + 1}', p, q, rayons[i], rayons[i + 1], couleur=COL['cap'], proxy='souple' if i else None, partie='souple'))
    parent, p = f'cap{i + 1}', q
info['bonnet'] = dict(dir=d0, chutes=[0.0, 0.9, 2.2], os=['cap1', 'cap2', 'cap3'], rayons=[0.06, 0.042, 0.05])
tete.append(E('pompon', 'cap3', p + dd * 0.03, V(0.05, 0.05, 0.05), couleur=COL['white'], proxy='souple', partie='souple'))

# Les yeux et les paupières : des coques à part, pour rester nettes --------------------
EYE_R = 0.066
EYE_VU = 0.055                                                # rayon du rond d'œil qu'on voit sortir de la tête


def patch_mesh(n_i, n_j, alpha0, alpha1, beta0, beta1):
    """Un quartier de boule : alpha autour de l'axe x (la charnière), beta en hauteur."""
    verts, faces = [], []
    for i in range(n_i + 1):
        al = alpha0 + (alpha1 - alpha0) * i / n_i
        for j in range(n_j + 1):
            be = beta0 + (beta1 - beta0) * j / n_j
            verts.append((math.cos(al), math.sin(al) * math.sin(be), math.sin(al) * math.cos(be)))
    for i in range(n_i):
        for j in range(n_j):
            a_, b_, c_, d_ = i * (n_j + 1) + j, (i + 1) * (n_j + 1) + j, (i + 1) * (n_j + 1) + j + 1, i * (n_j + 1) + j + 1
            faces.append((a_, c_, b_))
            faces.append((a_, d_, c_))
    return np.array(verts), np.array(faces)


for nom, s in SIDES:
    Ec = NECK + V(s * 0.094, 0.192, 0.152)
    EF = euler(-0.12, s * 0.34, 0)                             # colonnes : travers, haut, regard
    ex, ey, ez = EF[:, 0], EF[:, 1], EF[:, 2]
    # L'œil du dessin est une boule aplatie qui dépasse de la tête. Ici c'est la calotte d'une
    # vraie boule, de même bombé et de même largeur visible : une paupière peut tourner dessus.
    o, dd_ = (Ec - HEADC) / HEADR, ez / HEADR
    A_, B_, C_ = dd_ @ dd_, 2 * (o @ dd_), o @ o - 1
    sortie = (-B_ + math.sqrt(B_ * B_ - 4 * A_ * C_)) / (2 * A_)   # où l'axe de l'œil sort de la tête
    bombe = 0.58 * EYE_R - sortie
    RHO = (EYE_VU ** 2 + bombe ** 2) / (2 * bombe)
    Cc = Ec + (0.58 * EYE_R - RHO) * ez
    iris = V(-s * 0.016, -0.004)                               # il regarde droit devant, un peu vers le bas

    def paint_eye(P, Ec=Ec, ex=ex, ey=ey, iris=iris):
        u, v = (P - Ec) @ ex - iris[0], (P - Ec) @ ey - iris[1]
        r = np.hypot(u, v)
        col = np.tile(K['eye'], (len(P), 1))
        col[r < 0.0473] = K['iris']
        col[(r < 0.0435) & (r > 0.027) & (v < -0.006)] = K['irisLight']
        col[r < 0.029] = K['pupil']
        col[np.hypot(u + 0.27 * EYE_R, v - 0.33 * EYE_R) < 0.2 * EYE_R] = 1.0
        col[np.hypot(u - 0.3 * EYE_R, v + 0.28 * EYE_R) < 0.09 * EYE_R] = 1.0
        return col
    v, f = sphere_mesh(24, 8, upto=math.asin(min(0.085 / RHO, 1)))
    coques.append(dict(nom='oeil' + nom, os='head', verts=Cc + (v * RHO) @ np.stack([ex, ez, -ey], axis=1).T, faces=f, paint=paint_eye))
    # La paupière : un quartier de boule qui tourne autour de l'œil. Au repos elle couvre déjà le
    # haut de l'œil (les paupières lourdes du blaireau).
    bord = math.asin(0.024 / RHO)                              # hauteur du bord de la paupière au repos
    ferme = bord + math.asin(0.064 / RHO)                      # de combien elle tourne pour fermer l'œil
    v, f = patch_mesh(14, 7, math.radians(14), math.radians(166), bord, bord + ferme + math.radians(22))
    coques.append(dict(nom='paupiere' + nom, os='lid' + nom, verts=Cc + (v * RHO * 1.03) @ EF.T, faces=f, paint=lambda P: np.tile(K['dark'], (len(P), 1))))
    bone('lid' + nom, Cc, Cc + ez * 0.05, 'head')
    hinges['lid' + nom] = dict(axe=ex, de=0.0, a=ferme)
    info['yeux'][nom] = dict(centre=Ec, regard=ez)

log(f'{len(corps)} formes pour le corps, {len(tete)} pour la tête, {len(coques)} coques, {len(bones)} os')


# ─── Blender : fondre les formes en une peau ───────────────────────────────────
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30


def new_object(nom, verts, faces):
    me = bpy.data.meshes.new(nom)
    me.from_pydata([tuple(p) for p in B3(verts)], [], [tuple(int(i) for i in f) for f in faces])
    me.update()
    ob = bpy.data.objects.new(nom, me)
    scene.collection.objects.link(ob)
    return ob


def activate(ob):
    for o in scene.objects:
        o.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob


def largest_component(verts, faces):
    lab = np.arange(len(verts))
    e = np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]])
    while True:
        m = np.minimum(lab[e[:, 0]], lab[e[:, 1]])
        new = lab.copy()
        np.minimum.at(new, e[:, 0], m)
        np.minimum.at(new, e[:, 1], m)
        new = new[new]
        if np.array_equal(new, lab):
            break
        lab = new
    ids, counts = np.unique(lab, return_counts=True)
    keep = lab == ids[np.argmax(counts)]
    remap = -np.ones(len(verts), int)
    remap[keep] = np.arange(keep.sum())
    fk = keep[faces].all(axis=1)
    return verts[keep], remap[faces[fk]], len(ids)


def fuse(parts, nom, tris):
    vs, fs, n = [], [], 0
    for p in parts:
        v, f = p.mesh()
        vs.append(v)
        fs.append(f + n)
        n += len(v)
    ob = new_object(nom, np.concatenate(vs), np.concatenate(fs))
    activate(ob)
    ob.data.remesh_voxel_size = VOXEL
    ob.data.remesh_voxel_adaptivity = 0
    bpy.ops.object.voxel_remesh()
    n0 = len(ob.data.polygons)
    m = ob.modifiers.new('lisse', 'SMOOTH')
    m.factor, m.iterations = 0.5, 4
    bpy.ops.object.modifier_apply(modifier='lisse')
    m = ob.modifiers.new('leger', 'DECIMATE')
    m.ratio = tris / (2 * n0)
    bpy.ops.object.modifier_apply(modifier='leger')
    m = ob.modifiers.new('tri', 'TRIANGULATE')
    bpy.ops.object.modifier_apply(modifier='tri')
    me = ob.data
    v = np.zeros(len(me.vertices) * 3)
    me.vertices.foreach_get('co', v)
    f = np.zeros(len(me.polygons) * 3, dtype=np.int64)
    me.polygons.foreach_get('vertices', f)
    bpy.data.objects.remove(ob)
    v, f, nc = largest_component(G3(v.reshape(-1, 3)), f.reshape(-1, 3))
    log(f'{nom} : {n0} carrés après fusion, {len(f)} triangles gardés ({nc} morceau(x) trouvé(s), le plus grand gardé)')
    return v, f


vc, fc = fuse(corps, 'corps', TRIS_CORPS)
vt, ft = fuse(tete, 'tete', TRIS_TETE)

pieces = [dict(nom='corps', verts=vc, faces=fc, parts=corps), dict(nom='tete', verts=vt, faces=ft, parts=tete)]
for c in coques:
    pieces.append(c)
n = 0
nf = 0
for pc in pieces:
    pc['v0'], pc['f0'] = n, nf
    n += len(pc['verts'])
    nf += len(pc['faces'])
    pc['v1'], pc['f1'] = n, nf
VERTS = np.concatenate([pc['verts'] for pc in pieces])
FACES = np.concatenate([pc['faces'] + pc['v0'] for pc in pieces])
ob = new_object('Barnabe', VERTS, FACES)
me = ob.data
me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
log(f'peau : {len(VERTS)} points, {len(FACES)} triangles')

# ─── Déplier (UV) : le corps à gauche de l'image, la tête et les yeux à droite ────────
def deplier(nom, verts, faces):
    """Déplie un morceau à part et range ses îles dans un carré : rend les coordonnées de chaque coin de triangle."""
    tmp = new_object('deplie-' + nom, verts, faces)
    activate(tmp)
    tmp.data.uv_layers.new(name='UVMap')
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(float(os.environ.get('ANGLE', 78))), island_margin=0.004, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(udim_source='CLOSEST_UDIM', rotate=True, scale=True, margin_method='FRACTION', margin=0.004, shape_method='CONCAVE')
    bpy.ops.object.mode_set(mode='OBJECT')
    uv = np.zeros(len(tmp.data.loops) * 2)
    tmp.data.uv_layers[0].data.foreach_get('uv', uv)
    lv = np.zeros(len(tmp.data.loops), dtype=np.int64)
    tmp.data.loops.foreach_get('vertex_index', lv)
    assert np.array_equal(lv.reshape(-1, 3), faces), 'l\'ordre des triangles a changé au dépliage'
    bpy.data.objects.remove(tmp)
    return uv.reshape(-1, 2)


me.uv_layers.new(name='UVMap')
UV = np.zeros((len(me.loops), 2))
for moitie, lot in ((0, pieces[:1]), (1, pieces[1:])):
    n0 = 0
    vs, fs = [], []
    for pc in lot:
        vs.append(pc['verts'])
        fs.append(pc['faces'] + n0)
        n0 += len(pc['verts'])
    uv = deplier(lot[0]['nom'], np.concatenate(vs), np.concatenate(fs))
    l0, l1 = lot[0]['f0'] * 3, lot[-1]['f1'] * 3
    UV[l0:l1, 0] = (uv[:, 0] * 0.98 + 0.01) * 0.5 + 0.5 * moitie
    UV[l0:l1, 1] = uv[:, 1] * 0.98 + 0.01
me.uv_layers[0].data.foreach_set('uv', UV.reshape(-1))
log('peau dépliée')

# ─── Peindre l'image de couleurs ───────────────────────────────────────────────────
W, H = TEX * 2, TEX
loops = np.zeros(len(me.loops), dtype=np.int64)
me.loops.foreach_get('vertex_index', loops)
assert np.array_equal(loops.reshape(-1, 3), FACES), 'l\'ordre des triangles a changé'
px = UV.reshape(-1, 3, 2) * [W, H]
face_at = -np.ones((H, W), dtype=np.int64)
bary_at = np.zeros((H, W, 3), dtype=np.float32)
prof_at = np.full((H, W), -9.0)
for t in range(len(FACES)):
    (x0, y0), (x1, y1), (x2, y2) = px[t]
    den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
    if abs(den) < 1e-12:
        continue
    ax, bx = max(int(math.floor(min(x0, x1, x2) - 1)), 0), min(int(math.ceil(max(x0, x1, x2) + 1)), W - 1)
    ay, by = max(int(math.floor(min(y0, y1, y2) - 1)), 0), min(int(math.ceil(max(y0, y1, y2) + 1)), H - 1)
    xs, ys = np.meshgrid(np.arange(ax, bx + 1) + 0.5, np.arange(ay, by + 1) + 0.5)
    w0 = ((y1 - y2) * (xs - x2) + (x2 - x1) * (ys - y2)) / den
    w1 = ((y2 - y0) * (xs - x2) + (x0 - x2) * (ys - y2)) / den
    w2 = 1 - w0 - w1
    # distance au bord le plus proche, en points de l'image (négative dehors)
    h = abs(den)
    dedans = np.minimum(np.minimum(w0 * h / math.hypot(x2 - x1, y2 - y1), w1 * h / math.hypot(x0 - x2, y0 - y2)), w2 * h / math.hypot(x1 - x0, y1 - y0))
    # un point juste dehors est pris tant qu'aucun triangle ne le contient mieux : les bords des îles sont couverts
    cur = prof_at[ay:by + 1, ax:bx + 1]
    m = (dedans > -1.2) & (dedans > cur)
    if m.any():
        sub = face_at[ay:by + 1, ax:bx + 1]
        sub[m] = t
        cur[m] = dedans[m]
        sb = bary_at[ay:by + 1, ax:bx + 1]
        sb[m] = np.stack([w0[m], w1[m], w2[m]], axis=1)
log('image : triangles reportés')
ok = face_at >= 0
tf = face_at[ok]
bw = bary_at[ok].astype(float)
bw = np.clip(bw, 0, None)
bw /= bw.sum(axis=1)[:, None]
P = (VERTS[FACES[tf]] * bw[:, :, None]).sum(axis=1)
colors = np.zeros((len(P), 3))
for pc in pieces:
    m = (tf >= pc['f0']) & (tf < pc['f1'])
    if not m.any():
        continue
    Pm = P[m]
    if 'paint' in pc:
        colors[m] = pc['paint'](Pm)
        continue
    D = np.stack([p.sdf(Pm) for p in pc['parts']], axis=1)
    qui = np.argmin(D, axis=1)
    cm = np.zeros((len(Pm), 3))
    for i, p in enumerate(pc['parts']):
        k = qui == i
        if k.any():
            cm[k] = p.color(Pm[k])
    colors[m] = cm
img = np.zeros((H, W, 3))
img[ok] = colors
plein = ok.copy()
for _ in range(10):                                      # la couleur déborde un peu autour de chaque île
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        src = np.roll(plein, (dy, dx), axis=(0, 1))
        m = src & ~plein
        if m.any():
            img[m] = np.roll(img, (dy, dx), axis=(0, 1))[m]
            plein = plein | m
img[~plein] = K['pyj']
Image.fromarray((np.clip(img[::-1], 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, 'barnabe.png'), optimize=True)
log(f'image peinte : {W} × {H}, {(prof_at >= 0).mean() * 100:.0f} % de la surface utilisée')

# ─── Le squelette ────────────────────────────────────────────────────────────────
arm = bpy.data.armatures.new('Squelette')
ao = bpy.data.objects.new('BarnabeSquelette', arm)
scene.collection.objects.link(ao)
activate(ao)
bpy.ops.object.mode_set(mode='EDIT')
for nom, b in bones.items():
    eb = arm.edit_bones.new(nom)
    eb.head, eb.tail = Vector(B3(b['tete'])), Vector(B3(b['bout']))
    eb.roll = 0
    eb.use_deform = b['deform']
for nom, b in bones.items():
    if b['parent']:
        arm.edit_bones[nom].parent = arm.edit_bones[b['parent']]
bpy.ops.object.mode_set(mode='OBJECT')

# De quel os dépend chaque point de la peau : la forme la plus proche compte le plus, et le
# passage d'un os à l'autre se fait sur une largeur proportionnelle à l'épaisseur du membre.
WEIGHTS = {}
for pc in pieces:
    idx = np.arange(pc['v0'], pc['v1'])
    if 'paint' in pc:
        WEIGHTS[pc['os']] = WEIGHTS.get(pc['os'], [])
        WEIGHTS[pc['os']].append((idx, np.ones(len(idx))))
        continue
    Pv = pc['verts']
    noms = sorted({p.os for p in pc['parts']})
    G = np.zeros((len(Pv), len(noms)))
    for p in pc['parts']:
        g = np.exp(-(np.maximum(p.sdf(Pv), 0) / p.sig) ** 2)
        j = noms.index(p.os)
        G[:, j] = np.maximum(G[:, j], g)
    G /= np.maximum(G.sum(axis=1), 1e-9)[:, None]
    # deux passes de lissage le long de la peau
    f = pc['faces']
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    e = np.concatenate([e, e[:, ::-1]])
    for _ in range(2):
        S = np.zeros_like(G)
        cnt = np.zeros(len(Pv))
        np.add.at(S, e[:, 0], G[e[:, 1]])
        np.add.at(cnt, e[:, 0], 1)
        G = 0.5 * G + 0.5 * S / np.maximum(cnt, 1)[:, None]
    # quatre os au plus par point
    ordre = np.argsort(-G, axis=1)
    garde = np.zeros_like(G, bool)
    np.put_along_axis(garde, ordre[:, :4], True, axis=1)
    G = np.where(garde & (G > 0.01), G, 0)
    G /= G.sum(axis=1)[:, None]
    for j, nom in enumerate(noms):
        m = G[:, j] > 0
        WEIGHTS.setdefault(nom, []).append((idx[m], G[m, j]))
for nom, lots in WEIGHTS.items():
    vg = ob.vertex_groups.new(name=nom)
    for idx, w in lots:
        for i, x in zip(idx.tolist(), w.tolist()):
            vg.add([i], x, 'REPLACE')
ob.parent = ao
md = ob.modifiers.new('Squelette', 'ARMATURE')
md.object = ao
log(f'squelette posé : {sum(1 for b in bones.values() if b["deform"])} os qui déforment la peau')

# La matière : une seule, avec l'image.
mat = bpy.data.materials.new('Barnabe')
mat.use_nodes = True
nt = mat.node_tree
bsdf = next(nd for nd in nt.nodes if nd.type == 'BSDF_PRINCIPLED')
bsdf.inputs['Roughness'].default_value = 0.82
bsdf.inputs['Metallic'].default_value = 0.0
tex = nt.nodes.new('ShaderNodeTexImage')
tex.image = bpy.data.images.load(os.path.join(OUT, 'barnabe.png'))
nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
me.materials.append(mat)

# ─── Les mouvements du corps ─────────────────────────────────────────────────────
activate(ao)
bpy.ops.object.mode_set(mode='POSE')
for pb in ao.pose.bones:
    pb.rotation_mode = 'QUATERNION'
REST = {b.name: b.matrix_local.to_quaternion() for b in arm.bones}
for nom, _ in SIDES:
    c = ao.pose.bones['shin' + nom].constraints.new('IK')     # les pieds restent posés : la jambe suit
    c.target, c.subtarget, c.chain_count = ao, 'ikFoot' + nom, 2
    c = ao.pose.bones['foot' + nom].constraints.new('COPY_ROTATION')
    c.target, c.subtarget = ao, 'ikFoot' + nom


def q_of(rots):
    q = Quaternion()
    for axis, angle in rots:
        q = Quaternion(Vector(B3(unit(axis))), angle) @ q
    return q


def key(frame, pose):
    """Une pose : pour chaque os, des rotations (axe du jeu, angle) et un déplacement, par rapport au repos."""
    for pb in ao.pose.bones:
        if not arm.bones[pb.name].use_deform:
            continue
        sp = pose.get(pb.name, {})
        r = REST[pb.name]
        pb.rotation_quaternion = r.inverted() @ q_of(sp.get('rot', [])) @ r
        pb.location = r.inverted() @ Vector(B3(sp.get('loc', (0, 0, 0))))
        pb.keyframe_insert('rotation_quaternion', frame=frame)
        if pb.name == 'hips':
            pb.keyframe_insert('location', frame=frame)


def debout(bras_bas):
    """Barnabé debout, les bras le long du corps : `bras_bas` est l'angle dont ils descendent."""
    pose = {}
    for nom, s in SIDES:
        b = info['bras'][nom]
        d = unit(b['coude'] - b['epaule'])
        pose['upperArm' + nom] = dict(rot=[(d, s * VRILLE), (Zf, -s * bras_bas), (V(1, 0, 0), -0.1)])
        pose['foreArm' + nom] = dict(rot=[(b['charniere'], PLI)])
        pose['hand' + nom] = dict(rot=[(b['charniere'], 0.1)])
        for i in (1, 2, 3):
            for ph in 'ab':
                h = hinges[f'finger{i}{ph}{nom}']
                pose[f'finger{i}{ph}{nom}'] = dict(rot=[(h['axe'], 0.22)])
    return pose


def bras_propre(angle):
    """Les bras, descendus de cet angle, restent-ils hors du ventre et du buste ?"""
    b, m = info['bras']['L'], info['mains']['L']
    R1 = Rx(-0.1) @ axis_angle(Zf, -angle) @ axis_angle(unit(b['coude'] - b['epaule']), VRILLE)
    R2 = R1 @ axis_angle(b['charniere'], PLI)
    el = b['epaule'] + R1 @ (b['coude'] - b['epaule'])
    wr = el + R2 @ (b['poignet'] - b['coude'])
    pts, rs = [], []
    for a, c, ra, rb in ((b['epaule'] + (el - b['epaule']) * 0.7, el, 0.068, 0.066), (el, wr, 0.066, 0.058), (wr, wr + R2 @ (m['centre'] - m['poignet']) * 2.4, 0.054, 0.03)):
        for t in np.linspace(0, 1, 7):
            pts.append(a + (c - a) * t)
            rs.append(ra + (rb - ra) * t)
    pts, rs = np.array(pts), np.array(rs)
    return min(float((p.sdf(pts) - rs).min()) for p in corps if p.nom in ('ventre', 'buste', 'cuisseL', 'jambeL'))


VRILLE, PLI = 0.75, 0.5     # le coude regarde un peu vers l'avant : plié, l'avant-bras pend le long du ventre


BAS = 0.0
for deg in range(0, 45):
    if bras_propre(math.radians(deg)) < 0.004:
        break
    BAS = math.radians(deg)
log(f'bras au repos : descendus de {math.degrees(BAS):.0f}° (le plus bas qui ne touche pas le ventre)')

ao.animation_data_create()
ad = ao.animation_data
# « repos » : debout, il respire (3 s, en boucle).
act = bpy.data.actions.new('repos')
ad.action = act
neutre = debout(BAS)
souffle = debout(BAS)
souffle['chest'] = dict(rot=[(V(1, 0, 0), -0.025)])
souffle['hips'] = dict(loc=(0, 0.0, 0))
souffle['head'] = dict(rot=[(V(1, 0, 0), 0.02)])
souffle['tail'] = dict(rot=[(Yu, 0.18)])
for nom, s in SIDES:
    souffle['upperArm' + nom]['rot'].append((Zf, s * 0.03))
    souffle['ear' + nom] = dict(rot=[(Zf, -s * 0.06)])
for f, p in ((0, neutre), (45, souffle), (90, neutre)):
    key(f, p)
# « pencher » : il se penche en avant, le bassin recule pour garder l'équilibre (1 s).
act2 = bpy.data.actions.new('pencher')
ad.action = act2
penche = debout(BAS)
penche['hips'] = dict(rot=[(V(1, 0, 0), 0.26)], loc=(0, -0.014, -0.055))
penche['chest'] = dict(rot=[(V(1, 0, 0), 0.24)])
penche['head'] = dict(rot=[(V(1, 0, 0), -0.12)])
penche['tail'] = dict(rot=[(V(1, 0, 0), 0.4)])
penche['upperArmL']['rot'].append((V(1, 0, 0), 0.3))
penche['foreArmL']['rot'].append((info['bras']['L']['charniere'], 0.25))
for nom, s in SIDES:
    penche['ear' + nom] = dict(rot=[(Zf, s * 0.1)])
mi = debout(BAS)
mi['hips'] = dict(rot=[(V(1, 0, 0), 0.15)], loc=(0, -0.006, -0.036))       # le bassin part le premier
mi['chest'] = dict(rot=[(V(1, 0, 0), 0.09)])
mi['head'] = dict(rot=[(V(1, 0, 0), -0.02)])
mi['tail'] = dict(rot=[(V(1, 0, 0), 0.3)])
mi['upperArmL']['rot'].append((V(1, 0, 0), 0.12))
for f, p in ((0, neutre), (13, mi), (30, penche)):
    key(f, p)
bpy.ops.object.mode_set(mode='OBJECT')
ad.action = None
for a, fin in ((act, 90), (act2, 30)):
    tr = ad.nla_tracks.new()
    tr.name = a.name
    st = tr.strips.new(a.name, 0, a)
    st.action_frame_start, st.action_frame_end = 0, fin
    tr.mute = True
scene.frame_start, scene.frame_end = 0, 90

# ─── Écrire ──────────────────────────────────────────────────────────────────────
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'barnabe.blend'))
activate(ao)
ob.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, 'barnabe.glb'), export_format='GLB', use_selection=True, export_yup=True,
    export_image_format='NONE', export_materials='EXPORT', export_texcoords=True, export_normals=True, export_tangents=False,
    export_skins=True, export_def_bones=True, export_all_influences=False, export_morph=False,
    export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_frame_range=False,
    export_optimize_animation_size=True, export_anim_single_armature=True,
)


def L(v):
    return [round(float(x), 5) for x in np.asarray(v).reshape(-1)]


volumes = []
for p in corps + tete:
    if not p.proxy:
        continue
    d = dict(id=p.nom, os=p.os, partie=p.partie, genre=p.proxy, k=p.k, couleur=int(round(p.couleur[0] * 255)) << 16 | int(round(p.couleur[1] * 255)) << 8 | int(round(p.couleur[2] * 255)))
    if p.k == 'e':
        d.update(c=L(p.c), r=L(p.r), R=L(p.R))
    else:
        d.update(a=L(p.a), b=L(p.b), r=round((p.ra + p.rb) / 2, 5))
    volumes.append(d)
side = {}
side['os'] = {nom: dict(tete=L(b['tete']), bout=L(b['bout']), parent=b['parent']) for nom, b in bones.items() if b['deform']}
side['charnieres'] = {nom: dict(axe=L(h['axe']), de=round(h['de'], 4), a=round(h['a'], 4)) for nom, h in hinges.items()}
side['mains'] = {nom: dict(os=m['os'], poignet=L(m['poignet']), doigts=L(m['doigts']), paume=L(m['paume']), travers=L(m['travers']), centre=L(m['centre']), demiEpaisseur=m['demiEpaisseur'],
                           chaine=[dict(base=L(c['base']), dir=L(c['dir']), axe=L(c['axe']), len=c['len'], r=c['r'], os=c['os']) for c in m['chaine']],
                           pouce=dict(base=L(m['pouce']['base']), dir=L(m['pouce']['dir']), len=m['pouce']['len'], r=m['pouce']['r'], os=m['pouce']['os'])) for nom, m in info['mains'].items()}
side['bras'] = {nom: dict(epaule=L(b['epaule']), coude=L(b['coude']), poignet=L(b['poignet']), charniere=L(b['charniere']), os=b['os']) for nom, b in info['bras'].items()}
side['pieds'] = {nom: dict(cheville=L(b['cheville']), hanche=L(b['hanche']), genou=L(b['genou']), os=b['os']) for nom, b in info['pieds'].items()}
side['yeux'] = {nom: dict(centre=L(b['centre']), regard=L(b['regard'])) for nom, b in info['yeux'].items()}
side['bonnet'] = dict(dir=L(info['bonnet']['dir']), chutes=info['bonnet']['chutes'], os=info['bonnet']['os'], rayons=info['bonnet']['rayons'])
side['volumes'] = volumes
side['brasAuRepos'] = round(BAS, 4)
side['mesures'] = dict(points=int(len(VERTS)), triangles=int(len(FACES)), os=sum(1 for b in bones.values() if b['deform']), image=[W, H], formes=len(corps) + len(tete) + len(coques),
                       blender=bpy.app.version_string, secondes=round(time.time() - T0, 1))
with open(os.path.join(OUT, 'barnabe.json'), 'w') as fjson:
    json.dump(side, fjson, ensure_ascii=False, separators=(',', ':'))
for nomf in ('barnabe.glb', 'barnabe.png', 'barnabe.json', 'barnabe.blend'):
    log(f'{nomf} : {os.path.getsize(os.path.join(OUT, nomf)) / 1000:.0f} ko')

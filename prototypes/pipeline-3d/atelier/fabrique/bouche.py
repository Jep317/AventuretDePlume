# Une vraie bouche (essai du 22/12) : des lèvres qui s'ouvrent, un intérieur, des dents, une langue.
#
# Avant, la bouche était un trait peint sur le museau et la mâchoire un morceau à part qui tournait
# dessous : rien à étirer, donc ni vrai sourire ni grimace. Ici :
#   - les formes du bas du visage (tête, museau, mâchoire…) sont fondues ensemble BOUCHE OUVERTE : un
#     coin de vide tourne autour de la charnière de la mâchoire, plein à l'avant, nul aux commissures
#     et au fond. Le dessous du coin est le dessus tourné : en refermant, les lèvres se rejoignent
#     exactement ;
#   - chaque point sait de combien il suit la mâchoire (0 en haut, 1 en bas, entre les deux autour) :
#     c'est son poids sur l'os `jaw`. Le modèle est écrit bouche FERMÉE ; le jeu l'ouvre par l'os,
#     comme avant (parole, surprise) ;
#   - fermée, la lèvre du haut et celle du bas sont au même endroit : une retouche de forme qui
#     déplace une zone (coins relevés, coins tombants) garde donc la bouche jointe. Une retouche peut
#     aussi ne prendre qu'une lèvre (`cote` 'haut' ou 'bas') : c'est ce qui montre les dents.
#
# Repère : autour de l'axe x passant par `pivot`. Pour un point, rho est sa distance à l'axe, ang son
# angle (0 vers l'avant, positif vers le haut) ; u = toit - ang compte l'angle SOUS la ligne des lèvres.
import numpy as np


def _lisse(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3 - 2 * t)


class Bouche:
    nom, os, k, proxy, epouse, paint = 'bouche', 'head', 'x', None, False, None

    def __init__(self, formes, pivot, levre, largeur, ouverture=0.45, courbe=0.0, profondeur=0.07, pointu=0.6, arrondi=0.004, retrait=0.0,
                 dents=None, langue=None, couleurs=None, pas=0.0025, delta=0.35, portee=1.0, echelle=1.0, net=False):
        """formes : les formes fondues ensemble (décrites bouche fermée). pivot : la charnière.
        levre : un point de la ligne des lèvres, au milieu, sur la peau. largeur : demi-largeur de la bouche.
        ouverture : l'angle auquel elle est fabriquée ouverte. courbe : de combien la ligne monte aux coins
        (en angle : un reste de sourire au repos). profondeur : jusqu'où le vide entre, au milieu.
        echelle : la taille de la tête par rapport à celle de Barnabé (1) : les épaisseurs écrites ici en mètres la suivent.
        net : l'intérieur se déplie à part de la peau (sinon ils peuvent se partager un bout d'image : une tache sombre à la
        commissure), et la langue est peinte d'après sa place au sol (bord lisse)."""
        self.e, self.net = echelle, net
        self.formes = list(formes)
        self.pivot, self.levre = np.asarray(pivot, float), np.asarray(levre, float)
        self.w, self.theta, self.courbe, self.prof, self.q, self.k_arr = largeur, ouverture, courbe, profondeur, pointu, arrondi
        self.dents, self.langue, self.retrait = dents, langue, retrait
        self.K = couleurs or {}
        self.pas, self.delta, self.portee = pas, delta, portee     # portee : l'angle sous la ligne des lèvres au-delà duquel plus rien ne suit la mâchoire
        d = self.levre - self.pivot
        self.beta0 = float(np.arctan2(d[1], d[2]))
        self.sig = 0.01
        self.taille = 0.02
        self.couleur = np.ones(3)
        # où la ligne des lèvres sort de la peau, pour chaque x : le fond du vide en dépend
        xs = np.linspace(-largeur, largeur, 41)
        rs = np.linspace(0.02, float(np.hypot(d[1], d[2])) * 1.6, 400)
        surf = []
        for x in xs:
            b = self.toit(np.array([x]))[0]
            P = np.stack([np.full_like(rs, x), self.pivot[1] + rs * np.sin(b), self.pivot[2] + rs * np.cos(b)], axis=1)
            dedans = self.ferme(P) < 0
            surf.append(rs[np.where(dedans)[0].max()] if dedans.any() else 0.0)
        self._xs, self._surf = xs, np.array(surf)

    # ── la géométrie ────────────────────────────────────────────────────────────
    def ferme(self, P):
        """La peau bouche fermée : la plus proche des formes."""
        return np.min(np.stack([p.sdf(P) for p in self.formes], axis=1), axis=1)

    def toit(self, x):
        return self.beta0 + self.courbe * np.clip(np.abs(x) / self.w, 0, 1) ** 2

    def large(self, x):
        """1 au milieu de la bouche, 0 aux commissures et au-delà."""
        return np.clip(1 - (np.abs(x) / self.w) ** 2, 0, None) ** self.q

    def coin(self, s, k=1.0):
        """Un point de la ligne des lèvres, sur la peau : la commissure du côté s (k = 1), le milieu (k = 0)."""
        x = s * k * self.w
        b, r = float(self.toit(np.array([x]))[0]), float(np.interp(x, self._xs, self._surf))
        return np.array([x, self.pivot[1] + r * np.sin(b), self.pivot[2] + r * np.cos(b)])

    def polaires(self, P):
        dy, dz = P[:, 1] - self.pivot[1], P[:, 2] - self.pivot[2]
        return np.hypot(dy, dz), np.arctan2(dy, dz)

    def vide(self, x, rho):
        """L'angle du vide, bouche ouverte, à cet endroit."""
        t = self.large(x)
        surf = np.interp(x, self._xs, self._surf)
        fond = surf - self.prof * (0.4 + 0.6 * t)
        return self.theta * t * _lisse((rho - fond) / (0.02 * self.e))

    def tourne(self, u, A, t):
        """De combien un point fermé, à l'angle u sous la ligne, descend quand la bouche s'ouvre en grand."""
        loin = 1 - _lisse((u - self.portee) / 0.6)                        # sous la tête et derrière : rien ne bouge
        return (A + (self.theta * t - A) * _lisse(u / self.delta)) * loin

    def refermer(self, P):
        """Pour des points bouche ouverte : (leur place bouche fermée, leur poids sur la mâchoire, leur côté)."""
        x = P[:, 0]
        rho, ang = self.polaires(P)
        t = self.large(x)
        A = self.vide(x, rho)
        u = self.toit(x) - ang
        bas = (u > A / 2) & (t > 0)
        uc = u.copy()
        i = np.where(bas & (u >= A))[0]                           # sous le vide : chercher l'angle fermé qui donne celui-ci
        lo, hi = np.zeros(len(i)), u[i].copy()
        for _ in range(26):
            mid = (lo + hi) / 2
            trop = mid + self.tourne(mid, A[i], t[i]) > u[i]
            hi = np.where(trop, mid, hi)
            lo = np.where(trop, lo, mid)
        uc[i] = (lo + hi) / 2
        j = bas & (u < A)                                         # dans le vide, côté bas (la langue) : remonte avec le plancher
        uc[j] = u[j] - A[j]
        r = u - uc
        a2 = ang + r
        C = np.stack([x, self.pivot[1] + rho * np.sin(a2), self.pivot[2] + rho * np.cos(a2)], axis=1)
        return C, r / self.theta, bas

    def _dedans(self, P):
        """Tout ce qu'il faut savoir d'un point bouche ouverte."""
        x = P[:, 0]
        rho, ang = self.polaires(P)
        A = self.vide(x, rho)
        u = self.toit(x) - ang
        C, w, bas = self.refermer(P)
        peau = self.ferme(C)
        if self.retrait:                                          # la lèvre du bas un peu en retrait de celle du haut
            uc = self.toit(x) - np.arctan2(C[:, 1] - self.pivot[1], C[:, 2] - self.pivot[2])
            peau = peau + self.retrait * _lisse(uc / 0.12) * (1 - _lisse((uc - 0.25) / 0.3)) * self.large(x) ** 1.5
        b = self.toit(x)                                          # la profondeur derrière la lèvre, mesurée sur la ligne des lèvres
        prof = -self.ferme(np.stack([x, self.pivot[1] + rho * np.sin(b), self.pivot[2] + rho * np.cos(b)], axis=1))
        # > 0 dans le vide ; là où le vide ferait moins de 8 mm de haut (commissures, fond), il n'y en a pas
        creux = np.minimum(u, A - u) * rho - np.maximum(0.0, 0.004 * self.e - A * rho * 0.5)
        return dict(x=x, rho=rho, A=A, u=u, C=C, w=w, bas=bas, peau=peau, creux=creux, t=self.large(x), prof=prof)

    def _dents(self, d):
        """Les dents du haut : une bande qui pend du toit, juste derrière la lèvre."""
        if self.dents is None:
            return np.full(len(d['x']), 1.0)
        k, e = self.dents, self.e
        haut = k.get('hauteur', 0.009) * np.sqrt(np.clip(1 - (d['x'] / (k.get('large', 0.8) * self.w)) ** 2, 0, 1))
        prof = d['prof']
        bande = np.abs(prof - k.get('recul', 0.011)) - k.get('epais', 0.005)
        f = np.maximum.reduce([d['u'] * d['rho'] - haut, -d['u'] * d['rho'] - 0.004 * e, 0.002 * e - haut, bande])
        if k.get('bas'):                                          # les dents du bas : elles montent du plancher
            v, hb = (d['A'] - d['u']) * d['rho'], haut * k['bas'] / k.get('hauteur', 0.009)
            f = np.minimum(f, np.maximum.reduce([v - hb, -v - 0.004 * e, 0.002 * e - hb, bande]))
        return f

    def _langue(self, d):
        if self.langue is None:
            return np.full(len(d['x']), 1.0)
        k = self.langue
        prof = d['prof']
        bosse = k.get('hauteur', 0.013) * np.clip(1 - (d['x'] / (k.get('large', 0.55) * self.w)) ** 2, 0, 1) * _lisse((prof - k.get('recul', 0.012)) / (0.012 * self.e))
        v = (d['A'] - d['u']) * d['rho']                          # hauteur au-dessus du plancher
        return np.maximum.reduce([v - bosse, -v - 0.004 * self.e, 0.002 * self.e - bosse])

    def sdf(self, P):
        """La peau bouche OUVERTE (négatif dedans)."""
        d = self._dedans(P)
        a, b = d['peau'], d['creux']
        f = 0.5 * (a + b + np.sqrt((a - b) ** 2 + self.k_arr ** 2))       # la peau moins le vide, lèvres arrondies
        return np.minimum.reduce([f, self._dents(d), self._langue(d)])

    def mesh(self):
        from skimage import measure
        pts = np.concatenate([p.mesh()[0] for p in self.formes])
        lo, hi = pts.min(axis=0) - 0.012 * self.e, pts.max(axis=0) + 0.012 * self.e
        lo[1] -= 0.03 * self.e                                             # la mâchoire descend
        n = np.ceil((hi - lo) / self.pas).astype(int) + 1
        xs, ys, zs = (lo[i] + self.pas * np.arange(n[i]) for i in range(3))
        F = np.empty(tuple(n), np.float32)
        for i, x in enumerate(xs):                                # tranche par tranche : la mémoire reste petite
            Y, Z = np.meshgrid(ys, zs, indexing='ij')
            P = np.stack([np.full(Y.size, x), Y.ravel(), Z.ravel()], axis=1)
            F[i] = self.sdf(P).reshape(Y.shape)
        v, f, _, _ = measure.marching_cubes(F, 0.0, spacing=(self.pas,) * 3)
        return v + lo, f[:, ::-1].astype(np.int64)

    # ── la peinture ─────────────────────────────────────────────────────────────
    def color(self, P):
        d = self._dedans(P)
        C, e = d['C'], self.e
        qui = np.argmin(np.stack([p.sdf(C) for p in self.formes], axis=1), axis=1)
        col = np.zeros((len(P), 3))
        for i, p in enumerate(self.formes):
            k = qui == i
            if k.any():
                col[k] = p.color(C[k])
        pres = d['creux'] > -0.003 * e                                # dans le vide ou à son bord
        dans = pres & (d['peau'] < -self.K.get('trait', 0.0022 * e))
        col[dans] = self.K.get('bouche', np.array([0.36, 0.15, 0.16]))
        if 'levre' in self.K:                                     # le bord des lèvres : un trait sobre, pas un rouge à lèvres
            col[dans & (d['peau'] > -self.K.get('bord', 0.006 * e))] = self.K['levre']
        if self.langue is not None and self.net:
            k = self.langue
            bosse = k.get('hauteur', 0.013) * np.clip(1 - (d['x'] / (k.get('large', 0.55) * self.w)) ** 2, 0, 1) * _lisse((d['prof'] - k.get('recul', 0.012)) / (0.012 * e))
            col[dans & (bosse > 0.003 * e) & ((d['A'] - d['u']) * d['rho'] < bosse + 0.004 * e)] = self.K.get('langue', np.array([0.93, 0.47, 0.5]))
        elif self.langue is not None:
            col[dans & (self._langue(d) < 0.002 * e) & ((d['A'] - d['u']) * d['rho'] > 0.0015 * e)] = self.K.get('langue', np.array([0.93, 0.47, 0.5]))
        if self.dents is not None:
            blanc, dent = self.K.get('dents', np.array([1.0, 0.98, 0.93])), pres & (self._dents(d) < 0.0018 * e)
            col[dent] = blanc
            if self.dents.get('fente'):                           # le trait entre les deux incisives d'un rongeur (sa demi-largeur)
                col[dent & (np.abs(d['x']) < self.dents['fente'])] = np.asarray(blanc) * 0.62
        return col

    def dedans(self, P):
        """L'intérieur de la bouche (points bouche ouverte) : ce qui se déplie à part de la peau."""
        d = self._dedans(P)
        return (d['creux'] > -0.003 * self.e) & (d['peau'] < -0.0015 * self.e)

    # ── le modèle fermé ─────────────────────────────────────────────────────────
    def fin(self, P):
        """Là où la peau garde tous ses points : les lèvres et le tour de la bouche, pas le fond."""
        C = self.refermer(P)[0]
        return (np.linalg.norm((P - self.levre) * [1, 1, 0.8], axis=1) < self.w * 1.3) & (self.ferme(C) > -0.012 * self.e)

    def souder(self, verts):
        """Referme la bouche : rend (points fermés, poids sur la mâchoire, côté bas ?, 1 au milieu de la bouche)."""
        C, w, bas = self.refermer(verts)
        w = np.clip(w, 0, 1)
        w[w < 0.003] = 0
        return C, w, bas, self.large(verts[:, 0])

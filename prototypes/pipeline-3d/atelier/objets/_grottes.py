# Mesures et peintures communes aux grottes (grottes_*.py, lot RG de la tranche 3, solution D du pont).
# Le « _ » : ce n'est pas un objet, `fabriquer.py tout` le saute.
#
# Deux lieux, deux repères (scene/grottes-entree.decor.json, scene/galerie.decor.json) :
#  - l'ENTRÉE (grottes.entree) : sur la colline à l'ouest de la rivière. y = 0 la petite terrasse devant la bouche,
#    où l'on joue ; la bouche est au fond (z = BOUCHE_Z), tournée vers le spectateur (+z) ; la colline monte
#    derrière ; à droite (+x) la pente descend vers la vallée de la rivière, et au loin la montagne du Grand Sapin.
#    Le terrain, le ruisseau et le lointain sont faits par la page (src/grottes-relief.ts) ;
#  - la GALERIE (grottes.galerie) : le tunnel lui-même est tiré par la page (src/grottes-relief.ts, `galerie`), en
#    pénombre (src/penombre.ts). Les objets de l'atelier y sont posés : la porte de bois fermée, le carrefour aux deux
#    plaques gravées, les crochets d'entrée et de sortie.
# Aucun écrit n'est peint : l'inscription de la cloche et les plaques sont des étiquettes vierges (src/lire.ts).
import numpy as np

from fabrique.base import hexa

BOUCHE_Z = -2.2            # le pied de la façade de la bouche (entrée)
BOUCHE_L = 1.5             # largeur de l'ouverture
BOUCHE_H = 1.75            # hauteur de l'ouverture (Mamie Bérénice et Plume y passent debout)
GALERIE_R = 1.05           # rayon moyen de la galerie (tunnel)


def roche(fond, clair, sombre, mousse=None, haut_mousse=None):
    """Une roche à strates et à taches (façade, pilier du carrefour, encadrement de la porte)."""
    fond, clair, sombre = (np.asarray(c, float) for c in (fond, clair, sombre))
    mousse = None if mousse is None else np.asarray(mousse, float)

    def f(P):
        x, y, z = P[:, 0], P[:, 1], P[:, 2]
        n = (np.sin(x * 7.1 + np.sin(z * 5.3)) + np.sin(y * 9.3 + x * 2.1) + np.sin(z * 6.7 - y * 3.1)) / 3
        col = np.tile(fond, (len(P), 1))
        col[n > 0.35] = clair
        col[n < -0.6] = sombre
        strate = np.abs(np.sin(y * 13 + np.sin(x * 2.3) * 0.8)) < 0.06
        col[strate] = sombre
        # le grain de la pierre (fin), des fissures, des lichens clairs en petites taches
        g = (np.sin(x * 61 + z * 17) * np.sin(y * 53 - x * 11) * np.sin(z * 47 + y * 13))
        col = col * (0.93 + 0.07 * g)[:, None]
        fis = np.abs(np.sin(x * 4.1 + np.sin(y * 3.3) * 1.6 + z * 2.7)) < 0.025
        col[fis] = sombre * 0.8
        lich = (np.sin(x * 13 + np.sin(z * 11) * 2) + np.sin(y * 15 + np.sin(x * 9) * 2)) > 1.86
        col[lich] = col[lich] * 0.6 + np.array([0.74, 0.72, 0.56]) * 0.4
        if mousse is not None and haut_mousse is not None:
            col[(y > haut_mousse(x, z)) & (n > 0.1)] = mousse
        return col
    return f


# ─── Le style « doux » (Jérémie, 21/12 22 h : « les textures sont plus nombreuses mais pas forcément harmonieuses ») ──
# Une seule famille de couleurs chaudes, un dégradé (plus sombre au pied, plus clair en haut), un grain à peine visible,
# la mousse seulement sur le dessus : ni strates en tirets, ni taches sombres, ni lichens, ni fissures. Le style
# « détaillé » (roche() ci-dessus) reste : chaque objet existe dans les deux (grottes_bouche, grottes_bouche_doux…).
DOUX = dict(pied='#7E746A', haut='#ABA194', mousse='#7C9A52')


def roche_douce(bas=0.0, haut=2.5, pied=None, sommet=None, mousse=None, haut_mousse=None):
    pied = np.asarray(hexa(pied or DOUX['pied']), float)
    sommet = np.asarray(hexa(sommet or DOUX['haut']), float)
    mousse = None if haut_mousse is None else np.asarray(hexa(mousse or DOUX['mousse']), float)

    def f(P):
        x, y, z = P[:, 0], P[:, 1], P[:, 2]
        t = np.clip((y - bas) / max(1e-6, haut - bas), 0, 1)[:, None]
        n = (np.sin(x * 3.1 + np.sin(z * 2.3)) + np.sin(y * 2.7 + x * 1.3)) / 2
        col = pied * (1 - t) + sommet * t
        col = col * (1 + 0.045 * n)[:, None]
        if mousse is not None:
            m = np.clip((y - haut_mousse(x, z)) / 0.35, 0, 1)[:, None] * (0.75 + 0.25 * n[:, None])
            col = col * (1 - m) + mousse * m
        return col
    return f

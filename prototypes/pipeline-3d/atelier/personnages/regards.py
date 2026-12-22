# Les visages refaits du 22/12, ce que les mascottes, Margot, Hector et le Capitaine partagent : les paupières
# d'expression, le regard des huit expressions, et le bec dur qui s'ouvre sur une langue (d'après Plume).
import numpy as np

from fabrique.base import E, V

LANGUE = np.array([0.95, 0.5, 0.52])


def volets(visible, joue, tour, sourcil):
    """Les paupières des yeux rieurs et du regard fâché, à la taille de l'œil (rayon visible). joue : la couleur de
    la peau sous l'œil ; tour : le bord de l'arc rieur ; sourcil : le bord du regard fâché."""
    k = visible / 0.066
    return dict(bas=0.08 * k, creux=0.95, couleurBas=joue, bordBas=(tour, 0.011 * k), fronce=(-0.1, 0.75), bordFronce=(sourcil, 0.007 * k))


def regards(p, **bouches):
    """Les yeux et les sourcils des huit expressions, les mêmes pour les mascottes et les oiseaux ; `bouches` y ajoute la bouche de chacune.
    Leurs sourcils sont des arcs : penché > 0 = le bout intérieur vers le BAS, fâché (l'inverse de Barnabé)."""
    for nom, e in dict(neutre=dict(retouches=dict(sourire=0.3)),
                       content=dict(sourcils=(0.7, -0.1), rieurs=0.55),
                       ravi=dict(sourcils=(1.0, -0.1), rieurs=0.75),
                       surpris=dict(sourcils=(1.0, 0.0), paupieres=-0.4),
                       triste=dict(sourcils=(0.5, -1.25), paupieres=0.08),
                       fache=dict(sourcils=(-0.9, 1.3), fronce=1.0, rieurs=0.3),
                       peur=dict(sourcils=(0.9, -0.8), paupieres=-0.4),
                       endormi=dict(sourcils=(-0.3, -0.2), paupieres=0.85)).items():
        p.expression(nom, **{**e, **bouches.get(nom, {})})


def bec_vrai(p, base, pivot, axe, r, R, *, parle, couleur=None, paint=None, langue=0.6, monte=0.0055, formes=None, joue, coin, k=1.0):
    """Un bec ne se fond pas : il reste dur. Le bas, large, s'ouvre sur une langue rose ; les coins et les joues sourient.
    base : le milieu du bas du bec ; r, R : ses rayons et son orientation ; coin, joue : du côté s ; monte : de combien
    la langue dépasse le bas du bec (cachée bec fermé, elle se voit dès qu'il s'ouvre) ; formes : un bas de bec
    déjà décrit, pour un bec long ; k : l'échelle de la tête (1 : Plume)."""
    peau = dict(paint=paint) if paint else dict(couleur=couleur)
    p.machoire(pivot, base + axe * r[2], parle, formes or
               [E('machoire', 'jaw', base, V(*r), R=R, proxy='corps', partie='head', **peau),
                E('langue', 'jaw', base + V(0, monte, 0) - axe * r[2] * 0.12, V(r[0] * langue, r[1] * 0.7, r[2] * 0.7), R=R, couleur=LANGUE, partie='head')], tris=900)
    deux = (1, -1)
    p.retouche('sourire', [(joue(s), 0.075 * k, V(0, 0.018, 0.006) * k) for s in deux] + [(coin(s), 0.028 * k, V(s * 0.003, 0.009, 0) * k) for s in deux])
    p.retouche('moue', [(joue(s), 0.06 * k, V(0, -0.012, -0.002) * k) for s in deux] + [(coin(s), 0.028 * k, V(0, -0.007, 0) * k) for s in deux])
    regards(p, content=dict(retouches=dict(sourire=1.0), machoire=0.3), ravi=dict(retouches=dict(sourire=1.0), machoire=0.85), surpris=dict(machoire=0.6),
            triste=dict(retouches=dict(moue=1.0)), fache=dict(retouches=dict(moue=1.0)), peur=dict(retouches=dict(moue=0.5), machoire=0.5))

# Les expressions communes des museaux à vraie bouche (fabrique/bouche.py), réglées sur Barnabé le 22/12.
#
# Ce que Jérémie a demandé : une joie douce (petite bouche ronde, dents presque cachées, yeux rieurs ; un grand
# rictus fait peur), une colère et une tristesse qui se reconnaissent d'un coup d'œil.
from .base import V


def expressions_museau(p, B, joue, e=1.0, repos=0.3, joue_k=1.0, dents=1.0, dents_bas=None, sourcils=1.0, ouvre=1.0, rieurs=1.0, oh=1.0, leve=1.0):
    """p : le personnage ; B : sa bouche ; joue(s) : le milieu de la joue ; e : la taille du visage (1 : Barnabé).
    repos : le reste de sourire au calme ; dents : force de la lèvre du haut qui se retrousse ; dents_bas : la même
    pour celle du bas ; sourcils : -1 si les sourcils penchent à l'envers (à vérifier en image) ; ouvre : ouverture ;
    rieurs : force de la paupière du bas ; oh : de combien la bouche s'arrondit ;
    leve : de combien la paupière du haut s'ouvre au-delà du repos (moins, si elle ressort de la tête)."""
    coin, milieu = B.coin, B.coin(0, 0)
    d = lambda x, y, z: V(x, y, z) * e
    db = dents if dents_bas is None else dents_bas
    # Le sourire : les coins montent peu et ne s'écartent pas ; ce sont les joues et les yeux qui disent la joie.
    p.retouche('sourire', [(coin(s), 0.06 * e, d(s * 0.004, 0.017, -0.006)) for s in (1, -1)]
               + [(joue(s), 0.085 * e, d(s * 0.006, 0.02, 0.008) * joue_k) for s in (1, -1)]
               + [(milieu + d(0, -0.012, 0), 0.05 * e, d(0, -0.005, 0.004), 'bas')])
    p.retouche('moue', [(coin(s), 0.07 * e, d(-s * 0.006, -0.026, 0)) for s in (1, -1)]
               + [(milieu + d(0, -0.006, 0), 0.05 * e, d(0, 0.007, 0.008), 'bas')])
    p.retouche('dents', [(milieu, 0.09 * e, d(0, -0.017 * db, 0), 'bas'), (milieu, 0.09 * e, d(0, 0.012 * dents, 0), 'haut')]
               + [(coin(s), 0.05 * e, d(s * 0.01, -0.008, -0.006)) for s in (1, -1)])
    p.retouche('oh', [(coin(s), 0.09 * e, d(-s * 0.022, -0.012, 0.01) * oh) for s in (1, -1)])
    b = sourcils
    p.expression('neutre', retouches=dict(sourire=repos))
    p.expression('content', retouches=dict(sourire=1.0), sourcils=(0.7, 0.15 * b), paupieres=-0.3 * leve, rieurs=0.5 * rieurs)
    p.expression('ravi', retouches=dict(sourire=0.8, oh=0.35 / oh), sourcils=(1.0, 0.15 * b), paupieres=-0.4 * leve, rieurs=0.7 * rieurs, machoire=0.6 * ouvre)
    p.expression('surpris', retouches=dict(oh=1.0), sourcils=(1.0, 0.0), paupieres=-0.5 * leve, machoire=0.7 * ouvre)
    p.expression('triste', retouches=dict(moue=1.0), sourcils=(0.3, 0.9 * b), paupieres=0.2)
    p.expression('fache', retouches=dict(moue=1.0, dents=0.6), sourcils=(-0.8, -1.0 * b), fronce=1.0, rieurs=0.25, machoire=0.1)
    p.expression('peur', retouches=dict(dents=1.0, moue=0.6), sourcils=(0.9, 0.7 * b), paupieres=-0.5 * leve, machoire=0.3 * ouvre)
    p.expression('endormi', sourcils=(-0.3, 0.2 * b), paupieres=0.85)

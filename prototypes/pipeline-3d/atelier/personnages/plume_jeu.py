# La Plume du jeu des exercices : celle de l'aventure (plume.py), avec ses trois autres couleurs du vestiaire
# (src/components/Plume.tsx, OWL_VARIANTS) et les gestes de caractère des mascottes. Rien d'autre ne change.
# Son visage reste celui d'avant la vraie bouche : le jeu des exercices a ses propres expressions (src/trois).
from personnages import plume

TEINTES = dict(
    rose=dict(body='#F28AB2', light='#FBB3CE', dark='#D9668F', deep='#B94E78', tuft='#B04D78', tuftLight='#D2769D', tip='#FBC4D8', rim='#B94E78'),
    violet=dict(body='#9C86E0', light='#BBAAF0', dark='#7A63C7', deep='#6550AE', tuft='#5B45A8', tuftLight='#8069C8', tip='#C9B8F5', rim='#6550AE'),
    orange=dict(body='#F5A45A', light='#FBC48E', dark='#D9823A', deep='#B96A2C', tuft='#B5602A', tuftLight='#D98A50', tip='#F7D038', rim='#B96A2C'))


def decrire():
    p = plume.decrire('plume_jeu', vrai=False)
    for nom, t in TEINTES.items():
        q = plume.decrire('plume_jeu', t, vrai=False)
        p.tenues[nom] = {f.nom: f.color for f in q.parts()} | {c['nom']: c['paint'] for c in q.coques}
    p.expression('neutre', retouches=dict(sourire=0.4))
    p.pieces = []
    return p

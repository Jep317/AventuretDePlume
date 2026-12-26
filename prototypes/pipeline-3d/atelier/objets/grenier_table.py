# La table basse du grenier (lot T1) : une vieille table de bois, assez basse pour que Plume y pose les morceaux du
# plan (dessus à 30 cm ; son épaule est à 48 cm, règle du râtelier du lot PE). Appui « dessus ». Origine au sol.
from fabrique.base import Bo, V
from fabrique.ouvrage import Objet
from objets._village import planches

H, LX, LZ = 0.30, 0.58, 0.36          # (0,66 avant le 22/12 : l'aile de Plume entrait dans le bout droit quand elle passe)


def decrire():
    o = Objet('grenier_table', 'La table basse du grenier', image=256, mode='assemble', lisse=False)
    K = o.couleurs(bois='#8E6A44', joint='#6A4C30', pied='#7A5A3A')
    o.forme(Bo('plateau', None, V(0, H - 0.02, 0), V(LX, 0.02, LZ), paint=planches(K['bois'], K['joint'], axe=2, pas=0.12, part=0.05), proxy='meuble'))
    for sx in (-1, 1):
        for sz in (-1, 1):
            o.forme(Bo(f'pied{sx}{sz}', None, V(sx * (LX - 0.05), (H - 0.04) / 2, sz * (LZ - 0.05)), V(0.03, (H - 0.04) / 2, 0.03), couleur=K['pied'], proxy='meuble'))
        o.forme(Bo(f'traverse{sx}', None, V(sx * (LX - 0.05), 0.08, 0), V(0.02, 0.02, LZ - 0.06), couleur=K['pied']))
    o.appui('dessus', hauteur=H, largeur=2 * LX, profondeur=2 * LZ)
    return o

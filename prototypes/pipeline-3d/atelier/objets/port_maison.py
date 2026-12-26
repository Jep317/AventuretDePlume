# Les maisons de pêcheurs du port, sur le quai du ponton (23/12, Jérémie : « maisons trop mal dessinées », « avec un
# aspect pêcheur en plus »). La façade commune du village (_village.facade : porte à la taille des personnages, volets,
# tuiles), l'étage en planches à clins comme un bord de bateau, et ce que les pêcheurs y accrochent (_pecheur.py).
# Trois objets : port_maison_a, _b, _c. Origine au pied du milieu du mur ; elles regardent +z. Aucun texte.
from fabrique.base import V
from fabrique.ouvrage import Objet
from objets import _pecheur as pecheur
from objets._village import facade

LZ = 0.7
FACONS = {
    # Le rose, large : deux fenêtres sur la mer, leurs barques fleuries, les rames. Le banc du quai est devant sa fenêtre.
    'a': dict(lx=1.35, h=2.8, y0=1.62, mur='#F3E8D6', clins=('#D98C80', '#B56A60'), toit='#C0533A', toit2='#943C2A', porte='#B8432F', volet='#F4F0E6',
              porte_x=-0.5, fenetres=((0.7, 0), (-0.63, 1), (0.63, 1)), fleurs=None),
    # Le bleu, étroit et haut : l'enseigne au poisson, la guirlande de flotteurs, le hublot.
    'b': dict(lx=1.15, h=3.1, y0=1.62, mur='#EFE9DC', clins=('#7FB0C4', '#5C8DA2'), toit='#8C4A3A', toit2='#6B3428', porte='#3F7A55', volet='#F0C35A',
              porte_x=0.6, fenetres=((-0.5, 0), (-0.58, 1), (0.58, 1)), fleurs=None),
    # Le jaune, à lucarne : les poissons qui sèchent, les bouées de casier.
    'c': dict(lx=1.1, h=2.3, y0=1.62, mur='#EFE4CC', clins=('#E8BE62', '#C2953F'), toit='#B34F38', toit2='#8A3A2A', porte='#3E7DB8', volet='#3E7DB8',
              porte_x=-0.56, fenetres=((0.53, 0),), fleurs=None, lucarne=True),
}


def faire(f):
    o = Objet(f'port_maison_{f}', f'Maison de pêcheur du port ({f})', image=1024, mode='assemble', lisse=False)
    o.decor()
    k = dict(FACONS[f])
    y0, (bois, joint) = k.pop('y0'), k.pop('clins')
    facade(o, 0, 0.0, lz=LZ, bardage=(bois, joint, y0), pierre='#A9A296', joint='#857F74', **k)
    lx, h = k['lx'], k['h']
    pecheur.angles(o, lx, LZ, y0, h)
    faite = h + LZ + 0.22
    if f == 'a':
        for i, x in enumerate((-0.63, 0.63)):
            pecheur.barque(o, f'barque{i}', x, 2.0, pecheur.BLEU)
        pecheur.rames(o, -1.17)
        pecheur.hublot(o, 'hublot', V(-lx, h + 0.22, -LZ), cote=-1)
    elif f == 'b':
        pecheur.enseigne(o, 0.0, 1.78, '#E07A4A')
        pecheur.flotteurs(o, 'guirlande', V(-1.06, 3.02, 0.1), V(1.06, 3.02, 0.1), n=9)
        pecheur.hublot(o, 'hublot', V(-lx, h + 0.22, -LZ), cote=-1)
        pecheur.girouette(o, -0.45, faite, -LZ, '#D9B44A')
    else:
        pecheur.secher(o, V(-0.95, 2.16, 0.16), V(0.2, 2.16, 0.16), n=4)
        pecheur.bouees(o, 'bouees', 0.66, 2.14, (pecheur.ROUGE, pecheur.VERT, pecheur.BLEU))
    return o

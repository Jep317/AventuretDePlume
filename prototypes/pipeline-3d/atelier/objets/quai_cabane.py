# Décor du quai : la cabane du pêcheur, en planches peintes (objets/_quai.py, `cabane` : la même que sur la rive du
# port). Origine au sol, au centre ; sa porte et sa fenêtre regardent +z ; aucun texte.
from fabrique.ouvrage import Objet
from objets._quai import cabane


def decrire():
    o = Objet('quai_cabane', 'Cabane du pêcheur', image=512, mode='assemble', lisse=False)
    K = o.couleurs(mur='#5B9EB0', joint='#3E7484', toit='#C0533A', tuile='#943C2A', porte='#E2B04A', cadre='#F1E4C6',
                   vitre='#9CC7DA', volet='#E07A4A', pierre='#9E9A92', brique='#A65A3C', sombre='#2B3A40')
    cabane(o, '', K)
    return o

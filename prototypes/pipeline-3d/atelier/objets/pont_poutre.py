# Une des deux grosses poutres qu'on tire (lot T1, voir _poutres.py) : « poutre.augustin » (il tire le bout haut,
# depuis la berge, vers le pont) et « poutre.firmin » (il tire le bout bas, depuis l'eau, vers l'amont).
# Origine : l'arête de la berge ouest au niveau de l'herbe, comme le tas ; la page la fait glisser le long de son
# axe (accroches « bout.haut » et « bout.bas » de la fiche) pour montrer qui tire.
# Prises « tirer.haut » et « tirer.bas » (deux mains, paumes de part et d'autre de la poutre).
from fabrique.ouvrage import Objet
from objets._poutres import axe, couleurs, poutre


def decrire():
    o = Objet('pont_poutre', 'Une grosse poutre du vieux pont', image=256, mode='assemble', lisse=False)
    poutre(o, 'poutre', *axe(), couleurs(o), prises=True)
    o.info['pose'] = dict(hauteur=0.0)
    return o

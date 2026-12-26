# Une carte d'indice du tableau d'enquête (lot MQ) : un petit carton blanc à bord de couleur, où le jeu écrit un indice
# trouvé (« odeur de mûre », « tache violette »… : textes à écrire, dans les fiches). Le même objet pour toutes les cartes.
# Couché, comme tous les papiers du tableau (objets/_enquete.py). Le texte est une étiquette vierge (« texte »).
from objets._enquete import papier, punaise

L, H = 0.1, 0.068


def decrire():
    K = dict(papier='#FBF7EC', dos='#EFE6D0', bord='#D9654B')
    o = papier('qg_carte_indice', 'Carte d\'indice (carton)', L, H, K, epaisseur=0.002, marge=0.011, image=512)
    punaise(o, 0, -H / 2 + 0.008, '#C9A040')
    return o

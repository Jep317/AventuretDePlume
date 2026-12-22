# Firmin, le castor bâtisseur de la hutte et du barrage : base commune castor.py.
# Enthousiaste : gilet de travail moutarde ouvert sur le ventre, ceinture à outils, crayon de charpentier
# derrière l'oreille, le rouleau de son plan dans un étui sur le dos. Il parle vite (1,15).
from personnages.castor import castor


def decrire(vrai=True, essai=False):
    return castor('firmin', 'Firmin', k=0.92, porte=('crayon', 'tube'), vrai=vrai, essai=essai, parole=1.15,
                  couleurs=dict(fur='#7A4B2A', habit='#D9A53A', habitDeep='#B5842A'),
                  tenue=dict(genre='gilet'))

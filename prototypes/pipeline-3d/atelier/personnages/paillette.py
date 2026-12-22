# Paillette, la petite licorne (compagnon du vestiaire, src/components/Unicorn.tsx) : corne torsadée, crinière et queue arc-en-ciel.
from personnages.mascotte import mascotte


def decrire():
    return mascotte('paillette', 'Paillette', espece='licorne', rythme=1.0, couleurs=dict(
        body='#F7F2FB', dark='#E3D6F2', snout='#F9DDE8', nostril='#D98CA8', paw='#B79CF0', pied='#B79CF0', inner='#F4A6B8', belly='#FFFFFF', sourcil='#B79CF0', corne='#F7C948', corneDeep='#E3AE2B',
        iris='#7B5CC4', irisClair='#A98BE8', pupil='#24173F', m0='#F28AB2', m1='#B79CF0', m2='#8FD3F4', m3='#A4D66E', m4='#F7D038'), teintes=dict(
        rose=dict(body='#F9D3E3', dark='#EEB6CD', snout='#FBE6EF'),
        bleu=dict(body='#D3E6F9', dark='#B3CEEB', snout='#F9DDE8'),
        violet=dict(body='#DCCFF5', dark='#C3B0EC', paw='#F28AB2', pied='#F28AB2')))

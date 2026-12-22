# Roussette, la petite renarde (compagnon du vestiaire, src/components/Fox.tsx) : grandes oreilles, gants bruns, queue touffue.
from personnages.mascotte import mascotte


def decrire():
    return mascotte('roussette', 'Roussette', espece='renard', rythme=1.1, couleurs=dict(
        body='#EE8A3E', dark='#C9682A', face='#FFF3E2', belly='#FFF3E2', paw='#5A3A2A', pied='#5A3A2A', nez='#3A2A22'), teintes=dict(
        blanc=dict(body='#F4F1EC', dark='#D8D2C8', face='#FFFFFF', belly='#FFFFFF', paw='#8A8F9E', pied='#8A8F9E'),
        gris=dict(body='#9AA0B0', dark='#787E90', face='#EEF0F5', belly='#EEF0F5', paw='#3D4152', pied='#3D4152'),
        rouge=dict(body='#D9603A', dark='#B04A2A', paw='#4A2A1E', pied='#4A2A1E')))

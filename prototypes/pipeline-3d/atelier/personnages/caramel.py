# Caramel, le petit lapin (compagnon du vestiaire, src/components/Rabbit.tsx) : longues oreilles en deux morceaux, pompon, deux dents.
from personnages.mascotte import mascotte


def decrire():
    return mascotte('caramel', 'Caramel', espece='lapin', rythme=1.15, couleurs=dict(
        body='#E2C9A6', dark='#C9AD86', belly='#FFF6EA', inner='#F4A6B8', nez='#E87D99', iris='#8A5426', irisClair='#B97A3E'), teintes=dict(
        blanc=dict(body='#F6F4F0', dark='#DDD8CF'),
        gris=dict(body='#B9BDC8', dark='#979CAA'),
        chocolat=dict(body='#9A6B4A', dark='#7A5136')))

# Boulon, le petit robot (compagnon du vestiaire, src/components/Robot.tsx) : visière, trappe au cœur, antenne, bras annelés.
from personnages.mascotte import mascotte


def decrire():
    return mascotte('boulon', 'Boulon', espece='robot', rythme=1.3, couleurs=dict(
        body='#9FB8CF', dark='#6F8BA6', visor='#E6EFF6', coral='#F28482', yellow='#F7C948', green='#8BCF4E', iris='#2E86DE', irisClair='#6DB4F2', pupil='#1A2333', bouche='#3D4E63'), teintes=dict(
        dore=dict(body='#E3B95A', dark='#B98D2E', visor='#FFF3D6'),
        rose=dict(body='#F0A3BE', dark='#C97A96', visor='#FDE7EF', coral='#B79CF0'),
        vert=dict(body='#8CCB9B', dark='#5FA06F', visor='#E3F5E7')))

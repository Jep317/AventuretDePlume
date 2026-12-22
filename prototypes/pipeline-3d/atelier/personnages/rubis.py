# Rubis, le petit rouge-gorge (compagnon du vestiaire, src/components/Robin.tsx) : les ailes de Plume, plastron rouge.
from personnages.mascotte import mascotte


def decrire():
    return mascotte('rubis', 'Rubis', espece='oiseau', rythme=1.35, couleurs=dict(
        body='#9A6B4A', dark='#7A5136', breast='#F26B4A', belly='#FFF3E2', nez='#3A2A22', leg='#5A3A2A', iris='#4A3428', irisClair='#7A5844', pupil='#120C08', bouche='#8A3B2A'), teintes=dict(
        bleu=dict(body='#6F95C9', dark='#4F74A6'),
        jaune=dict(breast='#F7C948'),
        rose=dict(breast='#F28AB2', body='#8E7A8F', dark='#6E5B70')))

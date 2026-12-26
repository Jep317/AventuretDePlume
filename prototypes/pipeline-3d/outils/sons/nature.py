"""Les sons de la nature : de vrais enregistrements, tous CC0, pris dans FSD50K (des sons de Freesound triés, une licence
par son), coupés et adoucis ici. Leur origine : apercus/prologue/sons/LICENCES.md.
Pour en chercher d'autres : labels/*.csv et metadata/*_clips_info_FSD50K.json du même dépôt (garder CC0 ou CC BY).
Usage : python3 outils/sons/nature.py <dossier de sortie> [noms]   (paquets : ffmpeg ; réseau : huggingface.co)
"""
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path

SOURCE = 'https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/clips/'
CRI = 'highpass=f=900,highpass=f=900,lowpass=f=6500,afftdn=nr=18:nf=-38'
LOIN = 'aecho=0.9:0.6:70|130:0.22|0.12'                # un cri au-dessus de l'eau, pas dans l'oreille
GROTTE = 'apad=pad_dur=1.6,aecho=0.8:0.7:180|390|640:0.4|0.24|0.12'
# nom : (enregistrement, début, durée, filtre, force visée en LUFS)
SONS = {
    # Ralenties, les petites vagues deviennent la houle contre la coque.
    'mer': ('eval/364694', 0, 21.3, 'asetrate=44100*0.78,aresample=44100,highpass=f=70,lowpass=f=4200', -26),
    # Le clapotis tranquille du quai (enregistré très bas : remonté, son souffle ôté).
    'port': ('dev/376796', 0, 27, 'highpass=f=120,lowpass=f=5500,volume=20dB,afftdn=nr=12:nf=-35', -28),
    'mouette-1': ('dev/166703', 0, 4.3, f'{CRI},{LOIN}', -24),
    'mouette-2': ('dev/174899', 3.1, 5.6, f'{CRI},{LOIN}', -26),
    'mouette-3': ('dev/166703', 3.9, 3.0, f'{CRI},{LOIN}', -28),
    # L'eau douce : le ruisseau (la fontaine, la forêt), la rivière, la rivière en crue.
    'ruisseau': ('dev/394304', 0, 16, 'highpass=f=250,lowpass=f=6000', -28),
    'riviere': ('dev/411844', 0, 24.5, 'highpass=f=110,lowpass=f=5000', -27),
    'crue': ('dev/319220', 0, 16.8, 'highpass=f=60,lowpass=f=3800', -24),
    'pluie': ('dev/274877', 0.3, 12.2, 'highpass=f=200,lowpass=f=7000', -26),
    # Le vent qui siffle dans une ruelle, la nuit de tempête.
    'hurlement': ('dev/45642', 0, 10.8, 'highpass=f=120,lowpass=f=2600', -27),
    # Un grillon le soir, un feu, une pendule (12,5 s : le recouvrement de 2,5 s retombe sur les secondes).
    'grillon': ('dev/146033', 0, 12.2, 'highpass=f=1800,highpass=f=1800,volume=20dB,afftdn=nr=14:nf=-40', -32),
    'feu': ('dev/164471', 0.4, 16.4, 'highpass=f=150,lowpass=f=7000,acompressor=threshold=-30dB:ratio=4:attack=1:release=60', -30),
    'pendule': ('dev/256544', 0, 12.5, 'highpass=f=700,volume=12dB,afftdn=nr=20:nf=-45,lowpass=f=5000', -36),
    # Un merle, pas trop près.
    'merle-1': ('dev/189521', 0, 3.6, f'highpass=f=1000,lowpass=f=7000,{LOIN}', -26),
    'merle-2': ('dev/189522', 0, 4.1, f'highpass=f=1000,lowpass=f=7000,{LOIN}', -26),
    'merle-3': ('dev/189523', 0, 2.7, f'highpass=f=1000,lowpass=f=7000,{LOIN}', -26),
    # Le tonnerre, toujours au loin (l'enfant a sept ans : jamais un claquement).
    'tonnerre-1': ('dev/434352', 4.3, 9.5, 'lowpass=f=900', -24),
    'tonnerre-2': ('dev/434352', 16.2, 8.5, 'lowpass=f=700', -23),
    'tonnerre-3': ('dev/360297', 0.8, 11, 'lowpass=f=900', -24),
    # Une goutte et son écho de grotte.
    'goutte-1': ('dev/273868', 0, 1.35, f'highpass=f=500,{GROTTE}', -28),
    'goutte-2': ('dev/273869', 0, 1.25, f'highpass=f=500,{GROTTE}', -23),
    'goutte-3': ('dev/273870', 0, 0.36, f'highpass=f=500,{GROTTE}', -18),
    'mouton-1': ('dev/414541', 1.35, 1.5, f'highpass=f=250,lowpass=f=5000,{LOIN}', -27),
    'mouton-2': ('dev/414541', 3.2, 1.3, f'highpass=f=250,lowpass=f=5000,{LOIN}', -27),
    'chouette': ('dev/157870', 2.6, 3.4, f'highpass=f=380,highpass=f=380,lowpass=f=950,lowpass=f=950,afftdn=nr=20:nf=-30,{LOIN}', -28),
}
BOUCLES = {'mer', 'port', 'ruisseau', 'riviere', 'crue', 'pluie', 'hurlement', 'grillon', 'feu', 'pendule'}

if __name__ == '__main__':
    vers = Path(sys.argv[1])
    vers.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for nom, (clip, debut, duree, filtre, force) in SONS.items():
            if len(sys.argv) > 2 and nom not in sys.argv[2:]:
                continue
            brut = Path(tmp) / f'{clip.split("/")[1]}.wav'
            if not brut.exists():
                urllib.request.urlretrieve(SOURCE + clip + '.wav', brut)
            boucle = nom in BOUCLES
            if GROTTE in filtre:
                duree_sortie = duree + 1.6
            else:
                duree_sortie = duree
            # Une boucle n'a pas de fondu ici : src/ambiance.ts la recouvre avec elle-même.
            bords = '' if boucle else f',afade=t=in:d=0.08,afade=t=out:st={max(0.2, duree_sortie - 0.9)}:d=0.9'
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', str(debut), '-t', str(duree), '-i', str(brut),
                            '-af', f'{filtre},loudnorm=I={force}:TP=-4:LRA=11,aresample=44100{bords}', '-ac', '1',
                            '-c:a', 'libmp3lame', '-b:a', '80k' if boucle else '64k', '-map_metadata', '-1', str(vers / f'{nom}.mp3')], check=True)

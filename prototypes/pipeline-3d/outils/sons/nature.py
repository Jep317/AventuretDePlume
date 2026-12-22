"""Les sons de la nature : de vrais enregistrements, tous CC0, pris dans FSD50K (des sons de Freesound triés, une licence
par son), coupés et adoucis ici. Leur origine : apercus/prologue/sons/LICENCES.md.
Pour en chercher d'autres : labels/*.csv et metadata/*_clips_info_FSD50K.json du même dépôt (garder CC0 ou CC BY).
Usage : python3 outils/sons/nature.py <dossier de sortie>   (paquets : ffmpeg ; réseau : huggingface.co)
"""
import subprocess
import sys
import tempfile
import urllib.request
from pathlib import Path

SOURCE = 'https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/clips/'
CRI = 'highpass=f=900,highpass=f=900,lowpass=f=6500,afftdn=nr=18:nf=-38'
LOIN = 'aecho=0.9:0.6:70|130:0.22|0.12'                # un cri au-dessus de l'eau, pas dans l'oreille
# nom : (enregistrement, début, durée, filtre, force visée en LUFS)
SONS = {
    # Ralenties, les petites vagues deviennent la houle contre la coque.
    'mer': ('eval/364694', 0, 21.3, 'asetrate=44100*0.78,aresample=44100,highpass=f=70,lowpass=f=4200', -26),
    # Le clapotis tranquille du quai (enregistré très bas : remonté, son souffle ôté).
    'port': ('dev/376796', 0, 27, 'highpass=f=120,lowpass=f=5500,volume=20dB,afftdn=nr=12:nf=-35', -28),
    'mouette-1': ('dev/166703', 0, 4.3, f'{CRI},{LOIN}', -24),
    'mouette-2': ('dev/174899', 3.1, 5.6, f'{CRI},{LOIN}', -26),
    'mouette-3': ('dev/166703', 3.9, 3.0, f'{CRI},{LOIN}', -28),
}

if __name__ == '__main__':
    vers = Path(sys.argv[1])
    vers.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for nom, (clip, debut, duree, filtre, force) in SONS.items():
            brut = Path(tmp) / f'{clip.split("/")[1]}.wav'
            if not brut.exists():
                urllib.request.urlretrieve(SOURCE + clip + '.wav', brut)
            boucle = nom in ('mer', 'port')
            # Une boucle n'a pas de fondu ici : src/ambiance.ts la recouvre avec elle-même.
            bords = '' if boucle else f',afade=t=in:d=0.08,afade=t=out:st={duree - 0.9}:d=0.9'
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', str(debut), '-t', str(duree), '-i', str(brut),
                            '-af', f'{filtre},loudnorm=I={force}:TP=-4:LRA=11,aresample=44100{bords}', '-ac', '1',
                            '-c:a', 'libmp3lame', '-b:a', '80k' if boucle else '64k', '-map_metadata', '-1', str(vers / f'{nom}.mp3')], check=True)

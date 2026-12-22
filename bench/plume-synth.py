"""Voix de Plume pour le banc d'essai : ses répliques de l'écran de lecture, dites par des voix de
synthèse (Piper, français). Sert à vérifier que la voix de Plume, reprise par le micro, ne valide
aucun mot à la place de l'enfant.

  pip install piper-tts ; voix : huggingface.co/rhasspy/piper-voices (fr_FR-siwis/upmc/tom-medium)
  python bench/plume-synth.py <dossier des voix>
"""
import json, subprocess, sys, wave, os, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'corpus', 'plume')
VOICES = ['fr_FR-siwis-medium', 'fr_FR-upmc-medium', 'fr_FR-tom-medium']
LINES = {
    'intro-mots': "À toi de lire ! Lis chaque mot à voix haute, je t’écoute. Si tu bloques, touche le haut-parleur.",
    'intro-paires': "Ces mots se ressemblent beaucoup. Lis-les bien, lettre par lettre, je t’écoute !",
    'intro-familles': "Ces mots se ressemblent : regarde la partie en couleur. Lis-les à voix haute, je t’écoute !",
    'intro-phrases': "À toi de lire ! Lis chaque phrase à voix haute, je t’écoute. Si tu bloques, touche le haut-parleur.",
    'calme': "Avant de commencer : installe-toi dans un endroit calme, comme ça je t’entends bien. À toi de lire ! Lis chaque phrase à voix haute, je t’écoute. Si tu bloques, touche le haut-parleur.",
    'aide': "Prends ton temps. Si tu veux, je peux t’aider : touche le haut-parleur.",
    'paire': "Attention, regarde bien toutes les lettres, et relis-le.",
    'bruit': "J’entends beaucoup de bruit autour de toi. Si tu peux, va dans un endroit plus calme : je t’entendrai mieux !",
    'micro': "Touche le micro violet pour que je t’écoute.",
    'bravo': "Tu lis très bien !",
    'conseil-muette': "Il me semble que tu as fait sonner la lettre s à la fin de le mot souligné en orange. Elle est muette : on ne l’entend pas. Essaie encore !",
    'conseil-muette-mot': "Il me semble que tu as fait sonner la lettre p à la fin de ce mot. Elle est muette : on ne l’entend pas. Essaie encore !",
    'conseil-oubli': "Presque ! Je n’ai pas bien entendu le son « r » dans le mot souligné en orange. Regarde bien toutes les lettres et relis-le.",
    'conseil-son': "Il me semble que tu as dit le son « b » au lieu du son « p ». Regarde bien les lettres de ce mot et relis-le.",
    'conseil-voyelle': "J’ai cru entendre « ou » au lieu de « o » dans ce mot. Regarde bien les lettres et relis-le.",
    'conseil-court': "Attention, la lettre t à la fin est muette.",
    'conseil-piege': "Attention, tu as peut-être lu un autre mot qui lui ressemble. Regarde bien toutes les lettres de ce mot.",
    'conseil-er': "J’ai cru entendre « ère » à la fin de ce mot. À la fin d’un mot, les lettres e, r font souvent le son é. Essaie encore !",
}
# Plume lit l'élément (haut-parleur) : le pire cas, sa voix dit exactement ce qui est attendu.
READ = {
    'lit-phrase-1': "Le livre d’Idrissa est près de la fenêtre.",
    'lit-phrase-2': "Papa a mis trop de crème fraiche dans sa tarte.",
    'lit-phrase-3': "Le frère de Tara adore les fruits.",
    'lit-debut-soir': "Le soir, maman me lit",
    'lit-mot-loup': "loup",
    'lit-mot-avoir': "avoir",
    'lit-mot-mouche': "mouche",
}
# Plume redit le mot que l'enfant vient de bien lire (21/12) : sa voix ne doit pas valider le suivant.
for lead in ['Oui', 'Bien', 'Super', 'Voilà']:
    READ[f'redit-loup-{lead.lower()}'] = f"{lead}, loup."
READ['redit-loup-seul'] = "loup."


def synth(voice_dir, voice, text, dest):
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f:
        tmp = f.name
    subprocess.run([sys.executable, '-m', 'piper', '-m', os.path.join(voice_dir, voice + '.onnx'), '-f', tmp],
                   input=text.encode(), check=True, stderr=subprocess.DEVNULL, stdout=subprocess.DEVNULL)
    # 0,3 s de silence avant, 16 kHz mono 16 bits, comme les autres jeux du banc.
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-af', 'adelay=300', '-ar', '16000', '-ac', '1', '-sample_fmt', 's16', dest], check=True)
    os.unlink(tmp)

def main():
    voice_dir = sys.argv[1]
    os.makedirs(OUT, exist_ok=True)
    cases = []
    for voice in VOICES:
        for key, text in {**LINES, **READ}.items():
            name = f'{key}.{voice}.wav'
            dest = os.path.join(OUT, name)
            if not os.path.exists(dest):
                synth(voice_dir, voice, text, dest)
            cases.append({'id': f'{key}.{voice}', 'wav': f'plume/{name}', 'line': key, 'text': text, 'voice': voice, 'reads': key in READ})
    json.dump(cases, open(os.path.join(HERE, 'corpus', 'plume.json'), 'w'), ensure_ascii=False, indent=1)
    print(len(cases), 'répliques')

main()

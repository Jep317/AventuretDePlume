# Contrôle de moteur_rapide.py, depuis prototypes/pipeline-3d : /tmp/vcb/bin/python outils/voix/essai_moteur.py
# En précision pleine, il doit rendre exactement les jetons de Chatterbox, phrase seule ou en lot. (1 à 2 min)
import sys, torch
sys.path.insert(0, 'outils/voix')
from chatterbox.mtl_tts import ChatterboxMultilingualTTS, punc_norm
from moteur_rapide import MoteurRapide
torch.set_num_threads(4)
P = [('plume', 'Une lettre !', .7, .5), ('firmin', "Cette branche ? En une minute, c'est réglé !", .84, .3)]
tts = ChatterboxMultilingualTTS.from_pretrained(device='cpu'); D, original = [], []
vrai = tts.t3.inference
def espion(**k): original.append(vrai(**k)[0]); return torch.zeros(1, 0, dtype=torch.long)
tts.t3.inference = espion
for i, (qui, dit, ex, cfg) in enumerate(P):
    tts.prepare_conditionals(f'outils/voix/references/{qui}.flac', exaggeration=ex)
    D.append(dict(dit=dit, conds=tts.conds, cfg=cfg, graine=40 + i)); torch.manual_seed(40 + i)
    for c in tts.t3.tfmr.layers: c.self_attn._forward_hooks.clear()
    try: tts.generate(dit, language_id='fr', exaggeration=ex, cfg_weight=cfg)
    except Exception: pass   # seuls les jetons comptent ici, pas le son
m = MoteurRapide(tts, 'fp32'); lot = m.jetons(D); ok = True
for d, a, b in zip(D, original, lot):
    seul = m.jetons([d])[0]; bien = [x is not None and torch.equal(a, x) for x in (seul, b)]; ok &= all(bien)
    print(d['dit'], '| jetons', len(a), '| seule identique :', bien[0], '| en lot identique :', bien[1])
print('BON' if ok else 'DIFFÉRENT'); sys.exit(not ok)

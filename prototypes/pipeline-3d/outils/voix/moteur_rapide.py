# Chatterbox plus vite sur le processeur, SANS changer de modèle ni de voix (24/12). Quatre choses :
#  - plusieurs phrases avancent ensemble (l'attente, c'est la lecture du modèle en mémoire : une phrase ou huit, même prix) ;
#  - les multiplications se font en bf16, que ces processeurs savent faire (AMX). Les additions et les normes restent
#    en précision pleine. À ne pas confondre avec int8, qui mangeait des mots ;
#  - `son` peut s'appeler de quatre fils à la fois, un cœur chacun : c'est plus rapide que quatre cœurs sur un seul son ;
#  - chaque phrase a son propre tirage au sort : le résultat ne dépend pas de ses voisines dans le lot.
# PRECISION=fp32 redonne exactement la même parole que l'original (contrôle : outils/voix/essai_moteur.py).
import os
import threading
import torch
import torch.nn as nn
import torch.nn.functional as F
from chatterbox.models.t3.inference.alignment_stream_analyzer import AlignmentStreamAnalyzer, LLAMA_ALIGNED_HEADS
from chatterbox.mtl_tts import punc_norm
from chatterbox.models.s3tokenizer import drop_invalid_tokens
from transformers.generation.logits_process import MinPLogitsWarper, RepetitionPenaltyLogitsProcessor
from transformers.models.llama.modeling_llama import apply_rotary_pos_emb


class Suivi(AlignmentStreamAnalyzer):
    """Le garde-fou de Chatterbox (fin de phrase, répétitions), nourri à la main au lieu d'espionner le modèle."""
    def _add_attention_spy(self, *a): pass


class MoteurRapide:
    def __init__(self, tts, precision=None):
        self.tts, self.t3 = tts, tts.t3
        # Le bruit de départ du son se tire avec un hasard propre à chaque fil : plusieurs sons se font à la fois.
        self.local = threading.local(); dec = tts.s3gen.flow.decoder; tirer = dec.forward
        def bruit(mu, *a, **k):
            k['noised_mels'] = torch.randn(mu.shape, generator=self.local.des)
            return tirer(mu, *a, **k)
        dec.forward = bruit
        self.dt = torch.float32 if (precision or os.environ.get('PRECISION', 'bf16')) == 'fp32' else torch.bfloat16
        if self.dt == torch.float32: return
        for racine in (self.t3.tfmr, tts.s3gen.flow.decoder.estimator):
            for m in racine.modules():
                if isinstance(m, (nn.Linear, nn.Conv1d, nn.ConvTranspose1d)): m.to(self.dt)
        est = tts.s3gen.flow.decoder.estimator; avant = est.forward
        def forward(*a, **k):
            with torch.autocast('cpu', self.dt): return avant(*a, **k).float()
        est.forward = forward

    # --- la partie « modèle de langue » : le texte devient une suite de jetons de parole ---
    def _entree(self, d):
        tts, t3 = self.tts, self.t3
        t = tts.tokenizer.text_to_tokens(punc_norm(d['dit']), language_id='fr')
        t = F.pad(F.pad(torch.cat([t, t]), (1, 0), value=t3.hp.start_text_token), (0, 1), value=t3.hp.stop_text_token).long()
        debut = t3.hp.start_speech_token * torch.ones_like(t[:, :1])
        e, n_cond = t3.prepare_input_embeds(t3_cond=d['conds'].t3, text_tokens=t, speech_tokens=debut, cfg_weight=d['cfg'])
        bos = t3.speech_emb(debut) + t3.speech_pos_emb.get_fixed_embedding(0)
        return torch.cat([e, bos], 1), n_cond, t.shape[1]

    def _couches(self, h, pos, masque, K, V, p):
        """Un passage dans le modèle. K, V : mémoire déjà allouée ; p : première place à remplir. Rend aussi les trois attentions suivies."""
        B, n, _ = h.shape; tf = self.t3.tfmr; cs = tf.rotary_emb(h, pos); suivies = {}
        for j, c in enumerate(tf.layers):
            a = c.self_attn; x = c.input_layernorm(h).to(self.dt)
            q, k, v = (f(x).view(B, n, -1, a.head_dim).transpose(1, 2) for f in (a.q_proj, a.k_proj, a.v_proj))
            q, k = apply_rotary_pos_emb(q.float(), k.float(), *cs); q = q.to(self.dt)
            K[j][:, :, p:p + n] = k.to(self.dt); V[j][:, :, p:p + n] = v
            KK, VV = K[j][:, :, :p + n], V[j][:, :, :p + n]
            for i, (cj, tete) in enumerate(LLAMA_ALIGNED_HEADS):
                if cj == j:
                    s = q[0::2, tete].float() @ KK[0::2, tete].float().transpose(-1, -2) * a.scaling
                    suivies[i] = torch.softmax(s + masque[0::2, 0], -1)
            o = F.scaled_dot_product_attention(q, KK, VV, attn_mask=masque.to(self.dt))
            h = h + a.o_proj(o.transpose(1, 2).reshape(B, n, -1)).float()
            h = h + self._mlp(c, h)
        return self.t3.speech_head(tf.norm(h[:, -1:]))[:, -1], [suivies[i] for i in range(3)]

    def _mlp(self, c, h):
        return c.mlp(c.post_attention_layernorm(h).to(self.dt)).float()

    @torch.inference_mode()
    def jetons(self, demandes, temperature=0.8, penalite=2.0, min_p=0.05):
        """demandes : [{dit, conds, cfg, graine}]. Rend pour chacune ses jetons de parole, ou None si elle ne s'est pas arrêtée."""
        t3 = self.t3; E = [self._entree(d) for d in demandes]; n = len(E); L = max(e.shape[1] for e, _, _ in E)
        # Assez de place pour une diction très lente ; au-delà, la prise est ratée de toute façon.
        maxi = [min(1000, 150 + 5 * s) for _, _, s in E]; C = L + max(maxi) + 1
        marge = torch.tensor([L - e.shape[1] for e, _, _ in E])
        h = torch.cat([F.pad(e, (0, 0, L - e.shape[1], 0)) for e, _, _ in E])   # aligné à droite
        m2 = marge.repeat_interleave(2)
        moins = -1e4; vide = torch.arange(C)[None] < m2[:, None]                # places vides avant une phrase plus courte
        passe = torch.triu(torch.ones(L, L, dtype=torch.bool), 1)[None] | (vide[:, None, :L] & ~torch.eye(L, dtype=torch.bool)[None])
        cfgm = t3.cfg; tete = cfgm.head_dim or cfgm.hidden_size // cfgm.num_attention_heads
        K, V = ([torch.zeros(2 * n, cfgm.num_key_value_heads, C, tete, dtype=self.dt) for _ in t3.tfmr.layers] for _ in 'kv')
        pos = (torch.arange(L)[None] - m2[:, None]).clamp(min=0)
        log, att = self._couches(h, pos, passe[:, None].float() * moins, K, V, 0)
        proc, minp = RepetitionPenaltyLogitsProcessor(penalty=float(penalite)), MinPLogitsWarper(min_p=min_p)
        suivi = [Suivi(None, None, text_tokens_slice=(c, c + s), eos_idx=t3.hp.stop_speech_token) for _, c, s in E]
        ids = [torch.tensor([[t3.hp.start_speech_token]]) for _ in E]; des = [torch.Generator().manual_seed(d['graine']) for d in demandes]
        vivants = list(range(n)); sortie = [None] * n
        for pas in range(max(maxi)):
            suite, garde = [], []
            for r, i in enumerate(vivants):
                c, u = log[2 * r:2 * r + 1], log[2 * r + 1:2 * r + 2]; l = c + demandes[i]['cfg'] * (c - u)
                suivi[i].last_aligned_attns = [a[r][int(marge[i]) if pas == 0 else 0:, int(marge[i]):] for a in att]
                l = suivi[i].step(l, next_token=ids[i][0, -1].item())
                p = torch.softmax(minp(ids[i], proc(ids[i], l) / temperature), -1)
                j = torch.multinomial(p, 1, generator=des[i]); ids[i] = torch.cat([ids[i], j], 1)
                if j.item() == t3.hp.stop_speech_token: sortie[i] = ids[i][0, 1:]
                elif pas + 1 < maxi[i]: suite.append(j); garde.append(r)
            if not garde: break
            if len(garde) < len(vivants):   # une phrase finie quitte le lot : les autres vont plus vite
                g = torch.tensor([x for r in garde for x in (2 * r, 2 * r + 1)]); q = L + pas
                for M in (K, V):
                    for j in range(len(M)):
                        N = torch.zeros(len(g), *M[j].shape[1:], dtype=self.dt); N[:, :, :q] = M[j][g, :, :q]; M[j] = N
                m2 = m2[g]; vide = vide[g]; vivants = [vivants[r] for r in garde]
            e = t3.speech_emb(torch.cat(suite).repeat_interleave(2, 0)) + t3.speech_pos_emb.get_fixed_embedding(pas + 1)
            log, att = self._couches(e, (L + pas - m2)[:, None], vide[:, None, None, :L + pas + 1].float() * moins, K, V, L + pas)
        return sortie

    # --- les jetons deviennent un son, dans le timbre du personnage ---
    @torch.inference_mode()
    def son(self, jetons, conds, graine):
        tts = self.tts; self.local.des = torch.Generator().manual_seed(graine)
        w, _ = tts.s3gen.inference(speech_tokens=drop_invalid_tokens(jetons), ref_dict=conds.gen)
        return torch.from_numpy(tts.watermarker.apply_watermark(w.squeeze(0).numpy(), sample_rate=tts.sr)).unsqueeze(0)

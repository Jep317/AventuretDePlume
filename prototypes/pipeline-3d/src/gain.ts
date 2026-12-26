// Ce que l'enfant vient de gagner, montré en grand : un timbre (src/album.ts), un souvenir (src/passages.ts). Le mot de Plume
// d'abord, puis, à la même place (jamais deux phrases à lire à la fois), ce qu'il faut toucher pour continuer.
import { CONTINUER } from './annexes.textes'
import { bouton, element, ouvrirPanneau, type Dire } from './panneau'

interface Gain { titre: string; dessin: string; nom: string; replique: { qui: string; texte: string }; dire: Dire }
/** Rendu quand l'enfant touche « Continuer », possible dès le début. */
export function montrerGain(g: Gain): Promise<void> {
  return new Promise((fini) => {
    const p = ouvrirPanneau({ titre: g.titre, classe: 'gagne', dire: g.dire })
    const img = element('div')
    img.innerHTML = g.dessin
    p.corps.append(img, element('p', 'annexe-titre', g.nom), bouton('Continuer ▶', () => { p.fermer(); fini() }, 'vert'))
    void (async () => {
      for (const r of [g.replique, CONTINUER]) {
        if (!p.boite.isConnected) return
        p.note(r.texte)
        await p.dire([r.qui, r.texte])
      }
    })()
  })
}

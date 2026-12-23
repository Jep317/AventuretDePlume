// La gazette de Margot (lot CR4 ; textes des fiches) : une page de journal lue de près, puis une question en images.
//   - `lireGazette` : l'enfant lit (la voix ne lit pas, sauf « Lire avec Plume ») ; tenu à « J'ai lu » ;
//   - `choisirImage` : la question que Plume vient de poser, trois images à toucher ; rend l'id touché. C'est le MOTEUR qui
//     juge ; pour une autre image que la bonne, la page redonne la gazette à lire, sans rien désigner.
import { bouton, element, ouvrirPanneau } from './panneau'

export function lireGazette(o: { texte: string; titre?: string; lireAvec: (texte: string) => void; taire: () => void }): Promise<void> {
  return new Promise((ok) => {
    const p = ouvrirPanneau({ titre: o.titre ?? 'La gazette de Margot', classe: 'gazette' })
    const page = element('p', 'gazette-texte', o.texte.replace(/ ([!?:;»])/g, '\u00a0$1')), b = element('div', 'annexe-boutons')
    b.append(bouton('Lire avec Plume', () => { o.taire(); o.lireAvec(o.texte) }), bouton('J’ai lu', () => { o.taire(); p.fermer(); ok() }, 'vert'))
    p.corps.append(page, b)
  })
}

export function choisirImage(o: { question: string; images: { id: string; nom: string; url: string }[]; reentendre: () => void }): Promise<string> {
  return new Promise((ok) => {
    const p = ouvrirPanneau({ titre: o.question, classe: 'question-images', reentendre: o.reentendre })
    const rang = element('div', 'cartes')
    for (const i of o.images) {
      const b = bouton('', () => { p.fermer(); ok(i.id) }, 'carte-image')
      b.dataset.image = i.id
      b.setAttribute('aria-label', i.nom)
      b.style.backgroundImage = `url("${i.url}")`
      rang.append(b)
    }
    p.corps.append(rang)
  })
}

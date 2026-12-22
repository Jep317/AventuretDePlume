// Choisir un mot PAR SON IMAGE, puis l'écrire (commun au jardin des mots, aux rêves de Lucien et au bateau de papier, lot
// JA5) : trois objets de la petite collection (src/mots-objets.ts), on en touche un ; « D'autres images » en montre trois
// autres. Le mot n'est jamais écrit ni dit avant que l'enfant ait choisi : c'est à lui de le retrouver (src/ecrire.ts).
import type { Outcome } from '../../../src/engine/types'
import { ecrireMot } from './ecrire'
import { images, type Genre, type MotObjet } from './mots-objets'
import { bouton, element, ouvrirPanneau, type Dire } from './panneau'

/** Trois mots de la liste, à partir d'un rang (« D'autres images » avance de trois ; la liste tourne). */
export const troisDe = (liste: readonly MotObjet[], rang: number): MotObjet[] => [0, 1, 2].map((i) => liste[(rang + i) % liste.length])
/** Range d'abord ce qui n'a pas encore servi, sans changer l'ordre. */
export const neufsDabord = (liste: readonly MotObjet[], faits: readonly string[]): MotObjet[] => [...liste.filter((m) => !faits.includes(m)), ...liste.filter((m) => faits.includes(m))]

export function choisirMotImage(o: { titre: string; mots: readonly MotObjet[]; genre?: Genre; dire: Dire; reentendre: () => void }): Promise<MotObjet | null> {
  let rang = 0
  return new Promise((rendre) => {
    const finir = (m: MotObjet | null) => { p.fermer(); rendre(m) }
    const p = ouvrirPanneau({ titre: o.titre, classe: 'question-images mots-images', dire: o.dire, arreter: () => finir(null), reentendre: o.reentendre })
    const cartes = element('div', 'cartes'), pied = element('div', 'annexe-boutons')
    function peindre(): void {
      const trois = troisDe(o.mots, rang), url = images(trois, o.genre)
      cartes.replaceChildren(...trois.map((m, i) => {
        const b = bouton('', () => finir(m), 'carte-image')
        b.dataset.mot = m
        b.setAttribute('aria-label', `Image ${i + 1}`)
        b.style.backgroundImage = `url("${url[i]}")`
        return b
      }))
    }
    peindre()
    pied.append(bouton('🔄 D’autres images', () => { rang = (rang + 3) % o.mots.length; peindre() }))
    p.corps.append(cartes, pied)
  })
}

export interface Ecrit { mot: MotObjet; reussi: Outcome }
/** L'image, puis le mot. Arrêter l'écriture ramène aux images ; arrêter les images arrête tout (null). */
export async function choisirPuisEcrire(o: { titre: string; ecrire: string; qui: string; mots: readonly MotObjet[]; genre?: Genre; dire: Dire; reentendre: () => void }): Promise<Ecrit | null> {
  for (;;) {
    const mot = await choisirMotImage(o)
    if (!mot) return null
    const reussi = await ecrireMot({ mot, qui: o.qui, dire: o.dire, titre: o.ecrire })
    if (reussi) return { mot, reussi }
  }
}

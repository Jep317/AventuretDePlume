// Les titres des trois cases du tableau d'enquête, posés sur l'image : un titre court (« Comment ? ») et, dessous, la petite
// phrase qui dit de quoi l'on parle (« Comment elles arrivent jusqu'à nous ? »). Commun à la poste du matin (src/enquete.ts)
// et à l'enquête (src/poste-mystere.ts). Les mots viennent du moteur (QUESTIONS, SOUS_QUESTIONS).
import { Vector3, type Camera } from 'three'
import { QUESTIONS, SOUS_QUESTIONS } from '../../../src/adventure/histoire/montagne'
import { CASES, type Case } from './papiers-enquete'
import { aLEcran } from './pilote'
import type { Objet } from './tableau'
import './titres-tableau.css'

const ENTRE = 6

export class TitresDuTableau {
  private readonly boutons = {} as Record<Case, HTMLButtonElement>

  /** `boite` : l'élément `#titres` de la page ; `toucher` : la case dont l'enfant touche le titre. */
  constructor(private readonly boite: HTMLElement, private readonly tableau: Objet, toucher: (c: Case) => void) {
    for (const c of CASES) {
      const b = document.createElement('button'), titre = document.createElement('b'), sous = document.createElement('span')
      b.type = 'button'
      b.dataset.touche = `piste.${c}`
      titre.textContent = QUESTIONS[c]
      sous.textContent = SOUS_QUESTIONS[c]
      b.append(titre, sous)
      b.onclick = () => toucher(c)
      boite.append(b)
      this.boutons[c] = b
    }
  }

  /** Le tableau se construit : seuls ces titres-là sont écrits (tous, sauf demande). */
  ecrits(cases: readonly Case[]): void { for (const c of CASES) this.boutons[c].hidden = !cases.includes(c) }
  cacher(): void { this.boite.hidden = true }

  /** Au-dessus de sa case, aussi large qu'elle ; le bas du titre ne descend pas sur les papiers plus qu'il ne faut. */
  montrer(camera: Camera, canvas: HTMLCanvasElement): void {
    this.boite.hidden = false
    const ici = (nom: string): [number, number] => {
      const [x, y] = aLEcran(this.tableau.racine.localToWorld(new Vector3(...this.tableau.fiche.etiquettes!.find((t) => t.nom === nom)!.centre)), camera, canvas)
      return [x, y]
    }
    const x = CASES.map((c) => ici(`enquete.${c}`)), large = Math.min(x[1][0] - x[0][0], x[2][0] - x[1][0]) - ENTRE
    CASES.forEach((c, i) => {
      const b = this.boutons[c]
      b.style.width = `${Math.floor(large)}px`
      b.style.left = `${x[i][0]}px`
      b.style.top = `${Math.max(4, x[i][1] - 34)}px`
    })
  }

  /** Tant que les trois questions sont à l'écran, la bulle tient à leur gauche : large, elle les couvrait (Jérémie, 25/12).
   *  `page` : celle qui porte la bulle (la page du moteur, quand le tableau est dans un cadre). `--place-bulle` : bulle.css. */
  rangerLaBulle(page: Document = document): void {
    const haut = page.querySelector<HTMLElement>('#tri-haut')
    if (!haut) return
    const place = this.boite.hidden || this.boutons.qui.hidden ? 0 : Math.floor(this.boutons.qui.getBoundingClientRect().left - haut.getBoundingClientRect().left - 10)
    const voulu = place > 0 ? `${place}px` : ''
    if (haut.style.getPropertyValue('--place-bulle') === voulu) return
    if (voulu) haut.style.setProperty('--place-bulle', voulu)
    else haut.style.removeProperty('--place-bulle')
  }
}

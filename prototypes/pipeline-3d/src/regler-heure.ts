// Régler une pancarte à l'heure qu'on vient de lire (chef de halte, heure du bain ; né à la pancarte du bateau, src/bateau.ts,
// que juge le moteur). L'écrit reste à côté du cadran ; le grand bouton bat dès que l'heure a changé, juste ou non.
// La leçon du bateau tient toujours : la pancarte ANNONCE une heure, elle ne fait pas passer le temps.
import type { PerspectiveCamera } from 'three'
import type { Aiguilles } from './aiguilles'
import type { PageAnnexe, Replique } from './annexe-page'
import { vueDePres } from './lire'
import { COMMENT, FAIT, GRANDE_POSEE, METHODE } from './regler-heure.textes'
import { DELAIS, relancer } from './relance'

export interface OptionsHeure {
  A: Aiguilles
  /** L'heure à annoncer, en minutes sur 12 h. */
  cible: number
  /** Ce que l'enfant lit. */
  ecrit: string
  consigne: Replique
  /** Quelqu'un voit que l'heure n'est pas celle de l'écrit (une scène, une réplique). */
  autre: (essai: number) => Promise<void>
}
export const minutes = (h: number, m = 0): number => (h % 12) * 60 + m

export async function reglerLHeure(P: PageAnnexe, o: OptionsHeure): Promise<void> {
  const { L } = P, { R } = P.o, canvas = R.renderer.domElement
  const b = document.createElement('button')
  b.id = 'heure-mise'
  b.textContent = FAIT
  document.body.append(b)
  document.body.classList.add('regle-l-heure')
  P.cadran = o.A.horloge
  P.voix.libre(P.dire(o.consigne, true))
  try {
    for (let essai = 1; ; essai++) {
      const depart = o.A.minutes
      b.disabled = true
      b.hidden = false
      b.classList.remove('bat')
      P.tenirEcrit(o.ecrit)
      await L.voir(vueDePres(o.A.horloge, 'pancarte', R.camera as PerspectiveCamera, 1.35), 1.3)
      const lacher = o.A.saisir(canvas, R.camera as PerspectiveCamera, R.orbit)
      o.A.quandTourne = (m, fini) => { if (fini) { b.disabled = m === depart; b.classList.toggle('bat', m !== depart) } }
      const regle = new Promise<void>((ok) => (b.onclick = () => ok()))
      relancer(regle, [{ apres: DELAIS[0], dire: () => P.dire(COMMENT, true) }, { apres: DELAIS[1], dire: () => P.dire(METHODE, true) }], () => !!P.L.parle)
      await regle
      lacher()
      o.A.quandTourne = null
      P.voix.couper()
      b.hidden = true
      const juste = o.A.minutes === o.cible
      P.noter(`heure annoncée : ${o.A.valeur()} ${juste ? '(juste)' : '(autre)'}`)
      if (juste) return
      P.tenirEcrit(null)
      await o.autre(essai)
      if (essai === 1) continue
      if (essai === 2) { P.voix.libre(P.dire(METHODE, true)); continue }
      // Trois fois : Plume pose la grande aiguille, et laisse la petite une heure à côté ; le dernier geste reste à l'enfant.
      o.A.regler(o.cible + (essai % 2 ? 60 : -60) * 2)
      P.voix.libre(P.dire(GRANDE_POSEE, true))
    }
  } finally {
    b.remove()
    P.cadran = null
    P.tenirEcrit(null)
    document.body.classList.remove('regle-l-heure')
  }
}

// Les pages qui tiennent un chapitre et montrent ses lieux dans des cadres (nuit, montagne, descente, préparatifs, horloge) : leur écran
// noir, leur barre d'essai, leur départ, l'avancée de leurs sons. Leur HTML porte les mêmes identifiants.
import type { SonDesLieux } from './ambiance-lieux'
import { attendreLieu, patienter, plusAttendre } from './attente'
import { depart as departDonne, ENCHAINE } from './enchaine'
import { $, brancherPleinEcran, params } from './page'
import type { Voix } from './voix'

/** Où revenir quand on quitte : l'île de Plume. */
const MAISON = params.get('maison') ?? 'index.html'

// Un début de chapitre montre toujours le lieu (`noir(titre, image)`) : jamais un titre sur du noir.
/** Montre ou lève l'écran noir. */
export function rideau(baisse: boolean): void { $('#carte').hidden = !baisse }
/** L'écran noir, son titre, et l'image d'attente du lieu qui se charge. */
export function noir(titre: string | null, image: string | null = null): void {
  rideau(true)
  if (image) attendreLieu($('#carte'), image)
  else plusAttendre($('#carte'))
  titrer(titre)
}
/** Ce qui s'écrit sur l'écran noir : le titre seul, ni bouton ni récit. */
export function titrer(titre: string | null): void {
  $('.titre').textContent = titre ?? ''
  $('.titre').hidden = !titre
  $('#aller').hidden = true
  $('#recit-noir').textContent = ''
}

/** Les boutons de la barre : recommencer, rentrer, plein écran. */
export function brancherBarre(): void {
  $('#rejouer').onclick = () => location.reload()
  $('#ile').onclick = $('#maison').onclick = () => location.assign(MAISON)
  brancherPleinEcran()
}
type Reprise = Awaited<ReturnType<typeof departDonne>>
/** Le départ : le bouton de la page, ou, enchaînée (jouer.html), le toucher que l'enfant a déjà donné. */
export function attendreLeDepart(commencer: (reprise?: Reprise) => Promise<void>): void {
  $('#aller').onclick = () => void commencer()
  if (ENCHAINE) { $('#aller').hidden = true; void departDonne().then(commencer) }
  else patienter($('#carte'), false)      // le bouton attend l'enfant : plus rien ne charge
}

/** Fait avancer les sons du lieu et la voix, image par image. Sans voix (robot), la voix compte le temps par sa minuterie : on l'avance
 *  aussi quand la page est cachée. `vite` : elle le compte huit fois plus vite. */
export function animerSons(son: SonDesLieux, voix: Voix, vite: boolean): void {
  const pas = vite ? 8 : 1
  let avant = performance.now()
  const boucle = () => {
    const n = performance.now(), dt = Math.min(0.2, (n - avant) / 1000)
    avant = n
    son.image(dt)
    voix.image(dt * pas)
    requestAnimationFrame(boucle)
  }
  requestAnimationFrame(boucle)
  setInterval(() => { const n = performance.now(); if (n - avant > 150) { voix.image(((n - avant) / 1000) * pas); avant = n } }, 100)
}

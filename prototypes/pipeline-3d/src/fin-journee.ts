// La fin d'une journée de l'aventure (critique du jeu, lot CR4 ; Jérémie, 22/12 : « une belle récompense ») : un vrai
// moment, posé sur une image du jeu. Plume dit la journée (textes validés) → un coffre que l'enfant ouvre d'un toucher,
// les gemmes volent une à une dans la bourse → ce que la journée donne de particulier (la casquette de Barnabé) → le
// carnet de la fête s'ouvre, Plume rappelle ce qu'il faut, et ce qu'on a trouvé se range dans ses cases ; à chacune elle dit
// POURQUOI elle se remplit (Jérémie, 23/12 : « Pourquoi on a trouvé ça ? »), et le redit quand on touche la case.
//   await finDeJournee({ jour: 'nuit', etat, dire, vite, muet })
// À appeler par la page du moteur, à la fin de la journée et avant `signalerFin`. Les gemmes ne se donnent qu'une fois par
// partie (registre, `fin:<jour>`), dans la bourse d'ESSAI de l'aventure (src/annexes.ts) : jamais dans la sauvegarde du jeu.
import './fin-journee.css'
import { musiqueIci } from './ambiance'
import { annexes, type Trace } from './annexes'
import { CASES, desJoursDAvant, estTrouvaille, ranger, TROUVAILLES, trouvaillesDe, type Trouvaille } from './carnet'
import { ET_AUJOURDHUI, FIN_DE, GEMMES_POUR_TOI, LA_CASQUETTE, LE_CARNET, POURQUOI, type Journee } from './fin-journee.textes'
import type { Etat } from '../../../src/adventure/noyau/types'
import { selonLeHeros } from './attente'
import { HEROS } from './heros'
import { chapeauDuJeu, CASQUETTE_RECUE } from './vestiaire'
import { bouton, element } from './panneau'
import { GEMME } from './payer'
import { dessin, COFFRE } from './fin-journee.dessins'
import plumeTournee from './attente/fin-tournee.webp'
import sansTournee from './attente/mascottes/fin-tournee.webp'
import plumeNuit from './attente/fin-nuit.webp'
import sansNuit from './attente/mascottes/fin-nuit.webp'
import plumeLaHaut from './attente/fin-la-haut.webp'
import sansLaHaut from './attente/mascottes/fin-la-haut.webp'
import plumeHorloge from './attente/fin-horloge.webp'
import sansHorloge from './attente/mascottes/fin-horloge.webp'
import imageEnquete from './attente/souterrain.webp'
import imageCasquette from './attente/casquette.webp'

/** Combien de gemmes pour chaque journée (la première : la récompense `fin-du-prologue` des fiches). */
export const GEMMES_DE: Record<Journee, number> = { tournee: 10, nuit: 15, 'la-haut': 20, enquete: 25, horloge: 30 }
const imageTournee = selonLeHeros(plumeTournee, sansTournee)
const imageNuit = selonLeHeros(plumeNuit, sansNuit)
const imageLaHaut = selonLeHeros(plumeLaHaut, sansLaHaut)
const imageHorloge = selonLeHeros(plumeHorloge, sansHorloge)
const IMAGES: Record<Journee, string> = { tournee: imageTournee, nuit: imageNuit, 'la-haut': imageLaHaut, enquete: imageEnquete, horloge: imageHorloge }
const estCarnet = (t: Trace): t is Trouvaille[] => Array.isArray(t) && t.every(estTrouvaille)

export interface OptionsFin {
  jour: Journee
  /** La partie de la page : ce que la journée a fait trouver s'y lit (src/carnet.ts). */
  etat: Etat
  /** La voix de la page (sans sa bulle : ce qui est dit s'écrit ici). */
  dire: (qui: string, texte: string) => Promise<void> | void
  vite?: boolean
  muet?: boolean
}

export async function finDeJournee(o: OptionsFin): Promise<void> {
  const attendre = (s: number) => new Promise<void>((ok) => setTimeout(ok, s * 1000 * (o.vite ? 0.1 : 1)))
  const son = o.muet ? () => {} : note
  const ecran = element('div', 'fin-journee')
  ecran.dataset.jour = o.jour
  ecran.setAttribute('role', 'dialog')
  ecran.style.backgroundImage = `url("${IMAGES[o.jour]}")`
  const parole = element('p', 'fj-parole'), scene = element('div', 'fj-scene'), bourse = element('div', 'fj-bourse'), pied = element('div', 'fj-pied')
  const compte = element('b', '', String(annexes.gemmes()))
  bourse.innerHTML = GEMME
  bourse.append(compte)
  parole.setAttribute('aria-live', 'polite')
  ecran.append(bourse, parole, scene, pied)
  document.body.append(ecran)
  document.body.classList.add('annexe-ouverte')
  /** Plume le dit et c'est écrit ; `etape` : ce que le robot attend. */
  const dire = async (etape: string, r: { qui: string; texte: string }) => {
    ecran.dataset.etape = etape
    parole.textContent = r.texte
    await o.dire(r.qui, r.texte)
  }
  /** « Continuer ▶ » : tenu quand l'enfant l'a touché. */
  const continuer = () => new Promise<void>((ok) => {
    pied.replaceChildren(bouton('Continuer ▶', () => { pied.replaceChildren(); ok() }, 'fj-continuer'))
  })
  musiqueIci('musique-soir', 0.5)
  try {
    son(523, 0); son(659, 0.12); son(784, 0.24)
    await dire('journee', FIN_DE[o.jour])
    await attendre(0.4)
    const marque = `fin:${o.jour}`
    if (!annexes.vu(marque)) {
      await ouvrirLeCoffre(GEMMES_DE[o.jour], () => { annexes.gagner(GEMMES_DE[o.jour]); annexes.voir(marque) })
      await continuer()
    }
    if (o.jour === 'tournee') {
      // La casquette : notée comme reçue (le vestiaire du jeu l'y prend), avec le chapeau que Plume portait alors :
      // elle le remplace dans l'aventure, jusqu'à ce que l'enfant en choisisse un autre (src/vestiaire.ts).
      if (!annexes.vu(CASQUETTE_RECUE)) annexes.noter('chapeau', await chapeauDuJeu(HEROS))
      annexes.voir(CASQUETTE_RECUE)
      const c = element('img', 'fj-casquette')
      c.src = imageCasquette
      c.alt = ''
      scene.replaceChildren(rayons(), c)
      son(784, 0); son(1047, 0.14)
      await dire('casquette', LA_CASQUETTE)
      await continuer()
    }
    // Une journée qui ne met rien de neuf dans le carnet (l'horloge) ne l'ouvre pas : « Qu'est-ce qu'on a trouvé ? » n'aurait pas de réponse.
    if (trouvaillesDe(o.jour, o.etat).length) {
      await ouvrirLeCarnet()
      await continuer()
    }
    ecran.dataset.etape = 'finie'
    ecran.classList.add('part')
    await attendre(0.5)
  } finally {
    musiqueIci(null, 0, 2)
    ecran.remove()
    document.body.classList.remove('annexe-ouverte')
  }

  /** Le coffre s'ouvre au toucher (tout seul au bout d'un moment) ; les gemmes en sortent et vont à la bourse. */
  async function ouvrirLeCoffre(n: number, donner: () => void): Promise<void> {
    const avant = annexes.gemmes()
    const b = bouton('', () => {}, 'fj-coffre')
    b.innerHTML = COFFRE
    b.setAttribute('aria-label', 'Ouvre le coffre')
    scene.replaceChildren(rayons(), b)
    const touche = new Promise<void>((ok) => { b.onclick = () => ok(); void attendre(12).then(ok) })
    ecran.dataset.etape = 'coffre'
    await touche
    b.disabled = true
    b.classList.add('ouvert')
    donner()
    ;[523, 659, 784, 1047, 1319].forEach((f, i) => son(f, i * 0.08))
    const dit = dire('gemmes', GEMMES_POUR_TOI)
    await attendre(0.5)
    const de = b.getBoundingClientRect(), vers = bourse.getBoundingClientRect()
    await Promise.all(Array.from({ length: n }, async (_, i) => {
      await attendre(i * Math.min(0.16, 2 / n))
      const g = element('i', 'fj-gemme')
      g.innerHTML = GEMME
      const x0 = de.left + de.width / 2, y0 = de.top + de.height * 0.35
      const x1 = vers.left + vers.height / 2, y1 = vers.top + vers.height / 2
      const ecart = ((i * 0.618) % 1 - 0.5) * innerWidth * 0.5, haut = innerHeight * (0.12 + ((i * 0.37) % 1) * 0.2)
      ecran.append(g)
      await g.animate([
        { transform: `translate(${x0}px, ${y0}px) scale(0.3)`, easing: 'cubic-bezier(0.1, 0.7, 0.4, 1)' },
        { transform: `translate(${x0 + ecart}px, ${haut}px) scale(1.25) rotate(${ecart > 0 ? 40 : -40}deg)`, offset: 0.45, easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)' },
        { transform: `translate(${x1}px, ${y1}px) scale(0.6)` },
      ], { duration: 1500 * (o.vite ? 0.1 : 1), fill: 'both' }).finished.catch(() => {})
      g.remove()
      compte.textContent = String(Math.min(avant + n, Number(compte.textContent) + 1))
      son(880 + (i % 5) * 110, 0)
      bourse.classList.remove('gagne')
      void bourse.offsetWidth
      bourse.classList.add('gagne')
    }))
    compte.textContent = String(annexes.gemmes())
    const plus = element('p', 'fj-plus')
    plus.innerHTML = `+ ${n} ${GEMME}`
    b.after(plus)
    await dit
  }

  /** Le carnet : ce qui y était déjà est là ; ce qu'on a trouvé aujourd'hui s'y pose, case après case, et Plume dit pourquoi. */
  async function ouvrirLeCarnet(): Promise<void> {
    const neuves = trouvaillesDe(o.jour, o.etat)
    const tout = ranger([...desJoursDAvant(o.jour, annexes.trace('carnet', estCarnet) ?? []), ...neuves])
    annexes.noter('carnet', tout)
    const carnet = element('div', 'fj-carnet')
    const cases = CASES.map((c) => {
      const k = bouton('', () => void redire(c.id), 'fj-case')
      k.disabled = true
      k.dataset.case = c.id
      const place = element('div', 'fj-place')
      k.append(place, element('p', '', c.nom))
      const poser = () => {
        const ici = tout.filter((t) => TROUVAILLES[t].case === c.id && (posees.has(t) || !neuves.includes(t)))
        place.innerHTML = dessin(c.id, ici)
        // Au crayon tant qu'on n'a qu'une piste.
        k.classList.toggle('piste', ici.length > 0 && ici.every((t) => 'piste' in TROUVAILLES[t]))
        k.classList.toggle('pleine', ici.some((t) => !('piste' in TROUVAILLES[t])))
      }
      return { id: c.id, k, poser }
    })
    const posees = new Set<Trouvaille>()
    /** L'enfant touche une case remplie : Plume redit pourquoi elle l'est (rien d'autre ne se touche pendant ce temps). */
    const redire = async (id: string) => {
      ouvrir(false)
      for (const t of tout.filter((x) => TROUVAILLES[x].case === id)) await dire('carnet-rempli', POURQUOI[t])
      ouvrir(true)
    }
    const ouvrir = (oui: boolean) => { for (const c of cases) c.k.disabled = !oui || !tout.some((t) => TROUVAILLES[t].case === c.id) }
    for (const c of cases) c.poser()
    carnet.append(...cases.map((c) => c.k))
    scene.replaceChildren(carnet)
    son(392, 0)
    await dire('carnet', LE_CARNET)
    await dire('carnet', ET_AUJOURDHUI)
    for (const c of cases) {
      const l = tout.filter((t) => neuves.includes(t) && TROUVAILLES[t].case === c.id)
      if (!l.length) continue
      for (const t of l) posees.add(t)
      c.poser()
      c.k.classList.add('neuve')
      son(659, 0); son(988, 0.1)
      // Écrit au moins un instant, même quand l'enfant passe la voix.
      for (const t of l) await Promise.all([dire('carnet', POURQUOI[t]), attendre(1.1)])
    }
    ouvrir(true)
    ecran.dataset.etape = 'carnet-rempli'
  }
}

/** Une nouvelle partie commence : ses journées se récompensent de nouveau, son carnet est vide. */
export function oublierLesJournees(): void {
  annexes.oublier('fin:')
  annexes.effacer('carnet')
}

const rayons = () => element('div', 'fj-rayons')

let sons: AudioContext | null = null
/** Une petite note de clochette (sans fichier). */
function note(f: number, dans: number): void {
  try {
    sons ??= new AudioContext()
    const t = sons.currentTime + dans, o = sons.createOscillator(), g = sons.createGain()
    o.type = 'sine'
    o.frequency.value = f
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.07, t + 0.015)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35)
    o.connect(g).connect(sons.destination)
    o.start(t)
    o.stop(t + 0.4)
  } catch { /* pas de son ici : l'image suffit */ }
}

// La fin d'une journée de l'aventure (critique du jeu, lot CR4 ; Jérémie, 22/12 : « une belle récompense ») : un vrai
// moment, posé sur une image du jeu. Plume dit la journée (textes validés) → un coffre que l'enfant ouvre d'un toucher,
// les gemmes volent une à une dans la bourse → ce que la journée donne de particulier (la casquette de Barnabé) → le
// carnet de la fête s'ouvre, Plume rappelle ce qu'il faut, et ce qu'on a trouvé se range dans ses cases ; à chacune elle dit
// POURQUOI elle se remplit (Jérémie, 23/12 : « Pourquoi on a trouvé ça ? »), et le redit quand on touche la case.
//   await finDeJournee({ jour: 'nuit', etat, dire, vite, muet })
// À appeler par la page du moteur, à la fin de la journée et avant `signalerFin`. Les gemmes ne se donnent qu'une fois par
// partie (registre, `fin:<jour>`), dans la bourse du jeu (src/annexes.ts).
import './fin-journee.css'
import { musiqueIci } from './ambiance'
import { annexes, type Trace } from './annexes'
import { CASES, desJoursDAvant, estTrouvaille, ranger, TROUVAILLES, trouvaillesDe, type Trouvaille } from './carnet'
import { DE_L_AUTRE_COTE, DEUX_LETTRES, ET_AUJOURDHUI, FIN_DE, GEMMES_POUR_TOI, LA_CASQUETTE, LE_CARNET, POURQUOI, type Journee, type Passage } from './fin-journee.textes'
import type { Etat } from '../../../src/adventure/noyau/types'
import { selonLeHeros } from './attente'
import { HEROS } from './heros'
import { chapeauDuJeu, CASQUETTE_RECUE } from './vestiaire'
import { bouton, element } from './panneau'
import { GEMME } from './payer'
import { insecable } from './etiquette'
import { note, ouvrirLeCoffre, rayons } from './coffre'
import { dessin } from './fin-journee.dessins'
import plumeTournee from './attente/fin-tournee.webp'
import sansTournee from './attente/mascottes/fin-tournee.webp'
import plumeNuit from './attente/fin-nuit.webp'
import sansNuit from './attente/mascottes/fin-nuit.webp'
import plumeLaHaut from './attente/fin-la-haut.webp'
import sansLaHaut from './attente/mascottes/fin-la-haut.webp'
import plumeHorloge from './attente/fin-horloge.webp'
import sansHorloge from './attente/mascottes/fin-horloge.webp'
import plumeHalte from './attente/halte.webp'
import sansHalte from './attente/mascottes/halte.webp'
import plumeTrain from './attente/rive-est.webp'
import sansTrain from './attente/mascottes/rive-est.webp'
import imageEnquete from './attente/souterrain.webp'
import imageCasquette from './attente/casquette.webp'

/** Combien de gemmes pour chaque journée (la première : la récompense `fin-du-prologue` des fiches ; doublé partout par Jérémie, 24/12). */
const GEMMES_DE: Record<Journee, number> = { tournee: 20, traversee: 20, nuit: 30, 'la-haut': 40, enquete: 50, horloge: 60 }
const imageTournee = selonLeHeros(plumeTournee, sansTournee)
const imageNuit = selonLeHeros(plumeNuit, sansNuit)
const imageLaHaut = selonLeHeros(plumeLaHaut, sansLaHaut)
const imageHorloge = selonLeHeros(plumeHorloge, sansHorloge)
const imageHalte = selonLeHeros(plumeHalte, sansHalte)
const imageTrain = selonLeHeros(plumeTrain, sansTrain)     // la halte, le petit train au butoir (il ne roule qu'avec le pont d'Augustin)
const IMAGES: Record<Journee, string> = { tournee: imageTournee, traversee: imageHalte, nuit: imageNuit, 'la-haut': imageLaHaut, enquete: imageEnquete, horloge: imageHorloge }
const estCarnet = (t: Trace): t is Trouvaille[] => Array.isArray(t) && t.every(estTrouvaille)

type OptionsFin = ({ jour: Exclude<Journee, 'traversee'> } | { jour: 'traversee'; passage: Passage; train: boolean }) & {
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
  ecran.style.backgroundImage = `url("${o.jour === 'traversee' && o.train ? imageTrain : IMAGES[o.jour]}")`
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
    parole.textContent = insecable(r.texte)
    await o.dire(r.qui, r.texte)
  }
  /** « Continuer ▶ » : tenu quand l'enfant l'a touché. */
  const continuer = () => new Promise<void>((ok) => {
    pied.replaceChildren(bouton('Continuer ▶', () => { pied.replaceChildren(); ok() }, 'fj-continuer'))
  })
  musiqueIci('musique-soir', 0.5)
  try {
    son(523, 0); son(659, 0.12); son(784, 0.24)
    await dire('journee', o.jour === 'traversee' ? DE_L_AUTRE_COTE[o.passage] : FIN_DE[o.jour])
    await attendre(0.4)
    const marque = `fin:${o.jour}`
    if (!annexes.vu(marque)) {
      await ouvrirLeCoffre({ ecran, scene, bourse, compte, vite: o.vite, son, dire: () => dire('gemmes', GEMMES_POUR_TOI) }, GEMMES_DE[o.jour], () => { annexes.gagner(GEMMES_DE[o.jour]); annexes.voir(marque) })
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
    if (o.jour === 'traversee') {
      scene.replaceChildren()
      await dire('suite', DEUX_LETTRES)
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

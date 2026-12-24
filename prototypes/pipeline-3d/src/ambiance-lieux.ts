// Ce qu'on entend dans chaque lieu de l'aventure (22/12) : une seule table, d'après l'identifiant du lieu dans les
// fiches. Une page n'écrit qu'une ligne au montage et une dans sa boucle :
//   const son = new SonDesLieux({ muet, parle: () => !!voix.parle, lieu: () => ici, defi: () => … })
//   son.image(dt)
// Le lieu change : le fond glisse de l'un à l'autre. `lieu` peut finir par un moment (`village.poste@nuit`) ; sans ligne
// pour ce moment, c'est celle du lieu. Le soir ajoute un grillon dehors. `defi` : l'enfant lit ou écoute une consigne à
// compter (la cloche des grottes) : presque silence. Un jeu annexe ouvert, un écrit lu de près dans une page pilotée
// (nuit, montagne) comptent tout seuls.
// Les bruits d'un geste et les musiques des grands moments se demandent par `bruitIci` et `musiqueIci` (src/ambiance.ts).
import { Ambiance } from './ambiance'
import { annexes } from './annexes'

interface Semis { noms: string[]; chaque: [number, number]; volume?: number; dans?: number }
interface SonDuLieu { fond: Record<string, number>; semis?: Semis[]; dedans?: boolean }

const MOUETTES: Semis = { noms: ['mouette-1', 'mouette-2', 'mouette-3'], chaque: [10, 22], volume: 0.32, dans: 4 }
const MERLES: Semis = { noms: ['merle-1', 'merle-2', 'merle-3'], chaque: [9, 20], volume: 0.3, dans: 3 }
const MERLES_LOIN: Semis = { ...MERLES, chaque: [14, 30], volume: 0.16 }
const TROUPEAU: Semis[] = [
  { noms: ['sonnaille-1', 'sonnaille-2'], chaque: [5, 12], volume: 0.26, dans: 2 },
  { noms: ['mouton-1', 'mouton-2'], chaque: [16, 34], volume: 0.26, dans: 9 },
]
const TROUPEAU_LOIN: Semis = { ...TROUPEAU[0], chaque: [12, 26], volume: 0.1 }
const GOUTTES: Semis = { noms: ['goutte-1', 'goutte-2', 'goutte-3'], chaque: [3, 8], volume: 0.4, dans: 1.5 }
const CHOUETTE: Semis = { noms: ['chouette'], chaque: [18, 36], volume: 0.3, dans: 6 }

/** La chanson de Pépin est finie (jeu annexe 15) : de loin en loin, quelqu'un en fredonne l'air au village. */
const FREDONNE: Semis = { noms: ['chanson-fredonnee'], chaque: [45, 90], volume: 0.2, dans: 10 }
const ON_FREDONNE = ['village.place', 'village.rue-de-mirabou', 'village.boulangerie']
const chansonFinie = () => Array.isArray(annexes.lire().traces.chanson)

export const LIEUX_SONORES: Record<string, SonDuLieu> = {
  // Le village : la fontaine de la place, qu'on entend encore un peu dans la rue ; dedans, le coucou de la poste, le four.
  'village.poste': { fond: { pendule: 0.45 }, dedans: true },
  'village.place': { fond: { ruisseau: 0.4 }, semis: [MERLES] },
  'village.rue-de-mirabou': { fond: { ruisseau: 0.12, vent: 0.14 }, semis: [MERLES] },
  // La gare et sa tour (chapitre de l'horloge) : le grand air du quai ; dans la tour, le vent sous le toit.
  'village.gare': { fond: { vent: 0.2 }, semis: [MERLES] },
  'village.tour-de-l-horloge': { fond: { vent: 0.3 }, dedans: true },
  'village.boulangerie': { fond: { ruisseau: 0.12, feu: 0.35 }, semis: [MERLES_LOIN] },
  'village.dedans': { fond: { feu: 0.5 }, dedans: true },
  'village.theatre': { fond: { pendule: 0.12 }, dedans: true },
  'village.gare': { fond: { vent: 0.16, ruisseau: 0.1 }, semis: [MERLES_LOIN] },
  'village.tour-de-l-horloge': { fond: { pendule: 0.5 }, dedans: true },
  // Au jardin, sur le chemin du moulin (jeux annexes) : le petit ruisseau tout près.
  'village.jardin': { fond: { ruisseau: 0.55, vent: 0.1 }, semis: [MERLES] },
  'port.quai': { fond: { port: 0.6 }, semis: [MOUETTES] },
  'port.bout-du-quai': { fond: { port: 0.6 }, semis: [MOUETTES] },
  'port.ponton': { fond: { port: 0.6 }, semis: [MOUETTES] },
  // La rivière.
  'riviere.rive-ouest': { fond: { riviere: 0.5 }, semis: [MERLES_LOIN] },
  'riviere.hutte': { fond: { riviere: 0.42 }, semis: [MERLES_LOIN] },
  'riviere.berge-aux-saules': { fond: { riviere: 0.42 }, semis: [MERLES_LOIN] },
  'riviere.grenier': { fond: { riviere: 0.12, vent: 0.16 }, dedans: true },
  // La rive est, les grottes, la crique.
  'riviere.rive-est': { fond: { riviere: 0.2, vent: 0.26 }, semis: [MERLES, TROUPEAU_LOIN] },
  'foret.lisiere': { fond: { ruisseau: 0.12, vent: 0.22 }, semis: [MERLES] },
  'foret.plage-est': { fond: { mer: 0.55 }, semis: [MOUETTES] },
  'grottes.entree': { fond: { vent: 0.2, grotte: 0.5 }, semis: [{ ...GOUTTES, chaque: [7, 15], volume: 0.2 }] },
  'grottes.galerie': { fond: { grotte: 0.85 }, semis: [GOUTTES], dedans: true },
  // Sous la poste (chapitre du mystère) : la terre étouffe tout ; chez Mamie, un petit feu et une pendule.
  'village.sous-la-poste': { fond: { grotte: 0.35 }, semis: [{ ...GOUTTES, chaque: [9, 18], volume: 0.2 }], dedans: true },
  'grottes.terrier': { fond: { feu: 0.35, pendule: 0.2 }, dedans: true },
  // Là-haut.
  'foret.murmures': { fond: { ruisseau: 0.42, vent: 0.12 }, semis: [MERLES] },
  'foret.murmures@soir': { fond: { ruisseau: 0.42, vent: 0.12, grillon: 0.35 }, semis: [CHOUETTE] },
  'montagne.alpage': { fond: { vent: 0.5 }, semis: TROUPEAU },
  'montagne.observatoire': { fond: { vent: 0.55 }, semis: [TROUPEAU_LOIN] },
  // La fête (lot FM) : le brouillard étouffe tout ; au sommet, le grand air.
  'montagne.sentier': { fond: { vent: 0.3 }, semis: [TROUPEAU_LOIN] },
  'montagne.sommet': { fond: { vent: 0.5 } },
  'montagne.luge': { fond: { glisse: 0.55, vent: 0.35 } },
  'montagne.haut-de-la-luge': { fond: { vent: 0.45 } },
  // La nuit de tempête : la pluie et le vent, jamais plus forts qu'une voix ; le tonnerre suit l'éclair qu'on voit (meteo.ts).
  'village.poste@nuit': { fond: { pluie: 0.28, hurlement: 0.35, pendule: 0.3 } },
  'port.quai@nuit': { fond: { pluie: 0.5, hurlement: 0.45, mer: 0.6 } },
  'port.ponton@nuit': { fond: { pluie: 0.5, hurlement: 0.45, mer: 0.6 } },
  'village.boulangerie@nuit': { fond: { pluie: 0.55, hurlement: 0.45 } },
  'riviere.hutte@nuit': { fond: { crue: 0.55, pluie: 0.45, hurlement: 0.3 } },
}

/** Ce qu'on entend à `cle` (`lieu` ou `lieu@moment`) ; un lieu sans ligne : rien. */
export function sonDe(cle: string): SonDuLieu {
  const [lieu, moment] = cle.split('@')
  const s = LIEUX_SONORES[cle] ?? LIEUX_SONORES[lieu]
  if (!s) return { fond: {} }
  if (moment !== 'soir' || LIEUX_SONORES[cle] || s.dedans) return s
  // Le soir, les merles se taisent, un grillon chante.
  return { fond: { ...s.fond, grillon: 0.35 }, semis: s.semis?.filter((x) => !x.noms[0].startsWith('merle')) }
}

export interface OptionsSon {
  muet: boolean
  parle: () => boolean
  /** Où l'on est (`lieu` ou `lieu@moment`) ; '' : nulle part (un écran entre deux lieux). */
  lieu: () => string
  /** L'enfant lit, choisit un mot écrit ou écoute un son à compter. */
  defi?: () => boolean
}

export class SonDesLieux extends Ambiance {
  private ou: string | null = null
  private cadre: Window | null = null
  constructor(private readonly l: OptionsSon) { super(l) }

  override image(dt: number): void {
    const cle = this.l.lieu()
    if (cle !== this.ou) {
      this.ou = cle
      const lieu = sonDe(cle), s = ON_FREDONNE.includes(cle.split('@')[0]) && !cle.endsWith('@nuit') && chansonFinie() ? { ...lieu, semis: [...(lieu.semis ?? []), FREDONNE] } : lieu
      this.charger([...Object.keys(s.fond), ...(s.semis ?? []).flatMap((x) => x.noms)])
      this.fond(s.fond, 2.5)
      this.semer(s.semis ?? [])
    }
    this.calme(!!this.l.defi?.() || this.lit())
    super.image(dt)
  }

  /** Un jeu annexe est ouvert (pas l'écran de fin de journée), ou la page pilotée montre un écrit de près. */
  private lit(): boolean {
    if (document.body.classList.contains('annexe-ouverte') && !document.querySelector('.fin-journee')) return true
    const c = document.querySelector<HTMLIFrameElement>('#scene iframe:not(.dort)')
    if (!c) return false
    // Le toucher qui réveille le son arrive dans la page du lieu, pas dans celle du moteur.
    if (c.contentWindow && c.contentWindow !== this.cadre) {
      this.cadre = c.contentWindow
      for (const e of ['pointerdown', 'pointerup']) this.cadre.addEventListener(e, () => (window as { plumeSon?: () => void }).plumeSon?.(), true)
    }
    return !!c.contentDocument?.querySelector('#lecture-pres:not([hidden])')
  }
}

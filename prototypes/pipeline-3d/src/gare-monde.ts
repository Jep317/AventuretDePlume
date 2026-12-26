// La gare et la tour de l'horloge (lot HD1, chapitre de l'horloge détraquée) : ce qui bouge et ce qui s'écrit autour des
// objets du décor. Les pages de jeu (lots JH1 à JH3) le reprennent tel quel :
//   - `GrandeHorloge` : les deux cadrans de la tour (place et quai), n'importe où la tour est posée (rue, train), avec ses
//     trois états : `arretee` (11 h 30, elle ne bouge plus), `juste`, `lente` (dix minutes de retard) ;
//   - `monterGare` : la place de la gare (le guichet et son catalogue, la table d'Hector et son cadran d'essai, les trois
//     colis, la porte de la tour) ;
//   - `monterTour` : l'intérieur : l'escalier, le mécanisme (la roue qui manque, la porte, la manivelle, les poids, le
//     balancier), le grand cadran vu de derrière, la notice.
// Rien ici ne juge une réponse et rien n'est désigné : c'est le décor. Les objets du lot HD2 (roues, manivelle) s'accrochent
// par `roue` et `manivelle` : leurs cotes sont celles de atelier/objets/_gare.py (MODULE, CARRE, MANIVELLE).
import { CircleGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight, Vector3, type Object3D } from 'three'
import { Aiguilles } from './aiguilles'
import { orienter, type Decor } from './decor'
import { ecrire } from './lire'
import { Penombre } from './penombre'
import type { Rendu } from './rendu'
import type { Objet } from './tableau'

export type EtatHorloge = 'arretee' | 'juste' | 'lente'
/** L'heure où elle s'est arrêtée la nuit de la tempête, et son retard avec la roue de bois (minutes). */
export const ARRET = 11 * 60 + 30, RETARD = 10
/** Ce que l'horloge montre dans cet état, quand il est vraiment `heure` (minutes). */
export const affichee = (etat: EtatHorloge, heure: number) => (etat === 'arretee' ? ARRET : etat === 'lente' ? heure - RETARD : heure)

type Meubles = (id: string) => Objet

/** Les aiguilles d'un cadran, à midi : le décor peut les avoir posées à une heure (`lacet`), on repart de l'accroche. */
function aiguilles(M: Meubles, horloge: string, heures: string, minutes: string, cote = '', pas = 60): Aiguilles {
  for (const [id, a] of [[heures, `heures${cote}`], [minutes, `minutes${cote}`]]) orienter(M(id).racine.quaternion, M(horloge).fiche.accroches!.find((x) => x.nom === a)!)
  return new Aiguilles(M(horloge), M(heures), M(minutes), { pas })
}

export class GrandeHorloge {
  etat: EtatHorloge = 'arretee'
  private readonly cadrans: Aiguilles[]
  constructor(M: Meubles) {
    this.cadrans = [aiguilles(M, 'gare.tour', 'gare.heures', 'gare.minutes'), aiguilles(M, 'gare.tour', 'gare.heures.quai', 'gare.minutes.quai', '.quai')]
    this.regler('arretee')
  }
  /** `heure` : l'heure vraie, en minutes ; `duree` : les aiguilles tournent jusque-là (s), sinon d'un coup. */
  regler(etat: EtatHorloge, heure = 0, duree = 0): void {
    this.etat = etat
    for (const c of this.cadrans) if (duree) void c.tourner(affichee(etat, heure), duree); else c.regler(affichee(etat, heure))
  }
  image(t: number): void { for (const c of this.cadrans) c.image(t) }
}

export interface MondeGare {
  horloge: GrandeHorloge
  /** Le cadran d'essai de la table d'Hector (geste « tourner les aiguilles ») : la page appelle `saisir`. */
  essai: Aiguilles
  /** La porte de la tour : 0 fermée, 1 ouverte. */
  porte(k: number, net?: boolean): void
  /** Montre les colis arrivés par le train (sinon le quai est vide). */
  colis(oui: boolean): void
  image(t: number, dt: number): void
}

/** Textes acceptés par Jérémie (chapitre 2) ; « Colis » et « Guichet » sont proposés. */
export const COLIS = ['Roue de moulin', 'Roue d’horloge', 'Roue de vélo'], CATALOGUE = 'Roue d’horloge, douze dents : 12 gemmes. Le colis arrive par le train de 4 heures.'
export const NOTICE = 'Roue de douze dents.\n1. Pose la roue.\n2. Ferme la porte.\n3. Tourne la manivelle.'
const ENCRE = '#1E140C'

/** Le décor de la rue (la gare, la tour, le guichet, le quai) et scene/gare.decor.json, déjà montés et placés. */
export function monterGare(R: Rendu, M: Meubles): MondeGare {
  const imprime = { matiere: 'papier', ecriture: 'imprimerie', encre: ENCRE } as const
  ecrire(R.renderer, M('gare.guichet'), 'enseigne', 'Guichet', imprime, 1)
  ecrire(R.renderer, M('gare.quai-colis'), 'enseigne', 'Colis', imprime, 1)
  ecrire(R.renderer, M('gare.catalogue'), 'page', CATALOGUE, imprime, 6)
  COLIS.forEach((c, i) => ecrire(R.renderer, M(`colis.${i + 1}`), 'nom', c, imprime, 1, COLIS))
  const horloge = new GrandeHorloge(M), essai = aiguilles(M, 'gare.table', 'essai.heures', 'essai.minutes')
  essai.chiffres()
  const porte = battant(M('gare.tour.porte').racine, -1.75)
  return {
    horloge, essai, porte: porte.viser,
    colis: (oui) => { for (const i of [1, 2, 3]) M(`colis.${i}`).racine.visible = oui },
    image(t, dt) { horloge.image(t); essai.image(t); porte.image(dt) },
  }
}

/** Ce qui s'ouvre sur ses gonds (autour de y) : `ouvert` radians quand k = 1. */
function battant(o: Object3D, ouvert: number): { viser(k: number, net?: boolean): void; image(dt: number): void } {
  const q0 = o.quaternion.clone(), y = new Vector3(0, 1, 0), q = o.quaternion.clone()
  let k = 0, vise = 0
  const poser = () => o.quaternion.copy(q0).multiply(q.setFromAxisAngle(y, ouvert * k * k * (3 - 2 * k)))
  return {
    viser(v, net) { vise = v; if (net) { k = v; poser() } },
    image(dt) { if (k !== vise) { k += Math.sign(vise - k) * Math.min(Math.abs(vise - k), dt / 0.8); poser() } },
  }
}

// ─── L'intérieur de la tour ──────────────────────────────────────────────────────────────────────
/** L'escalier (atelier/objets/_gare.py, TROU, MARCHES) : de x à x, la première marche à z = 0,75, huit marches de 15 cm. */
const TROU = { x: [-1.62, -0.95], z: [-1.0, 0.75], marches: 8, h: 0.15 }
export function hauteurTour(x: number, z: number): number {
  if (x < TROU.x[0] || x > TROU.x[1] || z > TROU.z[1] || z < TROU.z[0]) return 0
  return -TROU.h * Math.min(TROU.marches, Math.floor(((TROU.z[1] - z) / (TROU.z[1] - TROU.z[0])) * TROU.marches) + 1)
}

/** Les dents des roues (atelier/objets/_gare.py : GRANDE, PIGNON). */
const DENTS = { axe: 12, grande: 24, pignon: 9 }

export interface MondeTour {
  groupe: Group
  entrer(oui: boolean): void
  regler(etat: EtatHorloge, heure?: number, duree?: number): void
  /** Remonté, il tourne : tic, tac (même si ses aiguilles ne sont pas encore à l'heure). */
  marche(oui: boolean): void
  /** Le petit cadran du mécanisme, qui mène les grandes aiguilles : l'enfant le règle (geste « tourner les aiguilles »). */
  cadran: Aiguilles
  /** Chaque battement du balancier. */
  tic: (() => void) | null
  /** La roue posée sur l'axe vide (un objet du lot HD2, à plat, son dos dessous) ; rien : l'axe reste vide. */
  roue(o: Object3D | null): void
  /** La manivelle posée sur son axe ; ce que l'enfant en tourne passe par `remonter`. */
  manivelle(o: Object3D | null): void
  /** La roue cassée, tombée par terre ; Boulon peut la redresser et la reposer (`absente`, puis `roue` avec le même objet). */
  vieilleRoue(e: 'tordue' | 'redressee' | 'absente'): void
  /** La porte du mécanisme : 0 fermée, 1 ouverte. */
  porte(k: number, net?: boolean): void
  /** Les poids : 0 tout en bas (arrêtée), 1 remontés. */
  remonter(k: number, net?: boolean): void
  image(t: number, dt: number): void
}

export function monterTour(R: Rendu, M: Meubles, decor: Decor[]): MondeTour {
  const groupe = new Group()
  groupe.name = 'village.tour-de-l-horloge'
  groupe.visible = false
  for (const d of decor) if (!d.sur) groupe.add(M(d.id!).racine)
  const meca = M('mecanisme'), chambre = M('chambre')
  const accroche = (o: Objet, nom: string) => o.fiche.accroches!.find((a) => a.nom === nom)!
  ecrire(R.renderer, M('notice'), 'notice', NOTICE, { matiere: 'papier', ecriture: 'imprimerie', encre: ENCRE }, 5)
  const cadran = aiguilles(M, 'mecanisme', 'heures', 'minutes')
  const porte = battant(M('grille').racine, -1.9)
  porte.viser(1, true)

  // ─── Le grand cadran, de derrière : le verre éclairé par le jour. Pas d'aiguilles : elles se liraient à l'envers ─
  const verre = new Group()
  verre.position.set(...accroche(chambre, 'verre').centre)
  verre.add(new Mesh(new CircleGeometry(0.5, 40), new MeshBasicMaterial({ color: '#F6E6BE' })))
  const moyeu = new Mesh(new CircleGeometry(0.05, 24), new MeshBasicMaterial({ color: '#4A3B2A' }))
  moyeu.position.z = 0.006
  verre.add(moyeu)
  chambre.racine.add(verre)

  // ─── Les roues : la grande et le pignon suivent celle de l'axe, leurs dents dans ses creux ─────────
  const axe = new Group(), y = new Vector3(0, 1, 0)
  axe.position.set(...accroche(meca, 'axe').centre)
  orienter(axe.quaternion, accroche(meca, 'axe'))
  meca.racine.add(axe)
  const droit = axe.quaternion.clone()
  const voisines = (['grande', 'pignon'] as const).map((n) => {
    const [x, h] = accroche(meca, n).centre
    return { o: M(n).racine, dents: DENTS[n], a: Math.atan2(h - axe.position.y, x - axe.position.x) }
  })
  /** `v` : l'angle de la roue de l'axe. La voisine présente un creux là où la roue présente une dent. */
  const engrener = (v: number) => {
    axe.quaternion.copy(droit); axe.rotateOnAxis(y, v)
    for (const { o, dents, a } of voisines) {
      const pas = ((v - a) * DENTS.axe) / (2 * Math.PI)
      o.quaternion.copy(droit); o.rotateOnAxis(y, a + Math.PI - ((pas + 0.5) * 2 * Math.PI) / dents)
    }
  }
  engrener(0)

  // ─── Le balancier, les poids et leurs cordes, la manivelle ───────────────────────────────────────
  const bal = M('balancier').racine
  const corde = new MeshStandardMaterial({ color: '#C9A86A', roughness: 0.9 })
  const poids = [1, 2].map((i) => {
    const o = M(`poids.${i}`).racine, c = new Mesh(new CylinderGeometry(0.008, 0.008, 1, 6).translate(0, -0.5, 0), corde)
    c.position.copy(o.position)
    meca.racine.add(c)
    return { o, c, haut: o.position.y, bas: i === 1 ? 0.98 : 0.8 }
  })
  const poserPoids = (k: number) => { for (const p of poids) { const d = 0.12 + (p.bas - 0.12) * (1 - k); p.o.position.y = p.haut - d; p.c.scale.y = d } }
  const prise = new Group()
  prise.position.set(...accroche(meca, 'manivelle').centre)
  meca.racine.add(prise)

  // ─── La lumière : le jour par le cadran, une lampe douce devant ; jamais noir ──────────────────────
  const jour = new PointLight('#FFE7B8', 4, 5, 1.4), lampe = new PointLight('#FFD9A0', 9, 7, 1.2)
  jour.position.set(0, 2.1, -0.8)
  lampe.position.set(0.3, 2.3, 1.5)
  groupe.add(jour, lampe)
  const penombre = new Penombre(R, { fond: '#1A130D', soleil: 0.25, reste: 0.75 })

  let etat: EtatHorloge = 'arretee', phase = 0, monte = 0, viseMonte = 0, posee = false, remonte = false
  poserPoids(0)
  const vieilleRoue = (e: 'tordue' | 'redressee' | 'absente') => { for (const k of ['tordue', 'redressee']) M(`vieille-roue.${k}`).racine.visible = k === e }
  vieilleRoue('tordue')
  const monde: MondeTour = {
    groupe, cadran, tic: null,
    marche(oui) { remonte = oui },
    entrer(oui) { groupe.visible = oui; penombre.mettre(oui) },
    regler(e, heure = 0, duree = 0) { etat = e; if (duree) void cadran.tourner(affichee(e, heure), duree); else cadran.regler(affichee(e, heure)) },
    roue(o) { axe.clear(); posee = !!o; if (o) { o.position.set(0, 0, 0); o.quaternion.identity(); axe.add(o) } },
    manivelle(o) { prise.clear(); if (o) { o.position.set(0, 0, 0); prise.add(o) } },
    vieilleRoue,
    porte: porte.viser,
    remonter(k, net) { viseMonte = k; if (net) { monte = k; poserPoids(k) } },
    image(t, dt) {
      cadran.image(t); porte.image(dt)
      if (monte !== viseMonte) { monte += Math.sign(viseMonte - monte) * Math.min(Math.abs(viseMonte - monte), dt / 2.5); poserPoids(monte) }
      // le balancier bat, les roues avancent d'un cran à chaque battement ; en retard : un peu plus lent
      const va = posee && (remonte || etat !== 'arretee')
      if (va) {
        const avant = Math.floor(phase)
        phase += dt * (etat === 'lente' ? 0.75 : 1)
        const cran = Math.floor(phase), k = Math.min(1, (phase - cran) / 0.25)
        engrener(-((cran + k * k * (3 - 2 * k)) * Math.PI) / 30)
        if (cran > avant) monde.tic?.()
      }
      bal.rotation.z = va ? 0.2 * Math.cos(phase * Math.PI) : 0
    },
  }
  return monde
}

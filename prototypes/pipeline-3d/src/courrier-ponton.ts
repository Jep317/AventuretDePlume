// Le ponton du port dans les journées de courrier (src/tournee.ts, `#courrier` ; petits mots d4-1, d7-1, d7p-3, m-7-1) : le
// vrai ponton du lot RP (littoral-monde.ts), la mer toujours haute, Ondine et Perle devant leur bateau amarré, l'horloge
// à aiguilles. Lu seulement quand on y va (vite.config.ts : ses modèles ne sont pas annoncés avec la page).
//   - `danser`  : le bateau danse sur les vagues (d4-1) ;  `tirer` : une rafale, il tire sur sa corde, qui tient (d7p-3) ;
//   - `tour`    : la loutre et Plume à bord, le tour de la bouée, demi-tour, retour au ponton (m-7-1) ;
//   - l'horloge : `aiguilles` (geste commun aiguilles.ts) ; la page juge l'heure lue dans le petit mot (d7-1).
import { CatmullRomCurve3, Vector3 } from 'three'
import { Corde, poteauDe } from './corde'
import { ecrire } from './lire'
import { monterPonton, type MondePonton } from './littoral-monde'
import { EAU_HAUTE } from './littoral-relief'
import type { Personnage } from './personnage'
import type { Rendu } from './rendu'
import { Tenir } from './tenir'
import type { Ressources, Tableau } from './tableau'
import { octets } from './rendu'

const GLB = import.meta.glob(['../modele/{ondine,perle}/{ondine,perle}.glb', '../modele/objets/{bateau_loutres,village_arbre,hutte_sapin}.glb', '../modele/objets/{ponton,port}_*.glb', '../modele/objets/quai_{bitte,reverbere,casier_homard,tonneau,filet,bouee,seau_canne,banc,pot_fleurs,corde,barque,bouee_eau,voilier,phare,ilot,nuage,mouette_loin,bout,banc_capitaine}.glb', '../modele/objets/nature_{crabe,algues}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{ondine,perle}/{ondine,perle}.png', '../modele/objets/{bateau_loutres,village_arbre,hutte_sapin}.png', '../modele/objets/{ponton,port}_*.png', '../modele/objets/quai_{bitte,reverbere,casier_homard,tonneau,filet,bouee,seau_canne,banc,pot_fleurs,corde,barque,bouee_eau,voilier,phare,ilot,nuage,mouette_loin,bout,banc_capitaine}.png', '../modele/objets/nature_{crabe,algues}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{ondine,perle}/{ondine,perle}.json', '../modele/objets/{bateau_loutres,village_arbre,hutte_sapin}.json', '../modele/objets/{ponton,port}_*.json', '../modele/objets/quai_{bitte,reverbere,casier_homard,tonneau,filet,bouee,seau_canne,banc,pot_fleurs,corde,barque,bouee_eau,voilier,phare,ilot,nuage,mouette_loin,bout,banc_capitaine}.json', '../modele/objets/nature_{crabe,algues}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }

const lisse = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x) }
/** Le tour : tout droit le long du ponton, autour de la bouée, et retour vers le quai, à côté de sa place (x, z). */
const TOUR = new CatmullRomCurve3([[2.45, 1.18], [3.4, 1.42], [4.8, 1.6], [6.8, 1.45], [8.6, 1.9], [9.2, 3.2], [8.1, 4.6], [6.4, 4.5], [5.1, 3.6], [4.1, 2.75], [3.3, 2.45]].map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal')
/** La durée d'un bond du ponton au bateau (s). */
const BOND = 0.7
const HEURE: Record<string, number> = { matin: 11 * 60, 'apres-midi': 15 * 60, soir: 19 * 60 }

export class PontonDuCourrier {
  private corde: Corde
  private readonly p0: Vector3
  private readonly l0: number
  private bouge: { t: number; duree: number; force: number; tenir: () => void } | null = null
  private balade: { t: number; duree: number; tenir: () => void } | null = null
  /** Qui est à bord : sa place dans le repère du bateau, et son lacet par rapport à lui. */
  private aBord = new Map<Personnage, { ou: Vector3; lacet: number; de: Vector3; l0: number; u: number; barre: boolean; vers?: Vector3; tenir: () => void }>()
  private barre: Tenir | null = null
  /** Il y a du vent (d7p-3 en main) : le bateau remue plus, la corde se tend. */
  vent = 0

  static async monter(R: Rendu, enseigne: string): Promise<PontonDuCourrier> {
    const m = await monterPonton(R, res, (c) => PNG['../modele/' + c], { sansPlume: true, personnages: [{ id: 'ondine', modele: 'ondine', en: [1.9, 0.4], lacet: 0.35 }, { id: 'perle', modele: 'perle', en: [3.05, 0.4], lacet: -0.6 }] })
    // Pas d'heure de marée ici (la mer reste haute) : le panneau dit où l'on est.
    ecrire(R.renderer, m.panneau, 'tableau', enseigne, { matiere: 'papier', ecriture: 'imprimerie' }, 2)
    return new PontonDuCourrier(m)
  }
  private constructor(readonly monde: MondePonton) {
    const b = this.bateau
    this.p0 = b.racine.position.clone()
    this.l0 = b.racine.rotation.y
    this.corde = new Corde(() => b.priseMonde('amarre').centre.clone(), poteauDe(monde.T.meubles.get('bitte')!), { sol: 0, rouleau: [3.55, 0.2], eau: EAU_HAUTE })
    this.corde.noeud = { tours: 2, croise: 1, serre: 1 }
    monde.groupe.add(this.corde.mesh)
    monde.niveau = EAU_HAUTE
  }
  get bateau() { return this.monde.T.meubles.get('bateau')! }
  get aiguilles() { return this.monde.aiguilles }
  mettreHeure(moment: string): void { this.aiguilles.regler(HEURE[moment] ?? HEURE.matin) }

  danser(): Promise<void> { return this.secouer(3.2, 1) }
  tirer(): Promise<void> { return this.secouer(3.0, 0.55) }
  private secouer(duree: number, force: number): Promise<void> { return new Promise((tenir) => (this.bouge = { t: 0, duree, force, tenir })) }

  /** Monter à bord d'un petit bond, depuis les planches : à la barre (sa main la prend en arrivant), ou à l'avant. */
  embarquer(b: Personnage, ou: 'barre' | 'avant'): Promise<void> {
    const r = this.bateau.racine, pl = this.bateau.fiche.places!.barreur, [x, z, lacet] = ou === 'barre' ? [...pl.en, pl.lacet] : [0.74, 0.15, -1.0]
    return new Promise((tenir) => this.aBord.set(b, { ou: new Vector3(x, this.bateau.appui().hauteur, z).divideScalar(r.scale.x), lacet, de: b.racine.position.clone(), l0: b.racine.rotation.y, u: 0, barre: ou === 'barre', tenir }))
  }
  /** Redescendre sur les planches, en (x, z). */
  debarquer(b: Personnage, x: number, z: number): Promise<void> {
    const a = this.aBord.get(b)
    if (!a) return Promise.resolve()
    if (a.barre) this.barre = null
    return new Promise((tenir) => Object.assign(a, { vers: new Vector3(x, 0, z), de: b.racine.position.clone(), l0: b.racine.rotation.y, u: 0, tenir }))
  }
  estABord(b: Personnage): boolean { return this.aBord.has(b) }
  tour(duree = 13): Promise<void> { return new Promise((tenir) => (this.balade = { t: 0, duree, tenir })) }

  private suivre(dt: number): void {
    const r = this.bateau.racine
    r.updateMatrixWorld(true)
    for (const [b, a] of this.aBord) {
      const avant = a.u, k = lisse((a.u = Math.min(1, a.u + dt / BOND)))
      const la = a.vers ?? a.ou.clone().applyMatrix4(r.matrix)
      b.racine.position.lerpVectors(a.de, la, k)
      b.racine.position.y += 0.3 * Math.sin(Math.PI * k)
      const cap = a.vers ? a.l0 : r.rotation.y + a.lacet
      b.racine.rotation.y = a.l0 + Math.atan2(Math.sin(cap - a.l0), Math.cos(cap - a.l0)) * k
      b.racine.updateMatrixWorld(true)
      if (avant < 1 && a.u >= 1) {
        if (a.vers) this.aBord.delete(b)
        else if (a.barre) { const T = this.monde.T; this.barre = new Tenir({ ...T, def: { ...T.def, geste: { qui: b.id, fait: 'tenir', objet: 'bateau', main: 'L' } }, persos: T.persos, meubles: T.meubles } as unknown as Tableau) }
        a.tenir()
      }
    }
  }
  /** La main de la barreuse, une fois son corps en place (après `vivre`). */
  tenirLaBarre(): void { this.barre?.poserMain() }

  image(t: number, dt: number): void {
    const r = this.bateau.racine
    if (this.balade) {
      const b = this.balade
      b.t += dt
      const u = Math.min(1, b.t / b.duree)
      // Le tour (80 %), puis demi-tour sur place en glissant jusqu'au ponton.
      const k = lisse(u / 0.8), w = lisse((u - 0.76) / 0.24), p = TOUR.getPointAt(k), d = TOUR.getTangentAt(k)
      const cap = Math.atan2(-d.z, d.x), continu = cap > 0.6 ? cap - Math.PI * 2 : cap      // il tourne toujours du même côté
      r.position.x = p.x + (this.p0.x - p.x) * w
      r.position.z = p.z + (this.p0.z - p.z) * w * w
      r.rotation.y = this.l0 + lisse(u / 0.22) * continu * (1 - w) + w * (this.l0 - Math.PI * 2)
      if (u >= 1) { this.balade = null; r.position.x = this.p0.x; r.position.z = this.p0.z; r.rotation.y = this.l0; b.tenir() }
    }
    this.corde.mesh.visible = !this.balade
    this.monde.agite = this.vent
    this.monde.image(t)
    let f = 0.12 * this.vent
    if (this.bouge) {
      const b = this.bouge
      b.t += dt
      f += b.force * Math.sin(Math.PI * Math.min(1, b.t / b.duree))
      if (b.t >= b.duree) { this.bouge = null; b.tenir() }
    }
    r.rotation.z = 0.16 * f * Math.sin(t * 5) + (this.balade ? 0.05 * Math.sin(t * 2.2) : 0)
    r.position.y += 0.06 * f * Math.abs(Math.sin(t * 5))
    if (!this.balade) r.position.z = this.p0.z + 0.05 * f * (1 + Math.sin(t * 2.4))
    this.suivre(dt)
    this.corde.image(t, Math.min(1, this.vent + f))
  }
}

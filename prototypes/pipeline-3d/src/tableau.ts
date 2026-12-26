// Un tableau : des meubles, des objets, des personnages, montés à partir d'une description en
// intentions (scene/*.json). Aucune coordonnée de main n'y figure : on y dit qui se tient devant
// quoi, quel objet est posé sur quel meuble, qui porte quoi.
//
// Tout vient de l'atelier : chaque modèle arrive avec sa fiche (volumes de contrôle, prises,
// appuis), et c'est la fiche que lisent les gestes et le contrôle. Ce fichier ne dépend pas d'un
// écran : le contrôle sans navigateur monte le même tableau.
import { relireEnsemble, versionMonde } from './matrices'
import './heros-textes'   // toute page qui montre un tableau parle de la mascotte qui joue
import { solidesSous } from './solides'
import { Group, Matrix3, Matrix4, Mesh, Quaternion, Vector3 } from 'three'
import { chargeur } from './chargeur'
import { habillerEcharpe } from './echarpe'
import { habillerTrouvailles } from './trouves-objets'
import { remplacerArbre, varier } from './arbres'
import { modeleDe, sourceDe } from './heros'
import { Personnage, Piece, type Fiche, type FichePiece, type FicheVolume, type V3 } from './personnage'

export interface FicheObjet {
  id: string
  nom: string
  genre: 'objet'
  images: Record<string, string>
  volumes: FicheVolume[]
  prises: FichePrise[]
  appuis: { nom: string; hauteur: number; largeur: number; profondeur: number; centre: [number, number] }[]
  pose: { hauteur: number }
  /** Places vierges où le jeu écrit un texte (un nom sur une case), repère de l'objet. */
  etiquettes?: { nom: string; centre: [number, number, number]; largeur: number; hauteur: number; normale: [number, number, number]; haut?: [number, number, number] }[]
  /** Un décor (un lieu entier) : il reçoit les ombres sans en porter. */
  decor?: boolean
  /** Ce que le jeu peut repeindre (l'image « masque », src/peindre.ts) : la couleur d'origine de chaque rôle. */
  teintes?: Record<string, string>
  /** Une matière mouillée (la boue) : sa rugosité à l'écran, sinon celle de tous les objets. */
  luisant?: number
  /** Les places où un personnage se tient sur ce meuble (la barreuse du bateau) : repère du meuble. */
  places?: Record<string, { en: [number, number]; lacet: number; main?: 'L' | 'R'; assise?: number; y?: number }>
  /** Les parties qu'on touche pour agir (porte d'une façade, bras d'un poteau) : boîtes dans le repère de l'objet. */
  zones?: Record<string, { centre: [number, number, number]; demi: [number, number, number] }>
  /** Une chose qui se tourne à la main (src/tourner.ts) : son axe, à travers son origine, et la distance de la poignée. */
  tourne?: { axe: V3; rayon: number }
  /** Où un objet est accroché sur celui-ci sans geste (lettre du filet, drapeau d'une boîte) : repère du meuble ; dessus (+y) vers normale, haut (-z) vers haut. */
  accroches?: { nom: string; centre: [number, number, number]; normale: [number, number, number]; haut: [number, number, number] }[]
}

/** Comment une main prend un objet (déclaré par l'atelier, atelier/objets/*.py). Selon le genre :
 *  paume (rayon) ; pince (axe de serrage, épaisseur, profondeur, approche) ; fente (entrée, largeur, hauteur) ;
 *  poteau (axe, rayon, bas, haut : où une corde s'enroule, src/corde.ts). */
export interface FichePrise {
  nom: string
  genre: 'paume' | 'pince' | 'fente' | 'deux-mains' | 'porter' | 'place' | 'poteau'
  centre: V3
  /** porter : vers où regarde la paume qui passe sous l'objet (repère de l'objet). */
  normale?: V3
  /** place (un emplacement) : la direction de la longueur de la chose qu'on y pose (repère du meuble). */
  long?: V3
  rayon?: number
  axe?: V3
  epaisseur?: number
  profondeur?: number
  approche?: V3
  entree?: V3
  largeur?: number
  hauteur?: number
  /** poteau : le bas et le haut du fût où la corde s'enroule (repère de l'objet, le long de l'axe). */
  bas?: number
  haut?: number
}

/** D'où viennent les fichiers : du disque pour le contrôle, de la page pour l'affichage. */
export interface Ressources {
  glb(chemin: string): Promise<ArrayBuffer>
  fiche(chemin: string): Promise<unknown>
}

export interface DefTableau {
  nom: string
  /** `y` : de combien le meuble est levé (un bateau à flot dont on met le pont au niveau du sol, pour y tenir debout). */
  meubles: { id: string; objet: string; en: [number, number]; lacet?: number; y?: number }[]
  /** `sur` : le meuble où l'objet est posé ; sans `sur`, il est au sol en `en` (ou dans une main : c'est le geste qui le dit). */
  objets: { id: string; objet: string; sur?: string; en: [number, number]; echelle?: number
    /** L'appui nommé du meuble `sur` (un étage du râtelier) : l'objet y repose et suit le lacet du meuble. */
    appui?: string
    /** Un emplacement du meuble `sur` (prise `place`, src/porter.ts) : l'objet y est déjà posé, sa longueur selon `long`. */
    place?: string }[]
  /** Placé `devant` un meuble (tourné vers lui), ou `en` un point du sol, tourné de `lacet` (0 : il regarde vers le spectateur),
   *  ou à une `place` déclarée par un meuble (`sur` : le meuble ; ex. la barreuse du bateau). */
  personnages: { id: string; modele: string; tenue?: string; porte?: string[]; devant?: string; recul?: number; decale?: number; en?: [number, number]; lacet?: number; sur?: string; place?: string
    /** Assis (une place qui déclare `assise`) : les pieds posés sur un meuble (son appui), jambe tendue, sur le talon. */
    pieds?: Partial<Record<'L' | 'R', string>> }[]
  /** Le geste joué. `prendre-montrer-reposer` : qui, objet, main. `donner-glisser` (src/donner.ts) : qui donne `objet`
   *  de sa `main` à `a`, qui le prend de sa `mainA` et le glisse dans la fente du meuble `dans` (la prise `fente`,
   *  « fente » si rien n'est dit : un meuble à plusieurs cases en a une par case). `sortir-montrer` (src/sortir.ts) :
   *  qui sort `objet` de sa poche avec sa `main` et le montre (objet sans `sur` : c'est le geste qui le place). `tenir`
   *  (src/tenir.ts) : qui garde sa `main` sur la prise `paume` du meuble `objet` (la barre) pendant que chacun joue ses
   *  mouvements (`joue`), regarde et parle (`parle`). */
  geste?: { qui: string; fait: 'prendre-montrer-reposer' | 'donner-glisser' | 'sortir-montrer' | 'tenir' | 'porter-poser' | 'tourner' | 'brandir'; objet: string; main: 'L' | 'R'; a?: string; mainA?: 'L' | 'R'; dans?: string; fente?: string
    /** porter-poser : l'objet tenu décentré (m), pour se tenir plus loin d'un voisin de l'emplacement. */
    decale?: number
    /** porter-poser (src/porter.ts) : les points de passage (monde, x z) entre la prise et l'emplacement `fente` du meuble `dans`. */
    par?: [number, number][]
    /** tourner (src/tourner.ts) : des tours entiers (une manivelle) ou des crans (une clé). */
    tours?: number; crans?: number
    duree?: number; joue?: Record<string, { nom: string; de: number; a?: number }[]>; parle?: { qui: string; de: number; a: number; vers?: string }[] }
  /** Jeu laissé entre la peau et l'objet, pour que rien n'entre dans rien. */
  jeu: number
}

/** Un objet ou un meuble en scène. */
export class Objet {
  readonly racine = new Group()
  readonly position = this.racine.position
  readonly tour = this.racine.quaternion
  constructor(readonly id: string, readonly fiche: FicheObjet, readonly meuble: boolean, readonly echelle = 1, modele?: Group) {
    this.racine.name = id
    if (modele) this.racine.add(modele)
    this.racine.scale.setScalar(echelle)
    this.racine.userData.sonde = { nom: /^decor\d*$/.test(id) ? `${fiche.id} (${id})` : id, genre: fiche.decor ? 'decor' : meuble ? 'meuble' : 'objet' }          // src/sonde.ts
  }

  appui(nom = 'dessus') {
    const a = this.fiche.appuis.find((x) => x.nom === nom) ?? this.fiche.appuis[0]
    if (!a) throw new Error(`« ${this.id} » n'a pas d'appui où poser quelque chose.`)
    return a
  }

  /** Un emplacement (prise `place`) : où repose la chose qu'on y pose (le milieu de son dessous) et son tour, la longueur
   *  selon `long`, le dessus vers le haut (monde). */
  emplacement(nom: string): { pos: Vector3; q: Quaternion; long: Vector3 } {
    const p = this.fiche.prises.find((x) => x.nom === nom && x.genre === 'place')
    if (!p) throw new Error(`« ${this.id} » n'a pas d'emplacement « ${nom} ».`)
    this.racine.updateMatrixWorld(true)
    const pos = new Vector3(...p.centre).applyMatrix4(this.racine.matrixWorld)
    pos.y += 0.001
    const long = new Vector3(...(p.long ?? [1, 0, 0])).applyQuaternion(this.tour).setY(0).normalize()
    const y = new Vector3(0, 1, 0)
    const q = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(long, y, new Vector3().crossVectors(long, y)))
    return { pos, q, long }
  }

  prise(genre = 'paume') {
    const p = this.fiche.prises.find((x) => x.genre === genre)
    if (!p) throw new Error(`« ${this.id} » n'a pas de prise « ${genre} ».`)
    return { ...p, rayon: (p.rayon ?? 0) * this.echelle }
  }

  /** Une prise par son nom, avec son point et ses directions dans le monde (là où est l'objet maintenant). */
  priseMonde(nom: string): { fiche: FichePrise; centre: Vector3; axe: Vector3; approche: Vector3; entree: Vector3 } {
    const f = this.fiche.prises.find((x) => x.nom === nom)
    if (!f) throw new Error(`« ${this.id} » n'a pas de prise nommée « ${nom} ».`)
    this.racine.updateMatrixWorld(true)
    const dir = (v?: V3) => new Vector3(...(v ?? [0, 0, 0])).applyQuaternion(this.tour)
    return { fiche: f, centre: new Vector3(...f.centre).applyMatrix4(this.racine.matrixWorld), axe: dir(f.axe), approche: dir(f.approche), entree: dir(f.entree) }
  }
}

/** Ce que les queues évitent près d'un personnage : les solides de ces meubles, lus une fois montés, à moins de 2 m. Pour
 *  un tableau, et pour un habitant invité dans un autre décor que le sien (tournee.ts, `inviter`). */
export function obstaclesDes(meubles: () => Group[]): (p: Personnage) => ReturnType<typeof solidesSous> {
  let solides: ReturnType<typeof solidesSous> | undefined
  // Où est chacun, gardé tant qu'il ne bouge pas (24/12) : au pont, dix personnages le demandaient à 90 solides à chaque image.
  let relire = () => {}, places: { v: number; centre: Vector3; r: number }[] = []
  const pres = new Vector3()
  return (p) => {
    if (!solides) {
      solides = solidesSous(meubles())
      relire = relireEnsemble(solides.map((s) => s.mesh))
      places = solides.map(() => ({ v: -1, centre: new Vector3(), r: 0 }))
    }
    relire()
    p.racine.getWorldPosition(pres)
    return solides.filter((s, i) => {
      if (!s.mesh.visible) return false
      const x = places[i], v = versionMonde(s.mesh)
      if (x.v !== v) {
        const g = s.mesh.geometry
        if (!g.boundingSphere) g.computeBoundingSphere()
        x.centre.copy(g.boundingSphere!.center).applyMatrix4(s.mesh.matrixWorld)
        x.r = 2 + g.boundingSphere!.radius * s.mesh.matrixWorld.getMaxScaleOnAxis()
        x.v = v
      }
      return x.centre.distanceTo(pres) < x.r
    })
  }
}

export class Tableau {
  readonly meubles = new Map<string, Objet>()
  readonly objets = new Map<string, Objet>()
  readonly persos = new Map<string, Personnage>()
  /** Les peaux des meubles et des objets, pour que la page y pose ses images. */
  readonly peaux: { id: string; fiche: FicheObjet; mesh: Mesh }[] = []

  private constructor(readonly def: DefTableau) {}

  /** Charge les modèles et place chaque chose. `sansImage` : le contrôle n'a pas besoin des peaux des objets. */
  static async monter(def: DefTableau, res: Ressources, sansImage = false): Promise<Tableau> {
    const T = new Tableau(def)
    const objet = async (id: string, nom: string, meuble: boolean, echelle = 1) => {
      const fiche = (await res.fiche(`objets/${nom}.json`)) as FicheObjet
      let modele: Group | undefined
      if (!sansImage) {
        modele = (await chargeur().parseAsync(await res.glb(`objets/${nom}.glb`), '')).scene
        remplacerArbre(modele, nom)           // les arbres de l'île : fabriqués par la page (src/arbres.ts)
        modele.traverse((o) => { if ((o as Mesh).isMesh && !o.userData.arbre) T.peaux.push({ id, fiche, mesh: o as Mesh }) })
      }
      return new Objet(id, fiche, meuble, echelle, modele)
    }
    for (const m of def.meubles) {
      const o = await objet(m.id, m.objet, true)
      o.position.set(m.en[0], m.y ?? 0, m.en[1])
      o.racine.rotation.y = m.lacet ?? 0
      o.racine.updateMatrixWorld(true)
      varier(o.racine)                        // deux arbres de la place ne sont pas pareils
      T.meubles.set(m.id, o)
    }
    for (const d of def.objets) {
      const o = await objet(d.id, d.objet, false, d.echelle ?? 1)
      T.objets.set(d.id, o)
      o.position.copy(T.pose(d.id))
      if (d.appui && d.sur) o.tour.copy(T.meubles.get(d.sur)!.tour)
      if (d.place && d.sur) {
        const p = T.meubles.get(d.sur)!.emplacement(d.place)
        o.position.copy(p.pos)
        o.tour.copy(p.q)
      }
      o.racine.updateMatrixWorld(true)
    }
    for (const d of def.personnages) {
      const modele = modeleDe(d.modele), source = sourceDe(modele, res)      // la mascotte choisie joue le rôle de Plume (src/heros.ts)
      const fiche = (await source.fiche(`${modele}/${modele}.json`)) as Fiche
      const p = await Personnage.lire(await source.glb(`${modele}/${modele}.glb`), fiche)
      for (const nom of d.porte ?? []) p.porter(await Piece.lire(await res.glb(`${d.modele}/${nom}.glb`), (await res.fiche(`${d.modele}/${nom}.json`)) as FichePiece))
      T.persos.set(d.id, p)
      p.racine.name = 'perso:' + d.modele         // le nom du rôle : cadrages, sonde, zones le cherchent, quelle que soit la mascotte
      p.racine.userData.sonde = { nom: d.modele, genre: 'perso' }
      T.placer(d.id, 0)
    }
    habillerEcharpe(T.persos.values())
    habillerTrouvailles(T.persos.values())
    // Ce que les queues évitent (Personnage.rangerQueue) : les solides des meubles et du décor, lus une fois montés,
    // gardés seulement s'ils sont près du personnage (2 m).
    const obstacles = obstaclesDes(() => [...T.meubles.values()].map((o) => o.racine))
    for (const p of T.persos.values()) p.obstacles = () => obstacles(p)
    return T
  }

  /** Où un objet repose sur son meuble (monde). */
  pose(id: string): Vector3 {
    const d = this.def.objets.find((o) => o.id === id)!
    const o = this.objets.get(id)!
    if (!d.sur) return new Vector3(d.en[0], o.fiche.pose.hauteur * o.echelle, d.en[1])
    const m = this.meubles.get(d.sur)!
    const a = m.appui(d.appui)
    // Le milieu de l'appui (déclaré par l'atelier, dans le repère du meuble), puis `en` à partir de là.
    const c = new Vector3(a.centre?.[0] ?? 0, 0, a.centre?.[1] ?? 0).applyQuaternion(m.tour)
    return new Vector3(m.position.x + c.x + d.en[0], m.position.y + a.hauteur + o.fiche.pose.hauteur * o.echelle, m.position.z + c.z + d.en[1])
  }

  /** Les pieds d'un personnage assis posés sur un meuble (le tabouret) : la jambe tendue, le talon sur le milieu de son
   *  appui, la cheville au-dessus de ce que le pied (et ce qu'il porte : un plâtre) a derrière elle. */
  private piedsPoses(pieds: Partial<Record<'L' | 'R', string>> | undefined, p: Personnage): { pieds: Partial<Record<'L' | 'R', Vector3>>; suivre: ('L' | 'R')[] } {
    const out: Partial<Record<'L' | 'R', Vector3>> = {}
    for (const [c, id] of Object.entries(pieds ?? {}) as ['L' | 'R', string][]) {
      const m = this.meubles.get(id)
      if (!m) throw new Error(`Le pied ${c} de « ${p.id} » se pose sur « ${id} », qui n'est pas en scène.`)
      const a = m.appui()
      const ch = p.fiche.pieds[c].cheville
      const os = p.fiche.pieds[c].os[2]
      // Le talon : jusqu'où le pied passe derrière la cheville (la jambe tendue, la plante suit la jambe).
      let talon = 0
      for (const v of p.volumes) {
        if (v.v.os !== os || v.v.k === 'c') continue
        talon = Math.max(talon, ch[2] - (v.v.c![2] - Math.max(...(v.v.r as [number, number, number]))))
      }
      // La jambe à peu près à plat : la cheville est aussi au-dessus de l'épaisseur de la jambe (plâtre compris).
      for (const v of p.volumes) if (v.v.os === p.fiche.pieds[c].os[1] && v.v.k === 'c') talon = Math.max(talon, v.v.r as number)
      const w = new Vector3(a.centre?.[0] ?? 0, a.hauteur + talon + this.def.jeu, a.centre?.[1] ?? 0).applyQuaternion(m.tour).add(m.position)
      out[c] = p.duMonde(w)
      out[c]!.x = ch[0]                  // la jambe reste droite devant la hanche
    }
    return { pieds: out, suivre: Object.keys(out) as ('L' | 'R')[] }
  }

  /** Place un personnage devant son meuble, tourné vers lui, avancé de `avance` vers le meuble. */
  placer(id: string, avance: number): void {
    const d = this.def.personnages.find((p) => p.id === id)!
    const p = this.persos.get(id)!
    const m = d.devant ? this.meubles.get(d.devant) : undefined
    if (d.sur && d.place) {
      // À une place du meuble : son point et son lacet suivent le meuble ; debout sur son appui.
      const sur = this.meubles.get(d.sur)!
      const pl = sur.fiche.places?.[d.place]
      if (!pl) throw new Error(`« ${d.sur} » n'a pas de place « ${d.place} ».`)
      // `lacet` dans la description : tourné de plus, à sa place (un habitant tourné vers la rue).
      const l = sur.racine.rotation.y + pl.lacet + (d.lacet ?? 0)
      const c = new Vector3(pl.en[0], 0, pl.en[1]).applyQuaternion(sur.tour).add(sur.position)
      if (pl.assise !== undefined) {
        // Une place assise (le fauteuil) : il se tient au sol, assis sur l'assise ; on n'avance pas assis. `y` : le
        // plancher où il a les pieds, si ce n'est pas le sol (la charrette de la fête, la chaise à porteurs).
        p.racine.position.set(c.x, sur.position.y + (pl.y ?? 0), c.z)
        p.racine.rotation.y = l
        p.racine.updateMatrixWorld(true)
        p.asseoir({ hauteur: pl.assise, jeu: this.def.jeu, ...this.piedsPoses(d.pieds, p) })
        return
      }
      // Debout : à la hauteur que la place déclare (`y`), sinon sur l'appui du meuble (le pont du bateau), sinon au sol
      // (le seuil d'une maison, lot J).
      const haut = pl.y ?? (sur.fiche.appuis?.length ? sur.appui().hauteur : 0)
      p.racine.position.set(c.x + Math.sin(l) * avance, sur.position.y + haut, c.z + Math.cos(l) * avance)
      p.racine.rotation.y = l
      p.racine.updateMatrixWorld(true)
      return
    }
    if (d.en) {
      // avancer, c'est aller droit devant soi : selon son lacet (0 : vers le spectateur, +z). Avant (audit du
      // 21/12), l'avance était ajoutée sur z monde, sans le lacet, et de signe contraire à la branche « devant ».
      const l = d.lacet ?? 0
      p.racine.position.set(d.en[0] + Math.sin(l) * avance, 0, d.en[1] + Math.cos(l) * avance)
      p.racine.rotation.y = l
      p.racine.updateMatrixWorld(true)
      return
    }
    if (m) {
      const bord = m.position.z + m.appui().profondeur / 2
      p.racine.position.set(m.position.x + (d.decale ?? 0), 0, bord + (d.recul ?? 0.3) - avance)
    } else p.racine.position.set(d.decale ?? 0, 0, 0)
    p.racine.rotation.y = Math.PI
    p.racine.updateMatrixWorld(true)
  }
}

// ─── Le relevé : tout ce qui est en scène, résumé en volumes simples ───────────────────────────
// Format commun du banc d'essai (prototypes/banc-essai/README.md) : dix nombres par volume et par
// image. Le contrôle commun (banc-essai/outils/controle.cjs) le lit tel quel.
interface VolDesc {
  id: string
  /** Pour un boudin aplati : son vrai rayon (le relevé porte un rayon moyen). */
  plein?: number
  qui: string
  partie: string
  genre: 'corps' | 'membre' | 'doigt' | 'souple' | 'objet' | 'meuble'
  /** e : œuf (centre, orientation, rayons) ; c : boudin (deux bouts, rayon) ; b : boîte. */
  k: 'e' | 'c' | 'b'
  couleur?: number
}

export const LARGEUR = 10
const _p = new Vector3()
const _q = new Quaternion()
const _s = new Vector3()
const _a = new Vector3()

export class Releve {
  readonly desc: VolDesc[] = []
  private readonly ecrits: ((out: Float32Array | number[], o: number) => void)[] = []

  constructor(T: Tableau) {
    for (const [id, p] of T.persos) {
      for (const x of p.volumes) {
        const v = x.v
        this.desc.push({ id: `${id}.${v.partie}.${v.id}`, qui: id, partie: v.partie, genre: v.genre, k: v.k, couleur: v.couleur, plein: v.plat ? v.plein : undefined })
        if (v.k !== 'c') {
          const r = v.r as V3
          const m = x.local.clone()
          this.ecrits.push((out, o) => {
            m.multiplyMatrices(x.os.matrixWorld, x.local).decompose(_p, _q, _s)
            const w = [_p.x, _p.y, _p.z, _q.x, _q.y, _q.z, _q.w, r[0], r[1], r[2]]
            for (let i = 0; i < 10; i++) out[o + i] = w[i]
          })
        } else {
          const r = v.r as number
          this.ecrits.push((out, o) => {
            _p.copy(x.a).applyMatrix4(x.os.matrixWorld)
            _a.copy(x.b).applyMatrix4(x.os.matrixWorld)
            const w = [_p.x, _p.y, _p.z, _a.x, _a.y, _a.z, r, 0, 0, 0]
            // Un boudin aplati : le sens où il est aplati, long comme son aplatissement. Le contrôle commun
            // du banc ne lit pas ces trois nombres (il le voit rond, de rayon moyen) ; celui de la peau, si.
            if (x.f && v.plat) {
              _s.copy(x.f).applyMatrix4(x.os.matrixWorld).sub(_p).normalize().multiplyScalar(v.plat)
              w[7] = _s.x; w[8] = _s.y; w[9] = _s.z
            }
            for (let i = 0; i < 10; i++) out[o + i] = w[i]
          })
        }
      }
    }
    for (const o of [...T.meubles.values(), ...T.objets.values()]) {
      o.fiche.volumes.forEach((v) => {
        const e = o.echelle
        this.desc.push({ id: `${o.id}.${v.id}`, qui: o.id, partie: o.meuble ? 'meuble' : 'objet', genre: o.meuble ? 'meuble' : 'objet', k: v.k, couleur: v.couleur })
        if (v.k === 'c') {
          // Un boudin (pieu, mât, bitte d'amarrage) : ses deux bouts suivent l'objet.
          const a = new Vector3(...(v.a ?? [0, 0, 0])).multiplyScalar(e), b = new Vector3(...(v.b ?? [0, 0, 0])).multiplyScalar(e)
          const r = (v.r as number) * e
          this.ecrits.push((out, ou) => {
            _p.copy(a).applyQuaternion(o.tour).add(o.position)
            _a.copy(b).applyQuaternion(o.tour).add(o.position)
            const w = [_p.x, _p.y, _p.z, _a.x, _a.y, _a.z, r, 0, 0, 0]
            for (let i = 0; i < 10; i++) out[ou + i] = w[i]
          })
          return
        }
        const c = new Vector3(...(v.c ?? [0, 0, 0])).multiplyScalar(e)
        const r = (v.r as V3).map((x) => x * e)
        // Une forme tournée dans l'objet (la proue du bateau, la caisse posée de travers) garde son orientation.
        const qv = v.R ? new Quaternion().setFromRotationMatrix(new Matrix4().setFromMatrix3(new Matrix3().set(...(v.R as [number, number, number, number, number, number, number, number, number])))) : new Quaternion()
        this.ecrits.push((out, ou) => {
          _p.copy(c).applyQuaternion(o.tour).add(o.position)
          _q.copy(o.tour).multiply(qv)
          const w = [_p.x, _p.y, _p.z, _q.x, _q.y, _q.z, _q.w, r[0], r[1], r[2]]
          for (let i = 0; i < 10; i++) out[ou + i] = w[i]
        })
      })
    }
  }

  get taille(): number {
    return this.desc.length * LARGEUR
  }

  ecrire(out: Float32Array | number[]): void {
    for (let i = 0; i < this.ecrits.length; i++) this.ecrits[i](out, i * LARGEUR)
  }
}

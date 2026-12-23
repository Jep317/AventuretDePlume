// La boîte à souhaits et ce que le village a construit, sur la place (jeu annexe 13, lot JA6) : les objets de l'atelier
// (place_souhaits, place_balancoire, place_kiosque, place_grande_table), et comment les habitants s'y installent. La page
// prête les habitants (ce sont eux, pas des copies) ; ici, rien ne connaît le moteur.
import { Group, Vector3, type Object3D, type WebGLRenderer } from 'three'
import { plaque, poser } from './etiquette'
import type { Personnage } from './personnage'
import { ECRITEAU, type Construction } from './souhaits.textes'
import type { FicheObjet } from './tableau'

type Place = [x: number, z: number, lacet: number]
/** Le coin libre de la place, à gauche : entre le banc et la poste, à côté du chemin (repère de la place). */
export const EN: Place = [-3.95, -1.55, 0.62]
export const BOITE: Place = [-1.75, -2.35, 0.3]
/** Lucie attend à côté de la boîte ; Plume se met de l'autre côté de la boîte, au large des fleurs. */
export const PASSAGE: [number, number] = [-1.45, -1.45]
export const LUCIE: Place = [-2.25, -2.3, 0.45], PLUME: [number, number] = [-1.0, -2.45]
export const VUE_BOITE = [-1.0, 1.15, 0.85, -1.7, 0.6, -2.35], VUE_COIN = [-0.6, 1.9, 2.9, -3.75, 0.75, -1.55]
const OBJETS: Record<Construction, string> = { balancoire: 'place_balancoire', kiosque: 'place_kiosque', table: 'place_grande_table' }
export const MODELES = ['place_souhaits', ...Object.values(OBJETS), 'rue_jeux_siege']
/** Où chacun se met (repère de l'objet) ; sur la balançoire : le numéro du siège. */
const INSTALLES: Record<Construction, Place[]> = { balancoire: [], kiosque: [[-0.28, 0.2, 0.25], [0.36, 0.25, -0.3]], table: [[-0.52, -0.6, 0], [0.55, -0.6, 0]] }
const PLANCHER_KIOSQUE = 0.16, ASSISE = -0.808, BANC = 0.282

/** Assis sur une planche : la cuisse part droit devant, le mollet pend, `ouvert` en avant de la verticale (radians). */
const TENDUE = 0.75, EN_AVANT = 0.03
function jambe(b: Personnage, k: 'L' | 'R', ouvert: number, en = new Vector3()): Vector3 {
  const p = b.fiche.pieds[k], h = new Vector3(...p.hanche), g = new Vector3(...p.genou), c = new Vector3(...p.cheville)
  const cuisse = h.distanceTo(g), mollet = g.distanceTo(c)
  return en.set(p.genou[0], h.y - mollet * Math.cos(ouvert), h.z + cuisse + mollet * Math.sin(ouvert))
}
/** Une main sur la corde (rayon 0,8 cm, à 17 cm du milieu de la planche), à hauteur de poitrine. */
const CORDE = 0.17
function tenirLaCorde(b: Personnage, k: 'L' | 'R'): void {
  const s = Math.sign(b.fiche.pieds[k].hanche[0]), m = b.fiche.mains[k], y = b.position('chest', _p).y + 0.03
  const f = b.fermeturePour(k, 0.008, 0.002)
  b.poserMain(k, new Vector3(s * (CORDE + 0.01 + m.demiEpaisseur), y, -EN_AVANT), b.repereMain(new Vector3(0, 0, 1), new Vector3(-s, 0, 0)), new Vector3(s * 0.6, -1, -0.4))
  b.fermer(k, f)
}
const _p = new Vector3()

export class CoinDesSouhaits {
  readonly groupe = new Group()
  readonly boite: Object3D
  montre: Construction | null = null
  private readonly sieges: Object3D[] = []
  private readonly choses: Record<Construction, Object3D>
  private assis: { b: Personnage; parent: Object3D | null }[] = []

  constructor(renderer: WebGLRenderer, objet: (modele: string) => { racine: Object3D; fiche: FicheObjet }) {
    const b = objet('place_souhaits')
    b.racine.add(poser(plaque(renderer, ECRITEAU, 'Andika', b.fiche.etiquettes![0].largeur, b.fiche.etiquettes![0].hauteur, '#5A2A1E', null), b.fiche.etiquettes![0]))
    b.racine.position.set(BOITE[0], 0, BOITE[1])
    b.racine.rotation.y = BOITE[2]
    this.boite = b.racine
    this.choses = {} as Record<Construction, Object3D>
    for (const [c, m] of Object.entries(OBJETS) as [Construction, string][]) {
      const o = objet(m)
      o.racine.position.set(EN[0], 0, EN[1])
      o.racine.rotation.y = EN[2]
      o.racine.visible = false
      this.choses[c] = o.racine
      if (c === 'balancoire') for (const a of o.fiche.accroches!) {
        const s = objet('rue_jeux_siege').racine
        s.position.set(...a.centre)
        o.racine.add(s)
        this.sieges.push(s)
      }
      this.groupe.add(o.racine)
    }
    this.groupe.add(this.boite)
  }
  get chose(): Object3D | null { return this.montre && this.choses[this.montre] }

  montrer(c: Construction | null): void {
    this.montre = c
    for (const [k, o] of Object.entries(this.choses)) o.visible = k === c
  }
  /** Ils s'installent (deux au plus), chacun à sa place. */
  installer(qui: Personnage[]): void {
    this.liberer()
    const c = this.montre
    if (!c) return
    qui.slice(0, 2).forEach((b, i) => {
      const o = b.racine
      this.assis.push({ b, parent: o.parent })
      const [x, z, l] = INSTALLES[c][i] ?? [0, 0, 0]
      ;(c === 'balancoire' ? this.sieges[i] : this.choses[c]).add(o)
      o.rotation.set(0, l, 0)
      if (c === 'kiosque') return void o.position.set(x, PLANCHER_KIOSQUE, z)
      // Assis sur la planchette (il suit la corde) ou sur le banc, derrière la table : les pieds pendent devant.
      const haut = Math.min(...b.fiche.volumes.filter((v) => v.k === 'e' && v.genre === 'corps' && v.os === 'hips').map((v) => v.c![1] - (v.r as number[])[1]))
      // Le dos en arrière, les cuisses à plat devant lui ; sur la balançoire, il est un peu en avant de la planche (EN_AVANT) et
      // ses jambes battent avec l'élan (image).
      const balance = c === 'balancoire'
      o.position.set(x, (balance ? ASSISE : BANC) - haut, balance ? EN_AVANT : z)
      b.asseoir({ hauteur: haut, pieds: { L: jambe(b, 'L', TENDUE), R: jambe(b, 'R', TENDUE) }, suivre: ['L', 'R'], dos: balance ? 0.12 : 0.05 })
    })
  }
  /** Chacun redevient libre (avant de rentrer chez soi). */
  liberer(): void {
    for (const { b, parent } of this.assis) { b.asseoir(null); parent?.add(b.racine); b.racine.rotation.set(0, 0, 0) }
    this.assis = []
  }
  image(t: number): void {
    if (this.montre !== 'balancoire') return
    this.sieges.forEach((s, i) => {
      const elan = Math.sin(t * 2.1 + i * 1.3), qui = this.assis[i]?.b
      s.rotation.x = (qui ? 0.34 : 0.05) * elan
      if (!qui?.assise) return
      // Vers l'avant (la planche monte devant), les jambes se tendent ; vers l'arrière, elles se replient.
      for (const k of ['L', 'R'] as const) jambe(qui, k, TENDUE - 0.35 * elan, qui.assise.pieds[k])
    })
  }
  /** Après leur vie de l'image (vivre) : sur la balançoire, les deux mains tiennent les cordes. */
  tenir(): void {
    if (this.montre === 'balancoire') for (const { b } of this.assis) for (const k of ['L', 'R'] as const) tenirLaCorde(b, k)
  }
}

// Le petit théâtre (jeu annexe 2), la représentation : la troupe joue la pièce de l'enfant avec les gestes que tout le monde
// a déjà (vie.ts), chacun à sa façon (Lucien s'endort au milieu, Margot dit tout deux fois, Hector n'en finit pas de
// saluer), pendant que les cartons bougent (theatre-objets.ts). La page prête les habitants (ils viennent de la rue : on ne
// les fabrique pas deux fois), la voix, son horloge et sa caméra ; ici, rien ne connaît le moteur ni le registre.
import { Group, Matrix4, Vector3, type Object3D, type WebGLRenderer } from 'three'
import { jouerSon } from './farces'
import type { Personnage } from './personnage'
import * as T from './theatre.textes'
import type { Hero, Piece } from './theatre.textes'
import { monterTheatre, PLANCHER, type Objets } from './theatre-objets'
import type { Vivant } from './vie'

export interface Acteur { b: Personnage; vie: Vivant }
/** Ce que la page prête pour jouer : chaque attente s'arrête d'elle-même si la page recommence. */
export interface Regie {
  dire(qui: string, texte: string): Promise<void>
  attendre(s: number): Promise<void>
  /** Une lumière posée sur toute l'image (l'éclair, la nuit) : sa couleur, sa force (0 : plus rien), en combien de temps. */
  lumiere(couleur: string, force: number, duree: number): void
}
type Place = [x: number, z: number, lacet: number]
/** La salle (scene/theatre.decor.json) : le milieu de l'estrade est à l'origine. La vue pendant la pièce (7e nombre, l'angle),
 *  et celle d'avant et d'après : le rideau fermé, Hector devant. */
export const VUE_SCENE = [0, 1.75, 3.4, 0, 1.2, 0, 51]
/** Sur la place, le pied de la façade du théâtre (scene/place.decor.json, « facade.theatre »). */
export const FACADE: [number, number] = [4.925, -4.2]
/** Pour parler avec Hector devant sa porte (repère de la place) : on voit la porte, le nom, l'affiche. */
export const VUE_PORTE_THEATRE = [3.75, 1.35, 0.15, 4.75, 1.2, -4.2, 50], PRES_PORTE: Place = [4.4, -2.2, 2.3]
/** Entre le milieu de la place et le théâtre : au large de la fontaine et des fleurs, puis du poteau. */
export const DETOUR: [number, number][] = [[1.5, 0.1], [2.2, -1.2]]
/** Le chemin de Plume pour entrer (la porte est grande ouverte). */
export const ENTRER: [number, number][] = [[4.925, -3.2], [4.925, -3.95]]
/** En attendant, dehors (repère de la façade) : Hector devant sa porte, Lucien qui dort debout de l'autre côté. */
const DEHORS: Record<string, Place> = { hector: [0.64, 0.98, -0.3], lucien: [-1.0, 0.92, 0.25] }
/** Dans la salle, rideau fermé. */
const DEDANS: Record<string, Place> = { hector: [-1.02, 1.12, 0.12], lucien: [1.28, 1.1, -0.2] }
/** Les spectateurs, de dos au bas de l'image. */
const SALLE: Record<string, Place> = { milo: [-1.12, 1.45, Math.PI - 0.35], mila: [1.5, 1.32, Math.PI + 0.42] }
/** La place de Plume pendant la pièce. */
export const PLACE_PLUME: Place = [0.98, 1.62, Math.PI + 0.3]
/** Sur scène : le héros près du milieu, les deux autres de chaque côté, l'accessoire entre eux. */
const HERO: Place = [-0.33, 0.02, 0.12], COTES: Place[] = [[-1.04, -0.18, 0.3], [1.0, -0.18, -0.3]], ACCESSOIRE: [number, number] = [0.35, 0.21]
const TROUPE: Hero[] = ['hector', 'lucien', 'margot']

const doux = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x) }
/** Les poses de la pièce, lâchées. (« somnoler » : Lucien seul la sait.) */
const reposer = (id: string, a: Acteur) => { for (const p of ['pencher', 'triste', ...(id === 'lucien' ? ['somnoler'] : [])]) a.vie.tenir(p, 0, 0.01) }
/** Une chose qui passe d'un état (0) à l'autre (1), en `duree` secondes. */
class Machine {
  k = 0
  private de = 0
  private vers = 0
  private t = 1
  private duree = 1
  aller(vers: number, duree: number): void { this.de = this.k; this.vers = vers; this.t = 0; this.duree = Math.max(0.01, duree) }
  poser(k: number): void { this.k = this.de = this.vers = k; this.t = 1 }
  image(dt: number): void { if (this.t < 1) { this.t = Math.min(1, this.t + dt / this.duree); this.k = this.de + (this.vers - this.de) * doux(this.t) } }
}
const NOMS = ['rideau', 'vagues', 'cheval', 'cadeau', 'couvercle', 'ballon', 'soleil', 'nuage', 'lune', 'lit', 'bateau', 'houle'] as const

export class Theatre {
  /** Devant la façade, sur la place : la troupe y attend. */
  readonly devant = new Group()
  /** L'estrade et ses cartons : montés la première fois qu'on entre. */
  private montes: Objets | null = null
  private dedans = false
  /** La représentation est en cours (Margot est à nous). */
  enScene = false
  private readonly m = Object.fromEntries(NOMS.map((n) => [n, new Machine()])) as Record<(typeof NOMS)[number], Machine>
  private readonly humeurs = new Map<string, Record<string, number>>()
  private readonly places = new Map<string, Vector3>()
  private readonly rendre = new Map<string, () => void>()
  private gens = new Map<string, Acteur>()
  private horloge = 0
  private pluie = -1
  private chanson = -1
  private passer: (() => void) | null = null

  constructor() { this.devant.position.set(FACADE[0], 0, FACADE[1]) }
  private get objets(): Objets { return this.montes! }
  get monte(): boolean { return !!this.montes }
  /** Monte l'estrade dans la salle. */
  monter(renderer: WebGLRenderer, salle: Object3D): void {
    if (this.montes) return
    this.montes = monterTheatre()
    const g = this.objets.groupe
    salle.add(g)
    // Peindre les toiles et compiler avant le lever du rideau : pas d'à-coup pendant la pièce.
    for (const ou of ['foret', 'mer'] as const) { this.objets.planter(ou); const t = (g.children.find((o) => o.name === 'toile') as (Object3D & { material?: { map?: unknown } }) | undefined)?.material?.map; if (t) renderer.initTexture(t as never) }
    this.ranger()
  }

  // ─── Les habitants, empruntés à la rue ─────────────────────────────────────────────────────────────────────────
  /** La troupe et la salle arrivent, devant la porte ou `dedans` : chacun quitte sa place dans la rue, qu'il retrouvera (`congedier`). */
  accueillir(gens: Map<string, Acteur>, dedans: boolean): void {
    this.dedans = dedans
    for (const [id, a] of gens) if (!this.gens.has(id)) this.prendre(id, a)
    this.attendre()
  }
  private prendre(id: string, a: Acteur): void {
    const r = a.b.racine, parent = r.parent, p = r.position.clone(), q = r.rotation.clone(), libre = a.vie.libre, obstacles = a.b.obstacles
    this.rendre.set(id, () => { parent?.add(r); r.position.copy(p); r.rotation.copy(q); a.vie.libre = libre; a.b.obstacles = obstacles; reposer(id, a); r.updateMatrixWorld(true); a.b.pendre() })
    this.gens.set(id, a)
    this.ici.add(r)
  }
  /** Le groupe où est la troupe : la salle, ou le devant de la porte. */
  private get ici(): Object3D { return this.dedans ? this.objets.groupe : this.devant }
  a(id: string): boolean { return this.gens.has(id) }
  /** `id` quitte la troupe pour un autre coin de la place, sans changer d'endroit ; `reprendre` ou une pièce le rappelle. */
  preter(id: string, groupe: Object3D): Acteur {
    const a = this.gens.get(id)!
    groupe.attach(a.b.racine)
    a.b.racine.visible = a.vie.libre = true
    this.humeurs.delete(id)
    return a
  }
  /** Où Hector attend devant sa porte (repère de la place). */
  devantLaPorte(): Vector3 { const [x, z] = DEHORS.hector; return new Vector3(FACADE[0] + x, 0, FACADE[1] + z) }
  /** De retour devant la porte. */
  reprendre(id: string): void { const a = this.gens.get(id); if (a) { this.ici.add(a.b.racine); this.attendreUn(id, a) } }
  /** Tout le monde rentre chez soi. */
  congedier(): void {
    for (const f of this.rendre.values()) f()
    this.rendre.clear()
    this.gens.clear()
    this.places.clear()
    this.humeurs.clear()
    this.enScene = false
  }
  private placer(id: string, [x, z, lacet]: Place, y = 0): void {
    const a = this.gens.get(id)
    if (!a) return
    this.places.set(id, new Vector3(x, y, z))
    a.b.racine.position.set(x, y, z)
    a.b.racine.rotation.set(0, lacet, 0)
  }
  /** Avant et après la pièce : Hector devant sa porte ou son rideau, Lucien endormi ; la salle est vide. */
  private attendre(): void {
    this.humeurs.clear()
    for (const [id, a] of this.gens) this.attendreUn(id, a)
    this.gens.get('lucien')?.vie.tenir('somnoler', 1, 0.6)
  }
  private attendreUn(id: string, a: Acteur): void {
    const p = (this.dedans ? DEDANS : DEHORS)[id]
    a.b.racine.visible = !!p
    if (p) this.placer(id, p)
    a.vie.libre = id !== 'lucien'
    this.humeurs.set(id, id === 'lucien' ? { endormi: 1 } : { content: 0.6 })
  }
  /** Le nom de ceux qu'on montre (la page les fait vivre). */
  visibles(): Map<string, Acteur> { return new Map([...this.gens].filter(([, a]) => a.b.racine.visible)) }
  humeur(id: string): Record<string, number> | undefined { return this.humeurs.get(id) }
  /** Où chacun regarde pendant la pièce : la troupe vers la salle, la salle vers la troupe. */
  regard(id: string): Vector3 | undefined {
    if (!this.enScene) return undefined
    return TROUPE.includes(id as Hero) ? new Vector3(0, 1.15, 3.2) : this.milieu()
  }
  milieu(): Vector3 { return new Vector3(0, 0.95, 0) }

  // ─── La pièce ──────────────────────────────────────────────────────────────────────────────────────────────────
  private ranger(): void {
    for (const n of NOMS) this.m[n].poser(0)
    this.pluie = this.chanson = -1
    this.objets.pluie.visible = false
    this.image(0)
  }
  /** Rideau fermé, l'affiche dessus. */
  afficher(p: Piece | null): void { if (this.montes) { this.ranger(); this.objets.afficher(p) } }

  /** La troupe se met en place derrière le rideau (dans le noir) : Margot est arrivée, la salle s'assoit. */
  installer(p: Piece, margot: Acteur): void {
    this.enScene = true
    if (!this.gens.has('margot')) this.prendre('margot', margot)
    this.ranger()
    this.objets.afficher(null)
    this.objets.planter(p.ou)
    this.m.vagues.poser(p.ou === 'mer' ? 1 : 0)
    const autres = TROUPE.filter((x) => x !== p.hero)
    this.humeurs.clear()
    for (const [id, a] of this.gens) {
      this.objets.groupe.add(a.b.racine)          // (Milo était peut-être à la table de l'auberge)
      a.b.racine.visible = true
      a.vie.libre = !TROUPE.includes(id as Hero)
      if (id === 'lucien') a.vie.tenir('somnoler', 0, 0.01)
      this.humeurs.set(id, { content: 0.6 })
    }
    this.placer(p.hero, HERO, PLANCHER)
    autres.forEach((id, i) => this.placer(id, COTES[i], PLANCHER))
    for (const [id, pl] of Object.entries(SALLE)) this.placer(id, pl)
  }
  /** Après la pièce (dans le noir) : la salle s'en va, Margot aussi, l'affiche est sur le rideau. */
  finir(p: Piece): void {
    this.enScene = false
    this.rendre.get('margot')?.()
    this.rendre.delete('margot')
    this.gens.delete('margot')
    for (const [id, a] of this.gens) reposer(id, a)
    this.attendre()
    this.afficher(p)
  }
  /** L'enfant passe la fin. */
  abreger(): void { this.passer?.() }

  /** Du lever de rideau aux bravos. */
  async jouer(p: Piece, regie: Regie): Promise<void> {
    // Passer la fin : ce qui restait à jouer attend pour toujours (plus rien ne bouge ni ne se dit), et la pièce est finie.
    let passe = false
    const fini = new Promise<void>((r) => (this.passer = () => { passe = true; r() }))
    const tantQue = <A extends unknown[]>(f: (...a: A) => Promise<void>) => (...a: A) => (passe ? new Promise<void>(() => {}) : f(...a).then(() => (passe ? new Promise<void>(() => {}) : undefined)))
    await Promise.race([this.derouler(p, { ...regie, dire: tantQue(regie.dire), attendre: tantQue(regie.attendre) }), fini])
    this.passer = null
    regie.lumiere('#000', 0, 0.3)
  }
  private async derouler(p: Piece, { dire, attendre, lumiere }: Regie): Promise<void> {
    const M = this.m, phrases = T.phrases(p).map(T.nue)
    const g = (id: string) => this.gens.get(id)!
    const geste = (id: string, nom: string, poids = 1) => void g(id).vie.jouer(nom, poids)
    const tenir = (id: string, pose: string, u: number, s = 0.4) => g(id).vie.tenir(pose, u, s)
    const humeur = (id: string, h: Record<string, number>) => this.humeurs.set(id, h)
    const tous = (f: (id: Hero) => void) => TROUPE.forEach(f)
    const parler = async (r: { qui: string; texte: string }) => { if (r.qui !== 'lucien' || !this.dort) geste(r.qui, r.qui === 'margot' ? 'trepigner' : 'oui', 0.7); await dire(r.qui, r.texte) }
    const endormir = (id: Hero, oui: boolean) => { if (id === 'lucien') { this.dort = oui; tenir(id, 'somnoler', oui ? 1 : 0, oui ? 1.4 : 0.15) } else tenir(id, 'triste', oui ? 0.8 : 0, 1.2); humeur(id, oui ? { endormi: 1 } : { surpris: 0.9 }) }
    this.dort = false

    // Les trois coups, le rideau.
    jouerSon('trois-coups')
    await attendre(1.6)
    jouerSon('rideau')
    M.rideau.aller(1, 1.3)
    await attendre(1.0)
    geste(p.hero, 'saluer')
    await dire('plume', phrases[0])

    // Le problème, dit très sérieusement. Lucien, lui, s'endort.
    if (p.probleme === 'cheval') geste(p.hero, 'non')
    if (p.probleme === 'soleil') { M.soleil.aller(1, 1.2); jouerSon('grince') }
    if (p.probleme === 'boite') { M.cadeau.aller(1, 1.1); jouerSon('scintille') }
    await dire('plume', phrases[1])
    humeur(p.hero, p.hero === 'lucien' ? { endormi: 0.55 } : p.probleme === 'boite' ? { surpris: 0.7 } : { triste: 0.9 })
    const plainte = T.PLAINTES[p.hero][p.probleme]
    await parler(plainte)
    if (p.hero === 'margot') { await attendre(0.35); await parler(plainte) }          // elle dit toujours sa réplique deux fois
    endormir('lucien', true)
    await attendre(1.5)

    // Tout à coup !
    jouerSon('tonnerre')
    lumiere('#FFFBEA', 0.75, 0.08)
    await attendre(0.16)
    lumiere('#FFFBEA', 0, 0.8)
    endormir('lucien', false)
    tous((id) => { geste(id, 'sursauter'); humeur(id, { surpris: 1 }) })
    await attendre(0.5)
    await dire(T.REVEIL.qui, T.REVEIL.texte)
    if (p.probleme === 'cheval') { M.cheval.aller(1, 1.6); jouerSon('roule') }
    if (p.probleme === 'soleil') { M.nuage.aller(1, 1.0); jouerSon('grince') }
    const recit = dire('plume', phrases[2])
    await attendre(0.9)
    if (p.probleme === 'soleil') { M.soleil.aller(0, 1.0); this.pluie = 0; this.objets.pluie.visible = true; jouerSon('ploc') }
    if (p.probleme === 'boite') { M.couvercle.aller(1, 0.35); M.ballon.aller(1, 1.8); jouerSon('boing') }
    await recit
    await attendre(0.4)
    const etonne = T.ETONNES[p.hero]
    if (etonne) await parler(etonne)
    tous((id) => humeur(id, { content: 1 }))
    geste(p.hero, 'joie')
    await attendre(1.4)

    // La fin.
    this.pluie = -1
    if (p.probleme !== 'cheval') M.nuage.aller(0, 0.8)
    if (p.fin === 'dodo') { M.lune.aller(1, 1.4); M.lit.aller(1, 1.2); M.vagues.aller(0, 0.8); lumiere('#1E2F55', 0.3, 1.5) }
    if (p.fin === 'voyage') { M.bateau.aller(1, 1.3); M.vagues.aller(1, 1.0); M.houle.aller(1, 1.5) }
    if (p.fin === 'voyage' || p.fin === 'dodo') { M.cheval.aller(0, 0.9); M.cadeau.aller(0, 0.9); if (p.fin === 'dodo') M.ballon.aller(0, 0.9) }
    await dire('plume', phrases[3])
    if (p.fin === 'musique') {
      jouerSon('air')
      this.chanson = 0
      tous((id) => { humeur(id, { content: 1 }); tenir(id, 'balancer', 0) })
      for (const r of T.FINALE.musique) { geste(r.qui, r.qui === 'margot' ? 'joie' : 'saluer'); await dire(r.qui, r.texte) }
      tous((id) => geste(id, 'joie', 0.9))
      jouerSon('air')
      await attendre(2.2)
    } else if (p.fin === 'dodo') {
      endormir('hector', true)
      endormir('margot', true)
      humeur('lucien', { surpris: 0.8, content: 0.4 })
      await attendre(1.4)
      geste('lucien', 'etirer')
      for (const r of T.FINALE.dodo) await dire(r.qui, r.texte)
      await attendre(0.8)
    } else {
      for (const r of T.FINALE.voyage) { geste(r.qui, 'joie'); await dire(r.qui, r.texte); await attendre(0.3); geste(r.qui, 'joie'); await dire(r.qui, r.texte) }
      geste('hector', 'saluer')
      await attendre(1.6)
    }

    // Rideau ! Il se rouvre, la troupe salue. Hector n'en finit pas.
    jouerSon('rideau')
    M.rideau.aller(0, 1.1)
    await attendre(1.3)
    lumiere('#1E2F55', 0, 0.6)
    for (const n of ['cheval', 'cadeau', 'couvercle', 'ballon', 'soleil', 'nuage', 'lune', 'lit', 'bateau', 'houle'] as const) M[n].poser(0)
    this.chanson = -1
    this.dort = false
    tous((id) => { tenir(id, 'triste', 0, 0.01); if (id === 'lucien') tenir(id, 'somnoler', 0, 0.01); humeur(id, { content: 1 }) })
    M.rideau.aller(1, 1.0)
    jouerSon('bravos')
    for (const id of ['milo', 'mila']) if (this.gens.has(id)) geste(id, 'joie')
    await attendre(0.9)
    geste('lucien', 'incliner')
    geste('margot', 'incliner')
    tenir('hector', 'pencher', 1, 0.7)
    tenir('hector', 'triste', 1, 0.7)          // la tête aussi : un très grand salut
    await attendre(2.6)
    geste('margot', 'joie')
    if (this.gens.has('milo')) { geste('milo', 'trepigner'); await dire(T.TROP_SALUER.qui, T.TROP_SALUER.texte) }
    tenir('hector', 'pencher', 0, 0.5)
    tenir('hector', 'triste', 0, 0.5)
    await attendre(0.6)
    jouerSon('bravos')
    for (const r of T.BRAVO) if (this.gens.has(r.qui)) { geste(r.qui, r.qui === 'hector' ? 'oui' : 'joie'); await dire(r.qui, r.texte) }
    M.rideau.aller(0, 1.0)
    jouerSon('rideau')
    await attendre(1.1)
  }
  private dort = false

  // ─── L'image ───────────────────────────────────────────────────────────────────────────────────────────────────
  image(dt: number): void {
    if (!this.montes) return
    this.horloge += dt
    const o = this.objets, M = this.m, t = this.horloge
    for (const n of NOMS) M[n].image(dt)
    o.ouvrir(M.rideau.k)
    // Ce qui monte par la trappe ou descend des cintres ; ce qui est rangé ne se dessine pas.
    const monter = (g: Object3D, k: number, bas: number, haut = 0) => { g.visible = k > 0.002; g.position.y = bas + (haut - bas) * k }
    const houle = M.houle.k * 0.04 * (1 + Math.sin(t * 2.1))          // (jamais sous le plancher)
    monter(o.vagues, M.vagues.k, -0.28)
    o.rangs[0].position.x = 0.07 * Math.sin(t * 1.5)
    o.rangs[1].position.x = -0.07 * Math.sin(t * 1.5 + 0.6)
    monter(o.cheval, M.cheval.k, -0.85)
    o.cheval.position.x = ACCESSOIRE[0] + 0.19 + 0.04 * Math.sin(t * 2.4) * M.cheval.k
    o.cheval.position.z = ACCESSOIRE[1]
    o.cheval.rotation.z = 0.03 * Math.sin(t * 4.8) * M.cheval.k
    for (const r of o.roues) r.rotation.y = -o.cheval.position.x / 0.05
    monter(o.cadeau, M.cadeau.k, -0.4)
    o.cadeau.position.x = ACCESSOIRE[0]
    o.cadeau.position.z = ACCESSOIRE[1]
    const c = M.couvercle.k
    o.couvercle.position.set(0.0, 0.26 + 0.3 * Math.sin(Math.PI * Math.min(1, c)) * (c < 1 ? 1 : 0), -0.0 - 0.24 * c)
    o.couvercle.rotation.x = -1.9 * c
    const b = M.ballon.k
    o.ballon.visible = b > 0.01
    o.ballon.scale.setScalar(0.3 + 0.7 * b)
    o.ballon.position.set(0.05 * Math.sin(t * 1.3) * b, 0.12 + 1.12 * b + 0.03 * Math.sin(t * 1.9) * b, 0)
    const pendre = (g: Object3D, k: number, x: number, y: number, z: number, penche = 0.05) => { g.visible = k > 0.002; g.position.set(x, y + 1.1 * (1 - k), z); g.rotation.z = penche * Math.sin(t * 1.7) * k }
    pendre(o.soleil, M.soleil.k, 0.52, 1.36, -0.45)
    pendre(o.nuage, M.nuage.k, 0.0, 1.4, 0.24, 0.03)
    pendre(o.lune, M.lune.k, -0.35, 1.5, -0.5, 0.02)
    monter(o.lit, M.lit.k, -0.95)
    o.lit.position.z = 0.36
    monter(o.bateau, M.bateau.k, -0.7, houle)
    o.bateau.position.z = 0.36
    o.bateau.rotation.z = 0.02 * M.houle.k * Math.cos(t * 2.1)
    monter(o.voile, M.bateau.k, -1.6, houle)
    o.voile.position.x = 0.34
    o.voile.position.z = -0.42
    // La pluie de carton : des gouttes qui tombent du nuage.
    if (this.pluie >= 0) {
      this.pluie += dt
      const mx = new Matrix4()
      for (let i = 0; i < o.pluie.count; i++) {
        const x = -0.42 + 0.84 * ((i * 0.618) % 1), z = 0.13 + 0.22 * ((i * 0.377) % 1), v = this.pluie * 0.9 - ((i * 0.137) % 1)
        // (Une goutte pas encore partie attend dans le nuage.)
        o.pluie.setMatrixAt(i, mx.makeTranslation(x, 1.42 * (1 - (v < 0 ? 0 : v % 1)), z))
      }
      o.pluie.instanceMatrix.needsUpdate = true
    } else o.pluie.visible = false
    // Les notes de musique montent en se balançant.
    if (this.chanson >= 0) this.chanson += dt
    o.notes.forEach((n, i) => {
      const u = this.chanson < 0 ? -1 : (this.chanson - i * 0.45) / 3.4
      n.visible = u > 0 && u % 1 < 0.97
      n.position.set(-0.95 + 0.38 * i + 0.06 * Math.sin(t * 2 + i), 0.75 + 0.95 * (((u % 1) + 1) % 1), 0.42)
      n.rotation.z = 0.25 * Math.sin(t * 2.6 + i)
    })
    // Dans le bateau, toute la troupe tangue.
    if (this.enScene) for (const id of TROUPE) { const p = this.places.get(id), a = this.gens.get(id); if (p && a) a.b.racine.position.y = p.y + houle }
  }
}

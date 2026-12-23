// Les petits mots du courrier du jour (src/adventure/courrier/jeu.ts, lot 2a) : ce qu'ils font apparaître dans le
// village, et le petit résultat qui se voit quand l'enfant a fait ce que dit le mot.
//   d2-1  des moineaux chantent en rang sur la barrière de l'aire de jeux, dans la rue ; touchés, ils s'envolent en ronde et reviennent ;
//   d3-1  le ballon de l'aire de jeux flotte dans la fontaine ; touché, il saute hors de l'eau et rebondit ;
//   d8-3  une dent par terre, près de la fontaine ; touchée, elle monte en tournant jusqu'à Plume ;
// Lot 2b, ceux qui disent une heure (la chose n'est là qu'à cette heure) :
//   d3-3  un voilier au large du quai ; touché, il vient s'amarrer ;   d8-1  des lunettes par terre, au bout du quai ;
//   d7p-1 un cadeau devant une porte de la rue ; touché, il s'ouvre ;  d5-1  Rosalie donne ses gâteaux ;
//   d6-3  Rosalie offre sa tarte et tout le monde chante ;             d4-3  l'histoire du Capitaine, en image ;
//   d5-3  la course avec Milo (tournee.ts, `course`) ;                 d2-3  Lucien, enfin réveillé (il saute de joie).
// Lot 2c : d1-1 le repas du mardi soir, servi sur la margelle ;  m-123-1 Barnabé remplit la sacoche ;
//   d9-1  une branche devant chez Lucien, qui s'envole ;  d9-3 un gros colis, porté à deux ;  d10-1 un téléphone sur les caisses ;
//   m-456-1 un verre d'eau ;  m-8910-1 les poissons d'Hector ;  m-3610-1 la guirlande et la chanson ;  d10-3 la ronde (tournee.ts).
// Les animaux du port (tournee.ts, VISITEURS) : d1-3 l'âne et son sac, d'où sortent pommes et carottes ;  d6-1 le cheval et le
//   chien galopent sur le quai (tournee.ts, `galop`).
//   d7-3  le sac de la poste : ses lettres s'envolent une à une vers le casier.
// Une chose n'est là que si son mot est dans la sacoche (ou fait aujourd'hui) ; rien ne brille, rien ne la désigne.
// Les modèles sont ceux du décor (clonés) ; la dent et les enveloppes, quelques formes simples.
import { DoubleSide, SplineCurve, BoxGeometry, CanvasTexture, CatmullRomCurve3, ConeGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Raycaster, SphereGeometry, LatheGeometry, Vector2, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3, type BufferGeometry, type Object3D } from 'three'
import { jouerSon, type Son } from './farces'
import type { ObjetLieu } from './navigation'

/** Ce que la page prête d'un décor monté. */
export interface DecorPrete { groupe: Group; objet(nom: string): ObjetLieu | undefined }

const CHANT = 'courrier.d2-1', BALLON = 'courrier.d3-1', LETTRES = 'courrier.d7-3', DENT = 'courrier.d8-3'
const EAU = new Vector3(0.28, 0.2, 0.4)              // où flotte le ballon (repère de la fontaine)
const SEC = new Vector3(1.75, 0, 0.75)               // où il s'arrête (repère de la place)
const PAR_TERRE = new Vector3(1.45, 0.01, 0.1)       // la dent (repère de la place)
const VOILIER = 'courrier.d3-3', GATEAU = 'courrier.d5-1', CADEAU = 'courrier.d7p-1', LUNETTES = 'courrier.d8-1', HISTOIRE = 'courrier.d4-3', TARTE = 'courrier.d6-3'
const FESTIN = 'courrier.d1-1', REMPLIR = 'courrier.m-123-1', BRANCHE = 'courrier.d9-1', COLIS = 'courrier.d9-3', TELEPHONE = 'courrier.d10-1', VERRE = 'courrier.m-456-1', POISSONS = 'courrier.m-8910-1', ANNEE = 'courrier.m-3610-1', ANE = 'courrier.d1-3'
/** Les modèles de l'atelier à charger (tournee.ts, `chargerObjets`) : la tarte, le voilier, puis les gâteaux. */
export const GATEAUX = ['gourmandise_tarte', 'quai_voilier', 'gourmandise_chou', 'gourmandise_brioche', 'gourmandise_sable', 'tempete_branche', 'colis', 'quai_poisson', 'pomme']
const MARGELLE = { r: 0.69, y: 0.4 }                  // le bord de la fontaine (son repère)
const DEVANT_LUCIEN = new Vector3(-5.0, 0.12, -0.95)  // la branche (repère de la rue)
const COLIS_ICI = new Vector3(0.95, 0, 0.55), COLIS_RANGE = new Vector3(0.98, 0, -0.39)   // le gros colis (repère de la poste)
const SUR_LES_CAISSES = new Vector3(1.03, 0.28, -0.485)   // le téléphone (repère du quai)
const SAC_DE_L_ANE = new Vector3(-1.32, 0, 0.02)       // contre lui (repère du quai ; lui : tournee.ts, VISITEURS)
const AU_LARGE = new Vector3(2.6, 0, -6.5), A_QUAI = new Vector3(2.9, 0, -2.9)      // le voilier (repère du quai)
const DEVANT_LA_PORTE = new Vector3(2.35, 0, -1.6)  // le cadeau (repère de la rue)
const AU_BOUT = new Vector3(-4.12, 0.02, 0.72)        // les lunettes (repère du quai)
const lisse = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x) }

interface Oiseau { o: Object3D; repos: Vector3; phase: number }

export class PetitsMots {
  private ballon: Object3D | null = null
  private ballonDuParc: Object3D | null = null
  private dent: Group | null = null
  private choeur: Group | null = null
  private moineaux: Oiseau[] = []
  private notes: Sprite[] = []
  private plis: Mesh[] = []
  private jeu: { t: number; duree: number; image: (u: number, t: number) => void; tenir: () => void } | null = null
  private cui = 1
  private aSec = false
  /** Une copie d'un modèle de GATEAUX (donné par la page). */
  neuf: ((nom: string) => Group) | null = null
  private voilier: Object3D | null = null
  private cadeau: { g: Group; couvercle: Group } | null = null
  private lunettes: Group | null = null
  private festin: Object3D[] = []
  private branche: Object3D | null = null
  private colis: Object3D | null = null
  private telephone: { g: Group; combine: Group } | null = null
  private guirlande: Group | null = null
  private sacDeLAne: Object3D | null = null
  constructor(private muet: boolean) {}
  private son(s: Son): void { if (!this.muet) jouerSon(s) }

  /** La chose de ce nom, si un petit mot l'a posée. */
  objet(nom: string): ObjetLieu | undefined { const o = ({ dent: this.dent, moineaux: this.choeur, voilier: this.voilier, cadeau: this.cadeau?.g, lunettes: this.lunettes, branche: this.branche, 'gros-colis': this.colis, telephone: this.telephone?.g } as Record<string, Object3D | null | undefined>)[nom]; return o?.visible ? { racine: o } : undefined }

  /**
   * Met le village d'accord avec la sacoche : `decors` par clé (« place », « rue »), les mots en main, ceux faits
   * aujourd'hui, où l'on est, s'il fait soir, le jour de la semaine. À appeler après chaque pas ; ne monte chaque chose qu'une fois.
   */
  maj(decors: ReadonlyMap<string, DecorPrete>, enMain: ReadonlySet<string>, faits: ReadonlySet<string>, lieu: string, soir: boolean, jour: string): void {
    const place = decors.get('place'), rue = decors.get('rue')
    if (this.jeu) return
    const modele = rue?.objet('ballon')?.racine, bassin = place?.objet('fontaine')?.racine
    if (place && modele && bassin && !this.ballon && enMain.has(BALLON)) {
      this.ballonDuParc = modele
      this.ballon = modele.clone(true)
      this.ballon.scale.setScalar(1.5)
      place.groupe.add(this.ballon)
    }
    if (this.ballon && bassin) {
      this.aSec = faits.has(BALLON)
      this.ballon.visible = enMain.has(BALLON) || this.aSec
      this.ballonDuParc!.visible = !this.ballon.visible          // c'est le même : il n'est pas à deux endroits
      this.ballon.position.copy(this.aSec ? SEC : EAU.clone().add(bassin.position))
    }
    if (place && !this.dent && enMain.has(DENT)) place.groupe.add((this.dent = faireDent()))
    if (this.dent) { this.dent.visible = enMain.has(DENT); this.dent.position.copy(PAR_TERRE); this.dent.scale.setScalar(1) }
    const quai = decors.get('quai')
    if (quai && !this.voilier && this.neuf && enMain.has(VOILIER)) quai.groupe.add((this.voilier = this.neuf('quai_voilier')))
    if (this.voilier) {
      // Vu du quai seulement : au bout du quai, on ne pourrait pas l'accueillir.
      this.voilier.visible = lieu === 'port.quai' && ((enMain.has(VOILIER) && !soir) || faits.has(VOILIER))
      this.voilier.position.copy(faits.has(VOILIER) ? A_QUAI : AU_LARGE)
      this.voilier.rotation.y = faits.has(VOILIER) ? Math.PI : CAP_LARGE
    }
    if (rue && !this.cadeau && enMain.has(CADEAU)) rue.groupe.add((this.cadeau = faireCadeau()).g)
    if (this.cadeau) {
      this.cadeau.g.visible = (enMain.has(CADEAU) && !soir) || faits.has(CADEAU)
      this.cadeau.couvercle.visible = !faits.has(CADEAU)
    }
    if (quai && !this.lunettes && enMain.has(LUNETTES)) quai.groupe.add((this.lunettes = faireLunettes()))
    if (this.lunettes) { this.lunettes.visible = enMain.has(LUNETTES) && !soir; this.lunettes.position.copy(AU_BOUT); this.lunettes.scale.setScalar(1.35) }
    const poste = decors.get('poste')
    if (place && bassin && this.neuf && !this.festin.length && enMain.has(FESTIN)) for (let i = 0; i < 6; i++) {
      // Sur le devant de la margelle, face à nous.
      const o = this.neuf(GATEAUX[[0, 2, 3, 0, 4, 3][i]]), a = Math.PI * (0.06 + 0.176 * i)
      o.position.set(bassin.position.x + MARGELLE.r * Math.cos(a), MARGELLE.y, bassin.position.z + MARGELLE.r * Math.sin(a))
      o.rotation.y = i
      o.scale.setScalar(1.7)
      place.groupe.add(o)
      this.festin.push(o)
    }
    for (const o of this.festin) { o.visible = soir && ((enMain.has(FESTIN) && jour === 'mardi') || faits.has(FESTIN)); o.position.y = MARGELLE.y }
    if (rue && this.neuf && !this.branche && enMain.has(BRANCHE)) rue.groupe.add((this.branche = this.neuf('tempete_branche')))
    if (this.branche) { this.branche.visible = enMain.has(BRANCHE); this.branche.position.copy(DEVANT_LUCIEN); this.branche.rotation.set(0, 0.25, 0); this.branche.scale.setScalar(0.7) }
    if (poste && this.neuf && !this.colis && enMain.has(COLIS)) poste.groupe.add((this.colis = this.neuf('colis')))
    if (this.colis) { this.colis.visible = enMain.has(COLIS) || faits.has(COLIS); this.colis.position.copy(faits.has(COLIS) ? COLIS_RANGE : COLIS_ICI); this.colis.rotation.set(0, -0.3, 0); this.colis.scale.setScalar(1.7) }
    if (quai && !this.telephone && enMain.has(TELEPHONE)) quai.groupe.add((this.telephone = faireTelephone()).g)
    if (this.telephone) this.telephone.g.visible = (enMain.has(TELEPHONE) && !soir) || faits.has(TELEPHONE)
    if (quai && !this.sacDeLAne && enMain.has(ANE)) quai.groupe.add((this.sacDeLAne = faireSac()))
    if (this.sacDeLAne) { this.sacDeLAne.visible = (enMain.has(ANE) && jour === 'mardi') || faits.has(ANE); this.sacDeLAne.position.copy(SAC_DE_L_ANE); this.sacDeLAne.rotation.set(0, 0.4, 0) }
    if (place && !this.guirlande && enMain.has(ANNEE)) place.groupe.add((this.guirlande = faireGuirlande()))
    if (this.guirlande) this.guirlande.visible = soir && (enMain.has(ANNEE) || faits.has(ANNEE))
    const moineau = rue?.objet('moineau.0')?.racine
    if (rue && moineau && !this.choeur && enMain.has(CHANT)) this.percher(rue.groupe, moineau)
    for (const m of this.moineaux) { m.o.visible = enMain.has(CHANT) || faits.has(CHANT); m.o.position.copy(m.repos) }
    for (const n of this.notes) n.visible = false
  }

  /** Des moineaux en rang SUR la barrière de l'aire de jeux : un rayon tiré d'en haut trouve le dessus de chaque planche. */
  private percher(rue: Group, modele: Object3D): void {
    rue.updateWorldMatrix(true, true)
    const r = new Raycaster(), g = (this.choeur = new Group()), bas = new Vector3(0, -1, 0)
    g.name = 'moineaux'
    for (const x of [0.5, 0.74, 0.98, 1.22, -1.75, -1.45, -1.15]) {
      let haut: Vector3 | null = null
      for (const dx of [-0.06, -0.03, 0, 0.03, 0.06]) {
        r.set(rue.localToWorld(new Vector3(x + dx, 1.1, -2.2)), bas)
        const p = r.intersectObject(rue, true).find((h) => h.point.y > 0.15)?.point
        if (p && (!haut || p.y > haut.y)) haut = p.clone()
      }
      if (!haut) continue
      const o = modele.clone(true), repos = rue.worldToLocal(haut)
      o.scale.setScalar(2)
      o.position.copy(repos)
      o.rotation.set(0, -Math.PI / 2 + 0.5 * Math.sin(x * 9), 0)
      g.add(o)
      this.moineaux.push({ o, repos, phase: this.moineaux.length * 1.3 })
    }
    for (let i = 0; i < 3; i++) { const n = noteDeMusique(i); g.add(n); this.notes.push(n) }
    rue.add(g)
  }

  /** Le petit résultat du mot `cle` ; `plume` : où est sa tête, dans le monde ; `lui` : celle de la personne touchée. Tenu quand il est fini. */
  jouer(cle: string, d: DecorPrete, plume: () => Vector3, lui?: () => Vector3): Promise<void> {
    if (cle === VOILIER && this.voilier) {
      const o = this.voilier, de = o.position.clone()
      this.son('fiou')
      return this.lancer(4.2, (u, t) => {
        const k = lisse(u)
        o.position.lerpVectors(de, A_QUAI, k)
        o.position.x -= 0.7 * Math.sin(Math.PI * k)          // par l’eau libre, pas derrière les cabanes
        o.rotation.y = CAP_LARGE + (Math.PI - CAP_LARGE) * lisse((u - 0.35) / 0.65)
        o.rotation.z = 0.05 * Math.sin(t * 2.6)
      }).then(() => this.son('ding'))
    }
    if (cle === CADEAU && this.cadeau) {
      const { g, couvercle } = this.cadeau, etoiles = Array.from({ length: 9 }, (_, i) => etoile(i))
      for (const e of etoiles) g.add(e)
      this.son('scintille')
      return this.lancer(2.6, (u) => {
        couvercle.position.y = COUVERCLE + 0.9 * lisse(u / 0.45)
        couvercle.rotation.z = 2.4 * lisse(u / 0.6)
        couvercle.scale.setScalar(Math.max(0.001, 1 - lisse((u - 0.45) / 0.3)))
        etoiles.forEach((e, i) => {
          const w = Math.max(0, (u - 0.12) / 0.88), a = i * 2.4
          e.position.set(Math.cos(a) * 0.55 * w, 0.3 + 1.5 * w - 0.9 * w * w + 0.12 * (i % 3), Math.sin(a) * 0.35 * w)
          e.material.opacity = Math.sin(Math.PI * Math.min(1, w))
        })
      }).then(() => { for (const e of etoiles) jeter(e); couvercle.position.y = COUVERCLE; couvercle.rotation.z = 0; couvercle.scale.setScalar(1); couvercle.visible = false })
    }
    if (cle === LUNETTES && this.lunettes) {
      const o = this.lunettes, de = o.position.clone(), but = d.groupe.worldToLocal(plume())
      but.y += 0.28
      this.son('scintille')
      return this.lancer(1.9, (u) => {
        o.position.lerpVectors(de, but, lisse(u / 0.5))
        o.rotation.y = 0.5 + u * 6.8
        o.scale.setScalar(u < 0.8 ? 1.35 + 0.15 * lisse(u / 0.5) : 1.5 * (1 - lisse((u - 0.8) / 0.2)) + 0.001)
      }).then(() => { o.visible = false; o.rotation.set(0, 0.5, 0) })
    }
    if (cle === GATEAU && lui && this.neuf) return this.passer(d, lui, plume, Array.from({ length: 8 }, (_, i) => this.neuf!(GATEAUX[2 + (i % 3)])), 1.6)
    if (cle === TARTE && lui && this.neuf) {
      const notes = [0, 1, 2, 3].map(noteDeMusique), chezLui = d.groupe.worldToLocal(lui()), chezElle = d.groupe.worldToLocal(plume())
      for (const n of notes) d.groupe.add(n)
      this.son('chanson')
      return this.passer(d, lui, plume, [this.neuf('gourmandise_tarte')], 2.4, 3.6, (t) => notes.forEach((n, i) => {
        const w = (t * 0.55 + i / 4) % 1
        n.visible = true
        n.position.copy(i % 2 ? chezLui : chezElle).add(new Vector3(0.16 * Math.sin(t * 3 + i), 0.25 + 0.7 * w, 0.1))
        n.material.opacity = Math.sin(Math.PI * w)
      })).then(() => { for (const n of notes) jeter(n) })
    }
    if (cle === FESTIN && this.festin.length) {
      this.son('chanson')
      let sauts = 0
      return this.lancer(3.2, (_, t) => {
        if (t > sauts * 0.5) { sauts++; this.son('pouf') }
        // Les plats sautent l'un après l'autre, comme une vague.
        this.festin.forEach((o, i) => { o.position.y = MARGELLE.y + 0.22 * Math.max(0, Math.sin(t * 4 - i * 0.7)) * Math.min(1, (3.2 - t) * 2) })
      })
    }
    if (cle === REMPLIR && lui) {
      const papier = new MeshStandardMaterial({ color: '#FFF6DC', roughness: 0.9 }), forme = new BoxGeometry(0.17, 0.006, 0.11)
      const plis = Array.from({ length: 9 }, () => { const g = new Group(), m = new Mesh(forme, papier); m.rotation.x = 1.1; m.castShadow = true; g.add(m); return g })
      const sacoche = () => plume().add(new Vector3(0, -0.3, 0))
      return this.passer(d, lui, sacoche, plis, 1, 3.4).then(() => { forme.dispose(); papier.dispose() })
    }
    if (cle === BRANCHE && this.branche) {
      const o = this.branche, de = o.position.clone()
      this.son('fiou')
      return this.lancer(2.6, (u, t) => {
        // Soulevée d'abord, puis emportée par-dessus les toits.
        const k = lisse(u / 0.35), w = Math.max(0, (u - 0.35) / 0.65)
        o.position.set(de.x + 5 * w * w, de.y + 0.7 * k + 4.5 * w * w, de.z)
        o.rotation.z = 0.12 * Math.sin(t * 9) * k + 2.5 * w * w
        o.scale.setScalar(0.7 * (1 - lisse((u - 0.75) / 0.25)) + 0.001)
      }).then(() => { o.visible = false })
    }
    if (cle === COLIS && this.colis) {
      const o = this.colis
      let pose = -1
      return this.lancer(2.7, (u) => {
        // Trois petits bonds lourds jusqu'au mur.
        const x = Math.min(2.999, u * 3), i = Math.floor(x), w = x - i
        if (i !== pose) { pose = i; this.son('toc') }
        o.position.lerpVectors(COLIS_ICI, COLIS_RANGE, (i + lisse(w)) / 3).y = 0.2 * Math.sin(Math.PI * w)
        o.rotation.z = 0.08 * Math.sin(Math.PI * 2 * w)
      }).then(() => { o.rotation.z = 0; this.son('pouf') })
    }
    if (cle === TELEPHONE && this.telephone) {
      const { g, combine } = this.telephone, de = combine.position.clone(), but = g.worldToLocal(plume()).add(new Vector3(0, 0, 0.1))
      let coups = 0
      return this.lancer(3.4, (_, t) => {
        // Il sonne deux fois, puis le combiné vient à l'oreille de Plume et repart.
        if (coups < 2 && t > coups * 0.6) { coups++; this.son('ding') }
        const k = lisse((t - 1.2) / 0.6) * (1 - lisse((t - 2.8) / 0.6))
        combine.position.lerpVectors(de, but, k).y += t < 1.2 ? 0.012 * Math.abs(Math.sin(t * 40)) : 0.15 * Math.sin(Math.PI * k)
        combine.rotation.z = 1.2 * k
      }).then(() => { combine.position.copy(de); combine.rotation.z = 0 })
    }
    if (cle === ANE && this.sacDeLAne && this.neuf) {
      const sac = this.sacDeLAne, haut = () => sac.getWorldPosition(new Vector3()).add(new Vector3(0, 0.45, 0))
      this.son('hihan')
      return this.passer(d, haut, plume, Array.from({ length: 8 }, (_, i) => (i % 2 ? faireCarotte() : this.neuf!('pomme'))), 1.5, 3.2, (t) => { sac.rotation.z = 0.05 * Math.sin(t * 16) * Math.max(0, 1 - t / 2.4) }).then(() => { sac.rotation.z = 0 })
    }
    if (cle === VERRE && lui) return this.passer(d, lui, plume, [faireVerre()], 1.5, 2)
    if (cle === POISSONS && lui && this.neuf) return this.passer(d, lui, plume, [0, 1, 2].map(() => this.neuf!('quai_poisson')), 2.2, 2.4)
    if (cle === ANNEE && lui) {
      const notes = [0, 1, 2, 3, 4, 5].map(noteDeMusique), etoiles = Array.from({ length: 14 }, (_, i) => etoile(i)), milieu = d.groupe.worldToLocal(lui()).add(d.groupe.worldToLocal(plume())).multiplyScalar(0.5)
      for (const x of [...notes, ...etoiles]) d.groupe.add(x)
      this.son('chanson')
      return this.lancer(4, (u, t) => {
        notes.forEach((n, i) => {
          const w = (t * 0.5 + i / 6) % 1, a = i * 1.05
          n.visible = true
          n.position.copy(milieu).add(new Vector3(1.3 * Math.cos(a) + 0.1 * Math.sin(t * 3 + i), 0.2 + 0.9 * w, 0.6 * Math.sin(a)))
          n.material.opacity = Math.sin(Math.PI * w) * Math.min(1, (1 - u) * 5)
        })
        etoiles.forEach((e, i) => {
          const w = (u * 1.6 + i / 14) % 1, a = i * 2.4
          e.position.copy(milieu).add(new Vector3(1.9 * Math.cos(a) * (0.4 + w), 1.6 - 1.7 * w, 0.8 * Math.sin(a)))
          e.material.opacity = Math.sin(Math.PI * w) * Math.min(1, (1 - u) * 5)
        })
      }).then(() => { for (const x of [...notes, ...etoiles]) jeter(x) })
    }
    if (cle === HISTOIRE && lui) {
      const s = imageDeLHistoire(), ou = d.groupe.worldToLocal(lui()).add(new Vector3(0.1, 0.75, 0))
      d.groupe.add(s)
      this.son('chanson')
      return this.lancer(3.4, (u, t) => {
        const k = Math.max(0.001, lisse(Math.min(u, 1 - u) / 0.15))
        s.position.copy(ou).y += 0.03 * Math.sin(t * 2)
        s.scale.set(1.25 * k, 0.8 * k, 1)
      }).then(() => jeter(s))
    }
    if (cle === BALLON && this.ballon) {
      const b = this.ballon, de = b.position.clone()
      this.son('plouf')
      let rebond = 0
      return this.lancer(2.1, (u) => {
        // Un grand saut hors de l'eau, puis deux rebonds de plus en plus petits.
        const [k, w, haut] = u < 0.5 ? [0, u / 0.5, 1.15] : u < 0.8 ? [1, (u - 0.5) / 0.3, 0.38] : [2, (u - 0.8) / 0.2, 0.12]
        if (k !== rebond) { rebond = k; this.son('boing') }
        const loin = [0, 0.7, 0.92, 1][k] + ([0.7, 0.22, 0.08][k]) * w
        b.position.lerpVectors(de, SEC, loin)
        b.position.y = (k ? 0 : de.y * (1 - w)) + haut * 4 * w * (1 - w)
        b.rotation.z = -loin * 7
      })
    }
    if (cle === DENT && this.dent) {
      const o = this.dent, de = o.position.clone(), but = d.groupe.worldToLocal(plume())
      but.y += 0.42
      this.son('scintille')
      return this.lancer(1.9, (u) => {
        // Elle monte d'abord, puis vient au-dessus de la tête (tout droit, elle passait au travers de Plume).
        o.position.lerpVectors(de, but, lisse((u - 0.2) / 0.3))
        o.position.y = de.y + (but.y - de.y) * lisse(u / 0.3)
        o.rotation.y = u * 9
        o.scale.setScalar(u < 0.8 ? 1 + 0.4 * lisse(u / 0.5) : 1.4 * (1 - lisse((u - 0.8) / 0.2)) + 0.001)
      }).then(() => { o.visible = false; o.rotation.set(0, 0, 0) })
    }
    if (cle === CHANT && this.moineaux.length) {
      this.son('cui')
      this.son('flap')
      let chants = 0
      return this.lancer(3.4, (u, t) => {
        if (t > (chants + 1) * 0.6) { chants++; this.son('cui') }
        const k = lisse(Math.min(u, 1 - u) / 0.2)                // décoller, tourner, se reposer
        for (const m of this.moineaux) {
          const a = m.phase + u * Math.PI * 4, ronde = new Vector3(-0.3 + Math.cos(a) * 1.1, 1.35 + 0.25 * Math.sin(a * 2 + m.phase), -1.5 + Math.sin(a) * 0.7)
          m.o.position.lerpVectors(m.repos, ronde, k)
          m.o.position.y += k * 0.06 * Math.sin(t * 26 + m.phase)
          if (k > 0.05) m.o.rotation.y = -a - Math.PI / 2
        }
      })
    }
    if (cle === LETTRES) {
      const sac = d.objet('sac')?.racine, casier = d.objet('casier')?.racine
      if (!sac || !casier) return Promise.resolve()
      const papier = new MeshStandardMaterial({ color: '#FFF6DC', roughness: 0.9 })
      this.plis = Array.from({ length: 8 }, () => { const m = new Mesh(new BoxGeometry(0.17, 0.006, 0.11), papier); m.castShadow = true; m.visible = false; d.groupe.add(m); return m })
      const de = d.groupe.worldToLocal(sac.getWorldPosition(new Vector3())).add(new Vector3(0, 0.42, 0))
      const vers = d.groupe.worldToLocal(casier.getWorldPosition(new Vector3())).add(new Vector3(0, 0.95, 0.12))
      let partis = 0
      return this.lancer(2.8, (_, t) => this.plis.forEach((m, i) => {
        const w = (t - i * 0.24) / 0.95
        m.visible = w > 0 && w < 1
        if (w > 0 && i === partis) { partis++; this.son('flap') }
        if (!m.visible) return
        m.position.lerpVectors(de, vers, lisse(w)).add(new Vector3(((i % 4) - 1.5) * 0.12 * w, 0.55 * Math.sin(Math.PI * w) + (i % 2) * 0.12 * w, 0))
        m.rotation.set(1.2 * w, i + w * 4, 0.4 * Math.sin(w * 9))
      })).then(() => { for (const m of this.plis) { m.removeFromParent(); m.geometry.dispose() } papier.dispose(); this.plis = [] })
    }
    return Promise.resolve()
  }
  /** Des gourmandises passent en cloche de la personne à Plume, l'une après l'autre. */
  private passer(d: DecorPrete, lui: () => Vector3, plume: () => Vector3, objets: Group[], taille: number, duree = 3, plus?: (t: number) => void): Promise<void> {
    const de = d.groupe.worldToLocal(lui()).add(new Vector3(0, -0.15, 0.12)), a = d.groupe.worldToLocal(plume()).add(new Vector3(0, -0.12, 0.12))
    for (const o of objets) { o.visible = false; d.groupe.add(o) }
    let partis = 0
    return this.lancer(duree, (_, t) => {
      objets.forEach((o, i) => {
        const w = (t - i * 0.24) / 1.2
        o.visible = w > 0 && w < 1
        if (w > 0 && i === partis) { partis++; this.son('pouf') }
        if (!o.visible) return
        o.position.lerpVectors(de, a, lisse(w)).y += 0.75 * Math.sin(Math.PI * w)
        o.rotation.y = w * 5 + i
        o.scale.setScalar(taille * Math.min(1, w * 6, (1 - w) * 6) + 0.001)
      })
      plus?.(t)
    }).then(() => { for (const o of objets) o.removeFromParent() })
  }
  private lancer(duree: number, image: (u: number, t: number) => void): Promise<void> {
    return new Promise((tenir) => (this.jeu = { t: 0, duree, image, tenir }))
  }

  /** À chaque image. `dansLaRue` : on y est, on entend donc les moineaux ; `calme` : personne ne parle. */
  image(t: number, dt: number, dansLaRue: boolean, calme: boolean): void {
    const j = this.jeu
    if (j) {
      j.t += dt
      j.image(Math.min(1, j.t / j.duree), Math.min(j.t, j.duree))
      if (j.t >= j.duree) { this.jeu = null; j.tenir() }
      return
    }
    if (this.ballon?.visible && !this.aSec) { this.ballon.rotation.z = 0.12 * Math.sin(t * 1.3); this.ballon.rotation.x = 0.1 * Math.sin(t * 0.9) }
    if (this.voilier?.visible) { this.voilier.position.y = 0.03 * Math.sin(t * 1.1); this.voilier.rotation.z = 0.035 * Math.sin(t * 0.9) }
    if (!this.moineaux[0]?.o.visible) return
    for (const m of this.moineaux) m.o.position.y = m.repos.y + 0.05 * Math.abs(Math.sin(t * 5 + m.phase))
    // Des notes montent des moineaux : le bruit se voit aussi quand le son est coupé.
    this.notes.forEach((n, i) => {
      const u = (t * 0.45 + i / 3) % 1, m = this.moineaux[(i * 2) % this.moineaux.length]
      n.visible = dansLaRue
      n.position.copy(m.repos).add(new Vector3(0.1 * Math.sin(t * 2 + i), 0.3 + u * 0.6, 0.1))
      n.material.opacity = Math.sin(Math.PI * u)
    })
    if (!dansLaRue || !calme) return
    this.cui -= dt
    if (this.cui <= 0) { this.cui = 1.1 + 0.9 * Math.abs(Math.sin(t)); this.son('cui') }
  }
}

/** Une dent de lait, ronde et blanche, couchée sur le pavé. */
function faireDent(): Group {
  const g = new Group(), corps = new Group(), ivoire = new MeshStandardMaterial({ color: '#FFFDF4', roughness: 0.35 })
  g.name = 'dent'
  const boule = new SphereGeometry(0.1, 20, 14)
  // La couronne à deux bosses, puis deux racines bien écartées : de loin, c'est l'écart qui dit « une dent ».
  for (const [x, y, sx, sy, a] of [[-0.05, 0.2, 0.85, 0.85, 0], [0.05, 0.2, 0.85, 0.85, 0], [-0.07, 0.09, 0.5, 1, -0.2], [0.07, 0.09, 0.5, 1, 0.2]]) {
    const m = new Mesh(boule, ivoire)
    m.position.set(x, y, 0)
    m.scale.set(sx, sy, 0.62)
    m.rotation.z = a
    m.castShadow = true
    corps.add(m)
  }
  corps.rotation.z = 0.25
  g.add(corps)
  return g
}

/** Un gros sac de jute, debout, ouvert, une corde au col ; une pomme et deux carottes en dépassent. */
function faireSac(): Group {
  const g = new Group(), jute = new MeshStandardMaterial({ color: '#C9A56B', roughness: 0.95, side: DoubleSide }), corde = new MeshStandardMaterial({ color: '#7A5630', roughness: 0.9 })
  g.name = 'sac-de-l-ane'
  const profil = [[0, 0], [0.13, 0], [0.175, 0.04], [0.19, 0.14], [0.175, 0.25], [0.125, 0.33], [0.12, 0.35], [0.155, 0.42]].map(([x, y]) => new Vector2(x, y))
  const toile = new Mesh(new LatheGeometry(new SplineCurve(profil).getPoints(28), 28), jute), lien = new Mesh(new TorusGeometry(0.123, 0.012, 8, 28), corde)
  lien.rotation.x = Math.PI / 2
  lien.position.y = 0.342
  const pomme = new Mesh(new SphereGeometry(0.06, 18, 14), new MeshStandardMaterial({ color: '#D8392F', roughness: 0.4 }))
  pomme.position.set(0.04, 0.4, 0.05)
  g.add(toile, lien, pomme)
  for (const [x, z, a] of [[-0.05, 0.03, 0.3], [-0.01, -0.06, -0.15]]) { const c = faireCarotte(); c.scale.setScalar(1.3); c.position.set(x, 0.4, z); c.rotation.z = a; g.add(c) }
  for (const o of [toile, lien, pomme]) o.castShadow = o.receiveShadow = true
  return g
}
/** Une carotte et ses fanes. */
function faireCarotte(): Group {
  const g = new Group(), racine = new Mesh(new ConeGeometry(0.03, 0.17, 14), new MeshStandardMaterial({ color: '#EE8A2F', roughness: 0.7 })), vert = new MeshStandardMaterial({ color: '#5E9A3C', roughness: 0.8 })
  racine.rotation.x = Math.PI
  racine.castShadow = true
  g.add(racine)
  for (const a of [-0.45, 0, 0.45]) { const f = new Mesh(new ConeGeometry(0.009, 0.08, 6), vert); f.position.set(0.03 * a, 0.115, 0); f.rotation.z = -a; g.add(f) }
  return g
}

/** Le voilier, au large : la proue vers nous, un peu de côté. */
const CAP_LARGE = -2.2
const COUVERCLE = 0.3
/** Un paquet rouge à ruban doré, et son couvercle à part (il s'ouvre). */
function faireCadeau(): { g: Group; couvercle: Group } {
  const g = new Group(), couvercle = new Group()
  const rouge = new MeshStandardMaterial({ color: '#D8483E', roughness: 0.7 }), or = new MeshStandardMaterial({ color: '#F2C14E', roughness: 0.5 })
  const bloc = (ou: Group, m: MeshStandardMaterial, l: number, h: number, p: number, y: number) => { const b = new Mesh(new BoxGeometry(l, h, p), m); b.position.y = y; b.castShadow = b.receiveShadow = true; ou.add(b) }
  g.name = 'cadeau'
  bloc(g, rouge, 0.4, 0.3, 0.4, 0.15)
  bloc(g, or, 0.08, 0.302, 0.406, 0.15)
  bloc(g, or, 0.406, 0.302, 0.08, 0.15)
  bloc(couvercle, rouge, 0.44, 0.08, 0.44, 0.03)
  bloc(couvercle, or, 0.08, 0.084, 0.446, 0.03)
  bloc(couvercle, or, 0.446, 0.084, 0.08, 0.03)
  for (const s of [-1, 1]) {
    const b = new Mesh(new TorusGeometry(0.075, 0.022, 10, 20), or)
    b.position.set(s * 0.075, 0.13, 0)
    b.rotation.z = s * 0.4
    b.castShadow = true
    couvercle.add(b)
  }
  couvercle.position.y = COUVERCLE
  g.add(couvercle)
  g.position.copy(DEVANT_LA_PORTE)
  g.rotation.y = 0.35
  return { g, couvercle }
}

/** Des lunettes rondes, posées par terre, les branches repliées derrière. */
function faireLunettes(): Group {
  const g = new Group(), monture = new MeshStandardMaterial({ color: '#8A2F2A', roughness: 0.45 }), verre = new MeshStandardMaterial({ color: '#CFEFFF', roughness: 0.1, transparent: true, opacity: 0.55 })
  g.name = 'lunettes'
  for (const s of [-1, 1]) {
    const cercle = new Mesh(new TorusGeometry(0.085, 0.017, 10, 28), monture), v = new Mesh(new SphereGeometry(0.08, 20, 10), verre)
    cercle.position.set(s * 0.115, 0.095, 0)
    v.position.copy(cercle.position)
    v.scale.z = 0.12
    const branche = new Mesh(new BoxGeometry(0.018, 0.018, 0.22), monture)
    branche.position.set(s * 0.2, 0.11, -0.11)
    cercle.castShadow = branche.castShadow = true
    g.add(cercle, v, branche)
  }
  const pont = new Mesh(new BoxGeometry(0.07, 0.018, 0.018), monture)
  pont.position.set(0, 0.11, 0)
  g.add(pont)
  g.rotation.y = 0.5
  return g
}

/** Un vieux téléphone rouge : le socle, le cadran, et le combiné à part (il se décroche). */
function faireTelephone(): { g: Group; combine: Group } {
  const g = new Group(), combine = new Group(), rouge = new MeshStandardMaterial({ color: '#C8322B', roughness: 0.4 }), creme = new MeshStandardMaterial({ color: '#FFF6E5', roughness: 0.6 }), noir = new MeshStandardMaterial({ color: '#33261C', roughness: 0.6 })
  const pose = (ou: Group, forme: BufferGeometry, m: MeshStandardMaterial, x: number, y: number, z: number, incline = 0) => { const o = new Mesh(forme, m); o.position.set(x, y, z); o.rotation.x = incline; o.castShadow = true; ou.add(o); return o }
  g.name = 'telephone'
  pose(g, new CylinderGeometry(0.075, 0.13, 0.12, 4, 1), rouge, 0, 0.06, 0).rotation.y = Math.PI / 4
  pose(g, new CylinderGeometry(0.058, 0.058, 0.014, 28), creme, 0, 0.075, 0.078, 1.15)
  for (let i = 0; i < 9; i++) { const a = 0.5 + (i * Math.PI * 1.6) / 9; pose(g, new SphereGeometry(0.008, 8, 6), noir, 0.04 * Math.cos(a), 0.075 + 0.037 * Math.sin(a), 0.088 - 0.016 * Math.sin(a)) }
  pose(combine, new BoxGeometry(0.2, 0.026, 0.034), rouge, 0, 0.022, 0)
  for (const s of [-1, 1]) pose(combine, new CylinderGeometry(0.03, 0.036, 0.04, 18), rouge, s * 0.1, 0, 0)
  combine.position.y = 0.145
  g.add(combine)
  g.position.copy(SUR_LES_CAISSES)
  g.rotation.y = 0.15
  g.scale.setScalar(1.5)
  return { g, combine }
}
/** Un grand verre d'eau fraîche. */
function faireVerre(): Group {
  const g = new Group(), verre = new MeshStandardMaterial({ color: '#E8F7FF', roughness: 0.1, transparent: true, opacity: 0.4 }), eau = new MeshStandardMaterial({ color: '#5FB4E8', roughness: 0.2 })
  const e = new Mesh(new CylinderGeometry(0.044, 0.036, 0.09, 20), eau), v = new Mesh(new CylinderGeometry(0.052, 0.042, 0.14, 20), verre)
  e.position.y = 0.055
  v.position.y = 0.07
  g.add(e, v)
  return g
}
/** Des boules de couleur sur un fil, au-dessus de la place. */
function faireGuirlande(): Group {
  const g = new Group(), de = new Vector3(-2.05, 2.15, -3.4), a = new Vector3(5.6, 2.15, 0.9), forme = new SphereGeometry(0.09, 14, 10)
  const ou = (u: number) => new Vector3().lerpVectors(de, a, u).add(new Vector3(0, -0.55 * 4 * u * (1 - u), 0))
  g.name = 'guirlande'
  g.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => ou(i / 11))), 40, 0.012, 5), new MeshStandardMaterial({ color: '#5B4632' })))
  for (let i = 0; i < 13; i++) {
    const c = ['#F2C14E', '#E8604C', '#7FC8A9', '#6FA8DC'][i % 4], b = new Mesh(forme, new MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.55 }))
    b.position.copy(ou((i + 0.5) / 13)).y -= 0.09
    g.add(b)
  }
  return g
}

function jeter(s: Sprite): void { s.removeFromParent(); s.material.map?.dispose(); s.material.dispose() }
/** Un petit dessin fait sur une toile, toujours tourné vers nous. */
function dessin(l: number, h: number, peindre: (x: CanvasRenderingContext2D) => void): Sprite {
  const c = document.createElement('canvas')
  c.width = l
  c.height = h
  peindre(c.getContext('2d')!)
  const map = new CanvasTexture(c)
  map.colorSpace = SRGBColorSpace
  return new Sprite(new SpriteMaterial({ map, transparent: true, depthTest: false }))
}
const branches = (x: CanvasRenderingContext2D, cx: number, cy: number, r: number) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; x.lineTo(cx + q * Math.cos(a), cy + q * Math.sin(a)) } x.closePath(); x.fill() }
function etoile(i: number): Sprite {
  const s = dessin(64, 64, (x) => { x.fillStyle = ['#F2C14E', '#FF8C7A', '#7FC8A9'][i % 3]; branches(x, 32, 34, 28) })
  s.scale.setScalar(0.2)
  return s
}
/** Ce que raconte le Capitaine : une bulle, la nuit, la lune et un petit bateau. */
function imageDeLHistoire(): Sprite {
  return dessin(400, 256, (x) => {
    x.beginPath()
    x.roundRect(8, 8, 384, 240, 60)
    x.fillStyle = '#2E3F78'
    x.fill()
    x.lineWidth = 10
    x.strokeStyle = '#FFF6E5'
    x.stroke()
    x.save()
    x.clip()
    x.fillStyle = '#FFE9A8'
    x.beginPath(); x.arc(290, 78, 38, 0, Math.PI * 2); x.fill()
    for (const [a, b] of [[70, 60], [130, 95], [190, 48], [345, 130]]) branches(x, a, b, 9)
    x.fillStyle = '#4F7FC0'
    x.beginPath(); x.moveTo(0, 190)
    for (let i = 0; i <= 8; i++) x.quadraticCurveTo(i * 50 + 25, 174, i * 50 + 50, 190)
    x.lineTo(400, 256); x.lineTo(0, 256); x.fill()
    x.fillStyle = '#FFF6E5'
    x.beginPath(); x.moveTo(165, 88); x.lineTo(165, 165); x.lineTo(108, 165); x.fill()
    x.beginPath(); x.moveTo(175, 100); x.lineTo(175, 165); x.lineTo(218, 165); x.fill()
    x.fillStyle = '#C0573E'
    x.beginPath(); x.moveTo(98, 172); x.lineTo(232, 172); x.lineTo(206, 206); x.lineTo(124, 206); x.fill()
    x.restore()
  })
}

function noteDeMusique(i: number): Sprite {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const x = c.getContext('2d')!
  x.font = 'bold 54px sans-serif'
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  x.lineWidth = 7
  x.strokeStyle = '#FFF6E5'
  x.fillStyle = '#5B3A8C'
  x.strokeText(i % 2 ? '♫' : '♪', 32, 34)
  x.fillText(i % 2 ? '♫' : '♪', 32, 34)
  const map = new CanvasTexture(c)
  map.colorSpace = SRGBColorSpace
  const s = new Sprite(new SpriteMaterial({ map, transparent: true, depthTest: false }))
  s.scale.setScalar(0.28)
  s.visible = false
  return s
}

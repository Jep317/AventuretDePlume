// La poste de l'enquête (lot ED1, chapitre « Qui écrit en violet ? ») : ce qui change dans la poste pendant ce chapitre, pour
// les pages qui le jouent (JE1 le jour, JE3 la nuit de guet, JE4 sous la planche). La page monte la poste (tri.json,
// poste.decor.json), le tableau d'enquête et scene/poste-enquete.decor.json, puis crée une `PosteEnquete` et la règle :
//   - `pousser(k)`   : le vieux meuble, de 0 (à sa place) à 3 (poussé) ; il glisse, la terre fraîche se découvre ;
//   - `planche(e)`   : « fermee », « soulevee » (la patte passe) ou « ouverte » (debout contre le mur) ;
//   - `montrer(...)` : l'empreinte violette, la troisième lettre ;
//   - `guet(oui)`    : la nuit de guet (pénombre commune, lune par la fenêtre, porte entrouverte, grand sac) ; `lampe(oui)` ;
//   - `cacher(b, c)` : un personnage dans une des trois cachettes ;
//   - `suspect(...)` : un portrait à sa place ou dans la rangée des écartés ; `visage(...)` change son image et son nom ;
//   - `toucher(r)`   : ce qu'on touche, par son nom ; la page décide ce que cela fait. Rien ne brille jamais ici.
// Rien ne connaît l'histoire : ni qui écrit, ni quel suspect est le bon.
import { BoxGeometry, BufferAttribute, CircleGeometry, DirectionalLight, MathUtils, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight, SphereGeometry, Vector3, type Object3D, type Raycaster, type Texture } from 'three'
import { lire, montrer, type Pose } from './decor'
import { poser as poserEtiquette } from './etiquette'
import { ecrire, type Style } from './lire'
import { Penombre } from './penombre'
import type { Personnage } from './personnage'
import type { Rendu } from './rendu'
import type { Objet, Tableau } from './tableau'
import SCENE from '../scene/poste-enquete.decor.json'
import TEXTES from '../scene/poste-enquete.textes.json'
import { lisseBrut } from './courbes'

export type EtatPlanche = 'fermee' | 'soulevee' | 'ouverte'
export type Cachette = 'sac' | 'comptoir' | 'porte'
export type Suspect = keyof typeof TEXTES.suspects
export const CACHETTES: Cachette[] = ['sac', 'comptoir', 'porte']
export const SUSPECTS = Object.keys(TEXTES.suspects) as Suspect[]
/** En combien de fois on pousse le meuble. */
export const POUSSEES = 3
/** Le décor à ajouter par-dessus la poste et le tableau d'enquête. */
export const DECOR_ENQUETE = lire(SCENE)
/** Une place de la scène (« pousser.plume », « descendre »…) : où, tourné vers où. */
export const place = (nom: keyof typeof SCENE.places): { en: number[]; yeux?: number; lacet: number } => SCENE.places[nom]

const ANGLES: Record<EtatPlanche, number> = { fermee: 0, soulevee: 0.42, ouverte: 1.72 }
const CARTON: Style = { matiere: 'papier', ecriture: 'imprimerie' }
/** Le comptoir de la poste (atelier/objets/poste.py) est plein et presque contre le mur : personne ne tient derrière. La nuit
 *  de guet, il est avancé d'autant, avec la plante posée à côté (Jérémie, 24/12 : Plume était DANS le meuble). */
const COMPTOIR = { min: [0.58, -0.01, -1.1], max: [1.52, 0.77, -0.56], avance: 0.4, avec: ['plante', 'coccinelle'] }

/** Une valeur qui va vers sa cible en `duree` secondes, en douceur. */
class Glisse {
  private de: number
  private t = 1
  constructor(public valeur: number, private vers = valeur) { this.de = valeur }
  aller(v: number, tout_de_suite = false): void {
    if (tout_de_suite) { this.valeur = this.de = this.vers = v; this.t = 1; return }
    if (v === this.vers) return
    this.de = this.valeur
    this.vers = v
    this.t = 0
  }
  image(dt: number, duree: number): void {
    if (this.t >= 1) return
    this.t = Math.min(1, this.t + dt / duree)
    this.valeur = this.de + (this.vers - this.de) * lisseBrut(this.t)
  }
  get arrive(): boolean { return this.t >= 1 }
}

interface Portrait { o: Objet; ecarte: boolean; de: Vector3; vers: Vector3; t: number; visage: Mesh | null; nom: Mesh | null }

export class PosteEnquete {
  private readonly meuble = new Glisse(0)
  private readonly angle = new Glisse(0)
  private readonly feu = new Glisse(1)
  private readonly penombre: Penombre
  private readonly lune = new DirectionalLight('#6E8FE0', 0)
  private readonly ampoule = new PointLight('#FFC98A', 0, 7, 1.2)
  private readonly globe = new Mesh(new SphereGeometry(0.038, 16, 12), new MeshBasicMaterial({ color: '#FFF0B8' }))
  private readonly portraits = new Map<Suspect, Portrait>()
  private readonly ecartes: (Suspect | null)[] = [null, null, null, null]
  private readonly zones: { nom: string; zone: Mesh }[] = []
  private readonly depart: Vector3
  private nuit = false
  private avance = 0
  etat = { pousse: 0, planche: 'fermee' as EtatPlanche, lampe: true }

  constructor(private readonly R: Rendu, private readonly T: Tableau, private readonly poses: Pose[]) {
    this.depart = this.M('vieux_meuble').position.clone()
    this.penombre = new Penombre(R, { fond: '#10131F', soleil: 0.03, reste: 0.13 })
    // La lune entre par la fenêtre de gauche ; la lampe est la suspension verte (son ampoule s'allume).
    this.lune.position.set(-2.2, 3.4, 0.4)
    this.lune.target.position.set(0, 0, 1.4)
    this.ampoule.position.set(0.05, 1.4, -0.15)
    this.globe.position.set(0, 1.47, 0)
    this.globe.visible = false
    this.M('suspension').racine.add(this.globe)
    R.monde.add(this.lune, this.lune.target, this.ampoule)

    const panneau = this.M('suspects')
    ecrire(R.renderer, panneau, 'ecartes', TEXTES.ecartes, CARTON, 1)
    for (const s of SUSPECTS) {
      const o = this.M(`portrait.${s}`)
      const p: Portrait = { o, ecarte: false, de: o.position.clone(), vers: o.position.clone(), t: 1, visage: null, nom: null }
      this.portraits.set(s, p)
      this.nommer(s, TEXTES.suspects[s])
    }
    // Ce qu'on touche : les zones déclarées par l'atelier, plus les objets entiers.
    for (const id of ['suspects', 'planche']) for (const [nom, z] of Object.entries(this.M(id).fiche.zones ?? {})) {
      this.zone(nom, z.demi, this.M(id).racine).position.set(...z.centre)
    }
    this.zone('lampe', [0.2, 0.2, 0.2], this.M('suspension').racine).position.set(0, 1.55, 0)
    this.zone('meuble', [0.3, 0.4, 0.2], this.M('vieux_meuble').racine).position.set(0, 0.4, 0)
    for (const c of CACHETTES) {
      const { en } = place(`cachette.${c}`)
      this.zone(`cachette.${c}`, [0.36, 0.5, 0.32], R.monde).position.set(en[0], c === 'comptoir' ? 0.6 : 0.5, en[1])
    }
    // Le sol commun (rendu.ts), juste sous le plancher, boucherait le trou.
    for (const m of R.monde.children) if ((m as Mesh).geometry?.type === 'CircleGeometry') m.visible = false
    this.passageDeLaPatte()
    this.montrer({ empreinte: false, lettre: false })
    this.guet(false)
    this.image(0)
  }

  /** Là où la patte violette sort et rentre chaque nuit, la terre est écartée : le bras passait dans les mottes (Jérémie, 24/12). */
  private passageDeLaPatte(): void {
    const { en } = place('patte'), terre = this.M('terre').racine, p = new Vector3(), vers = new Matrix4()
    terre.updateWorldMatrix(true, true)
    terre.traverse((o) => {
      const m = o as Mesh
      if (!m.isMesh) return
      m.geometry = m.geometry.clone()
      const pos = m.geometry.attributes.position, l = new Float32Array(pos.count * 3)
      vers.copy(m.matrixWorld).invert()
      for (let i = 0; i < pos.count; i++) {
        p.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld)
        // elle s'enfonce sous le plancher, en pente douce de chaque côté du passage
        if (p.x > en[0] - 0.03) p.y -= 0.08 * (1 - MathUtils.smoothstep(Math.abs(p.z - en[1]), 0.07, 0.11))
        p.applyMatrix4(vers).toArray(l, 3 * i)
      }
      m.geometry.setAttribute('position', new BufferAttribute(l, 3))
      m.geometry.computeBoundingSphere()
      m.geometry.boundingBox = null
    })
  }

  private M(id: string): Objet {
    const o = this.T.meubles.get(id)
    if (!o) throw new Error(`La poste de l'enquête n'a pas de « ${id} » (décor non chargé ?)`)
    return o
  }
  private zone(nom: string, demi: [number, number, number] | number[], dans: Object3D): Mesh {
    const m = new Mesh(new BoxGeometry(2 * demi[0], 2 * demi[1], 2 * demi[2]), new MeshBasicMaterial({ visible: false }))
    dans.add(m)
    this.zones.push({ nom, zone: m })
    return m
  }

  // ─── Le vieux meuble et la planche ─────────────────────────────────────────────────────────────────────────────────
  /** Le meuble à la poussée `k` (0 à 3) ; `vite` : déjà là (reprise d'une partie). */
  pousser(k: number, vite = false): void {
    this.etat.pousse = Math.max(0, Math.min(POUSSEES, k))
    this.meuble.aller(this.etat.pousse / POUSSEES, vite)
  }
  /** La planche ne bouge que si le meuble est poussé (il est dessus). Rend faux si elle ne peut pas. */
  planche(e: EtatPlanche, vite = false): boolean {
    if (e !== 'fermee' && this.etat.pousse < POUSSEES) return false
    this.etat.planche = e
    this.angle.aller(ANGLES[e], vite)
    return true
  }
  montrer(o: { empreinte?: boolean; lettre?: boolean }): void {
    if (o.empreinte !== undefined) this.M('empreinte').racine.visible = o.empreinte
    if (o.lettre !== undefined) this.M('lettre_violette_3').racine.visible = o.lettre
  }

  // ─── La nuit de guet ───────────────────────────────────────────────────────────────────────────────────────────────
  guet(oui: boolean): void {
    const avant = ['empreinte', 'lettre_violette_3'].map((id) => [id, this.M(id).racine.visible] as const)
    montrer(this.poses, oui ? 'guet' : 'matin')
    for (const [id, v] of avant) this.M(id).racine.visible = v
    this.nuit = oui
    this.avancerLeComptoir(oui ? COMPTOIR.avance : 0)
    this.penombre.mettre(oui)
    if (oui) this.lampe(true, true)
  }
  /** Le comptoir n'est pas un objet à part : ce sont ses deux boîtes, dans le maillage de la pièce, qu'on déplace. */
  private avancerLeComptoir(z: number): void {
    const dz = z - this.avance, p = new Vector3()
    if (!dz) return
    const { min, max } = COMPTOIR, piece = this.M('decor').racine
    let points = 0
    piece.updateWorldMatrix(true, true)
    piece.traverse((o) => {
      const m = o as Mesh
      if (!m.geometry?.attributes.position) return
      m.geometry = m.geometry.clone()          // une géométrie neuve : ses solides (src/solides.ts) sont relus
      const pos = m.geometry.attributes.position
      for (let i = 0; i < pos.count; i++) {
        p.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld)
        if ([p.x, p.y, p.z - this.avance].some((v, k) => v < min[k] || v > max[k])) continue
        p.z += dz
        p.applyMatrix4(m.matrixWorld.clone().invert())
        pos.setXYZ(i, p.x, p.y, p.z)
        points++
      }
      pos.needsUpdate = true
    })
    if (!points) throw new Error('Le comptoir de la poste a changé de place (atelier/objets/poste.py) : revoir COMPTOIR')
    for (const id of COMPTOIR.avec) this.M(id).position.z += dz
    this.avance = z
  }
  /** La lampe de la nuit (la suspension verte). Éteinte : il reste la lune, assez pour voir la planche. */
  lampe(oui: boolean, vite = false): void {
    this.etat.lampe = oui
    this.feu.aller(oui ? 1 : 0, vite)
  }
  /** Met un personnage dans une cachette (il y est tourné vers la planche). */
  cacher(b: Personnage, c: Cachette): void { this.placer(b, `cachette.${c}`) }
  placer(b: Personnage, nom: keyof typeof SCENE.places): void {
    const p = place(nom)
    // Caché dans un sac ou derrière le comptoir : seuls les yeux dépassent, à la même hauteur pour toutes les mascottes ;
    // les bras, eux, traverseraient la toile : on les replie (os réduits à rien) tant qu'on y est.
    b.racine.position.set(p.en[0], p.yeux === undefined ? 0 : p.yeux - b.fiche.yeux.L.centre[1], p.en[1])
    b.racine.rotation.set(0, p.lacet, 0)
    for (const cote of ['L', 'R'] as const) b.os[b.fiche.bras[cote].os[0]].scale.setScalar(p.yeux === undefined ? 1 : 0.001)
  }

  // ─── Les suspects ──────────────────────────────────────────────────────────────────────────────────────────────────
  /** L'image d'un suspect (modele/portraits, src/portraits.ts), posée sur son médaillon. */
  visage(s: Suspect, image: Texture, nom?: string): void {
    const p = this.portraits.get(s)!
    image.flipY = true
    image.needsUpdate = true
    const e = p.o.fiche.etiquettes!.find((x) => x.nom === 'visage')!
    p.visage?.removeFromParent()
    p.visage = new Mesh(new CircleGeometry(e.largeur / 2, 40), new MeshStandardMaterial({ map: image, roughness: 0.7 }))
    p.o.racine.add(poserEtiquette(p.visage, e, 0.0008))
    if (nom) this.nommer(s, nom)
  }
  private nommer(s: Suspect, nom: string): void {
    const p = this.portraits.get(s)!
    p.nom?.removeFromParent()
    p.nom = ecrire(this.R.renderer, this.M('suspects'), `suspect.${s}`, nom, CARTON, 1, Object.values(TEXTES.suspects))
  }
  /** Le portrait descend dans la rangée des écartés, ou reprend sa place. */
  ecarter(s: Suspect, oui: boolean, vite = false): void {
    const p = this.portraits.get(s)!
    if (p.ecarte === oui) return
    p.ecarte = oui
    const rang = this.ecartes.indexOf(oui ? null : s)
    this.ecartes[rang] = oui ? s : null
    const a = this.M('suspects').fiche.accroches!.find((x) => x.nom === (oui ? `ecarte.${rang + 1}` : `portrait.${s}`))!
    p.de.copy(p.o.position)
    p.vers.set(...a.centre)
    p.t = vite ? 1 : 0
    if (vite) p.o.position.copy(p.vers)
  }
  estEcarte = (s: Suspect): boolean => this.portraits.get(s)!.ecarte

  // ─── Toucher, vivre ────────────────────────────────────────────────────────────────────────────────────────────────
  /** Le nom de ce que le rayon touche d'abord (« meuble », « planche », « lampe », « cachette.sac », « suspect.gisele »,
   *  « ecarte.gisele », « ecartes »), ou rien. La lampe et les cachettes : seulement la nuit ; la planche : meuble poussé. */
  toucher(r: Raycaster): string | null {
    for (const [s, p] of this.portraits) if (p.ecarte && r.intersectObject(p.o.racine, true).length) return `ecarte.${s}`
    const h = r.intersectObjects(this.zones.filter((z) => this.ouverte(z.nom)).map((z) => z.zone), false)[0]
    return h ? this.zones.find((z) => z.zone === h.object)!.nom : null
  }
  private ouverte(nom: string): boolean {
    if (nom === 'lampe' || nom.startsWith('cachette.')) return this.nuit
    if (nom === 'planche') return this.etat.pousse >= POUSSEES
    return true
  }
  /** Où est une chose qu'on touche, dans le monde (pour viser, regarder, cadrer). */
  ou(nom: string): Vector3 | null {
    if (nom.startsWith('ecarte.')) return this.portraits.get(nom.slice(7) as Suspect)?.o.racine.getWorldPosition(new Vector3()) ?? null
    return this.zones.find((z) => z.nom === nom)?.zone.getWorldPosition(new Vector3()) ?? null
  }
  get immobile(): boolean { return this.meuble.arrive && this.angle.arrive && this.feu.arrive && [...this.portraits.values()].every((p) => p.t >= 1) }

  image(dt: number): void {
    this.meuble.image(dt, 0.9)
    this.angle.image(dt, 0.8)
    this.feu.image(dt, 0.35)
    const k = this.meuble.valeur, m = this.M('vieux_meuble'), [px, pz] = SCENE.meuble.pousse
    m.position.x = this.depart.x + (px - this.depart.x) * k
    m.position.z = this.depart.z + (pz - this.depart.z) * k
    // Il frotte : il tremble un peu tant qu'il glisse.
    m.racine.rotation.z = this.meuble.arrive ? 0 : Math.sin(k * 90) * 0.012
    // La terre se découvre avec le meuble ; le trou ne se voit que planche levée.
    const terre = this.M('terre').racine
    terre.visible = k > 0.02
    terre.scale.set(1, Math.max(0.01, Math.min(1, k * 1.5)), 1)
    this.M('planche').racine.rotation.z = this.angle.valeur
    this.M('trou').racine.visible = this.angle.valeur > 0.001
    const f = this.nuit ? this.feu.valeur : 0
    this.ampoule.intensity = 3.4 * f
    this.globe.visible = f > 0.02
    this.lune.intensity = this.nuit ? 0.6 + 0.7 * (1 - f) : 0
    for (const p of this.portraits.values()) if (p.t < 1) {
      p.t = Math.min(1, p.t + dt / 0.7)
      p.o.position.lerpVectors(p.de, p.vers, lisseBrut(p.t))
      p.o.position.z += Math.sin(Math.PI * p.t) * 0.06
    }
  }
}

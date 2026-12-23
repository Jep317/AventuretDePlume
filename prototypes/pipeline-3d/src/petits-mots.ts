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
//   d7-3  le sac de la poste : ses lettres s'envolent une à une vers le casier.
// Une chose n'est là que si son mot est dans la sacoche (ou fait aujourd'hui) ; rien ne brille, rien ne la désigne.
// Les modèles sont ceux du décor (clonés) ; la dent et les enveloppes, quelques formes simples.
import { BoxGeometry, CanvasTexture, Group, Mesh, MeshStandardMaterial, Raycaster, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, Vector3, type Object3D } from 'three'
import { jouerSon, type Son } from './farces'
import type { ObjetLieu } from './navigation'

/** Ce que la page prête d'un décor monté. */
export interface DecorPrete { groupe: Group; objet(nom: string): ObjetLieu | undefined }

const CHANT = 'courrier.d2-1', BALLON = 'courrier.d3-1', LETTRES = 'courrier.d7-3', DENT = 'courrier.d8-3'
const EAU = new Vector3(0.28, 0.2, 0.4)              // où flotte le ballon (repère de la fontaine)
const SEC = new Vector3(1.75, 0, 0.75)               // où il s'arrête (repère de la place)
const PAR_TERRE = new Vector3(1.45, 0.01, 0.1)       // la dent (repère de la place)
const VOILIER = 'courrier.d3-3', GATEAU = 'courrier.d5-1', CADEAU = 'courrier.d7p-1', LUNETTES = 'courrier.d8-1', HISTOIRE = 'courrier.d4-3', TARTE = 'courrier.d6-3'
/** Les modèles de l'atelier à charger (tournee.ts, `chargerObjets`) : la tarte, le voilier, puis les gâteaux. */
export const GATEAUX = ['gourmandise_tarte', 'quai_voilier', 'gourmandise_chou', 'gourmandise_brioche', 'gourmandise_sable']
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
  constructor(private muet: boolean) {}
  private son(s: Son): void { if (!this.muet) jouerSon(s) }

  /** La chose de ce nom, si un petit mot l'a posée. */
  objet(nom: string): ObjetLieu | undefined { const o = ({ dent: this.dent, moineaux: this.choeur, voilier: this.voilier, cadeau: this.cadeau?.g, lunettes: this.lunettes } as Record<string, Object3D | null | undefined>)[nom]; return o?.visible ? { racine: o } : undefined }

  /**
   * Met le village d'accord avec la sacoche : `decors` par clé (« place », « rue »), les mots en main, ceux faits
   * aujourd'hui, où l'on est, s'il fait soir. À appeler après chaque pas ; ne monte chaque chose qu'une fois.
   */
  maj(decors: ReadonlyMap<string, DecorPrete>, enMain: ReadonlySet<string>, faits: ReadonlySet<string>, lieu: string, soir: boolean): void {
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
      but.y += 0.28
      this.son('scintille')
      return this.lancer(1.9, (u) => {
        o.position.lerpVectors(de, but, lisse(u / 0.5))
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

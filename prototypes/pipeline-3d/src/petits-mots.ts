// Les petits mots du courrier du jour (src/adventure/courrier/jeu.ts, lot 2a) : ce qu'ils font apparaître dans le
// village, et le petit résultat qui se voit quand l'enfant a fait ce que dit le mot.
//   d2-1  des moineaux chantent dans le tilleul de la rue ; touchés, ils s'envolent en ronde et reviennent ;
//   d3-1  le ballon de l'aire de jeux flotte dans la fontaine ; touché, il saute hors de l'eau et rebondit ;
//   d8-3  une dent par terre, près de la fontaine ; touchée, elle monte en tournant jusqu'à Plume ;
//   d7-3  le sac de la poste : ses lettres s'envolent une à une vers le casier.
// Une chose n'est là que si son mot est dans la sacoche (ou fait aujourd'hui) ; rien ne brille, rien ne la désigne.
// Les modèles sont ceux du décor (clonés) ; la dent et les enveloppes, quelques formes simples.
import { BoxGeometry, CanvasTexture, ConeGeometry, Group, Mesh, MeshStandardMaterial, Raycaster, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector3, type Object3D } from 'three'
import { jouerSon, type Son } from './farces'
import type { ObjetLieu } from './navigation'

/** Ce que la page prête d'un décor monté. */
export interface DecorPrete { groupe: Group; objet(nom: string): ObjetLieu | undefined }

const CHANT = 'courrier.d2-1', BALLON = 'courrier.d3-1', LETTRES = 'courrier.d7-3', DENT = 'courrier.d8-3'
const EAU = new Vector3(0.28, 0.2, 0.4)              // où flotte le ballon (repère de la fontaine)
const SEC = new Vector3(1.75, 0, 0.75)               // où il s'arrête (repère de la place)
const PAR_TERRE = new Vector3(1.45, 0.05, 0.1)       // la dent (repère de la place)
const lisse = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x) }

interface Oiseau { o: Object3D; repos: Vector3; phase: number }

export class PetitsMots {
  private ballon: Object3D | null = null
  private ballonDuParc: Object3D | null = null
  private dent: Group | null = null
  private moineaux: Oiseau[] = []
  private notes: Sprite[] = []
  private plis: Mesh[] = []
  private jeu: { t: number; duree: number; image: (u: number, t: number) => void; tenir: () => void } | null = null
  private cui = 1
  private aSec = false
  constructor(private muet: boolean) {}
  private son(s: Son): void { if (!this.muet) jouerSon(s) }

  /** La chose de ce nom, si un petit mot l'a posée. */
  objet(nom: string): ObjetLieu | undefined { return nom === 'dent' && this.dent ? { racine: this.dent } : undefined }

  /**
   * Met le village d'accord avec la sacoche : `decors` par clé (« place », « rue »), les mots en main, ceux faits
   * aujourd'hui. À appeler après chaque pas ; ne monte chaque chose qu'une fois.
   */
  maj(decors: ReadonlyMap<string, DecorPrete>, enMain: ReadonlySet<string>, faits: ReadonlySet<string>): void {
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
    const arbre = rue?.objet('tilleul')?.racine, moineau = rue?.objet('moineau.0')?.racine
    if (arbre && moineau && !this.moineaux.length && enMain.has(CHANT)) this.percher(arbre, moineau)
    for (const m of this.moineaux) { m.o.visible = enMain.has(CHANT) || faits.has(CHANT); m.o.position.copy(m.repos) }
    for (const n of this.notes) n.visible = false
  }

  /** Des moineaux posés SUR la ramure : un rayon tiré de dehors vers le cœur de l'arbre trouve où. */
  private percher(arbre: Object3D, modele: Object3D): void {
    arbre.updateWorldMatrix(true, true)
    const r = new Raycaster(), coeur = new Vector3(0, 2.1, 0), e = arbre.scale.x || 1
    for (const [a, h] of [[-0.9, 0.5], [-0.35, 0.95], [0.1, 0.35], [0.5, 0.85], [0.95, 0.4], [0.2, 1.4], [-0.6, 0.1]]) {
      const dir = new Vector3(Math.sin(a), h, Math.cos(a)).normalize(), de = arbre.localToWorld(coeur.clone().addScaledVector(dir, 5)), vers = arbre.localToWorld(coeur.clone())
      r.set(de, vers.clone().sub(de).normalize())
      const p = r.intersectObject(arbre, true)[0]?.point
      if (!p) continue
      const o = modele.clone(true), repos = arbre.worldToLocal(p.clone())
      o.scale.setScalar(2.2 / e)
      o.position.copy(repos)
      o.rotation.set(0, a - Math.PI / 2, 0)
      arbre.add(o)
      this.moineaux.push({ o, repos, phase: this.moineaux.length * 1.3 })
    }
    for (let i = 0; i < 3; i++) { const n = noteDeMusique(i); arbre.add(n); this.notes.push(n) }
  }

  /** Le petit résultat du mot `cle` ; `plume` : où est sa tête, dans le monde. Tenu quand il est fini. */
  jouer(cle: string, d: DecorPrete, plume: () => Vector3): Promise<void> {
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
          const a = m.phase + u * Math.PI * 4, ronde = new Vector3(Math.cos(a) * 1.7, 2.5 + 0.35 * Math.sin(a * 2 + m.phase), Math.sin(a) * 1.7)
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
    if (!this.moineaux[0]?.o.visible) return
    for (const m of this.moineaux) m.o.position.y = m.repos.y + 0.05 * Math.abs(Math.sin(t * 5 + m.phase))
    // Des notes montent de l'arbre : le bruit se voit aussi quand le son est coupé.
    this.notes.forEach((n, i) => {
      const u = (t * 0.45 + i / 3) % 1, m = this.moineaux[(i * 2) % this.moineaux.length]
      n.visible = dansLaRue
      n.position.copy(m.repos).add(new Vector3(0.12 * Math.sin(t * 2 + i), 0.3 + u * 0.7, 0.15))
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
  const ajouter = (geo: SphereGeometry | ConeGeometry, x: number, y: number, s: [number, number, number], retourne = false) => {
    const m = new Mesh(geo, ivoire)
    m.position.set(x, y, 0)
    m.scale.set(...s)
    if (retourne) m.rotation.z = Math.PI
    m.castShadow = true
    corps.add(m)
  }
  const boule = new SphereGeometry(0.1, 20, 14), racine = new ConeGeometry(0.048, 0.15, 14)
  ajouter(boule, -0.04, 0.17, [0.75, 0.85, 0.75])
  ajouter(boule, 0.04, 0.17, [0.75, 0.85, 0.75])
  ajouter(racine, -0.05, 0.07, [1, 1, 1], true)
  ajouter(racine, 0.05, 0.07, [1, 1, 1], true)
  corps.rotation.z = 0.35
  g.add(corps)
  return g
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
  s.scale.setScalar(0.32)
  s.visible = false
  return s
}

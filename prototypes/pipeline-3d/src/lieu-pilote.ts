// Un lieu de plein air PILOTÉ (lot JLM, chapitre « Là-haut », 22/12) : ce que la halte, la forêt des Murmures, l'alpage
// et l'observatoire ont en commun quand la page de la montée (montagne.html, qui tient le moteur) les charge dans un
// cadre (src/pilote.ts). Né de la nuit de tempête (qg, ponton, boulangerie, barrage : chacun recopiait sa marche, son
// toucher et sa boucle) : au deuxième usage, rendu commun pour les lieux en plein air.
//   - Plume marche par petits sauts sur le sol du lieu (`sol(x, z)`), d'une place à l'autre, ou par le chemin d'une
//     sortie du fichier de lieu (arriver par là, partir par là) ;
//   - ce qui se touche est ce que la page du moteur ouvre (`toucher(ids)`) : une sortie du fichier de lieu, ou une
//     « chose » déclarée par la page du lieu (objets et zones de l'atelier, la place où Plume va avant) ; RIEN n'est
//     désigné : au doigt rien ne brille, à la souris ce qu'on survole s'éclaire un peu (navigation.ts) ;
//   - lire de près (lire.ts) avec « Lire avec Plume » (la voix est à la page du moteur) et « J'ai lu » ;
//   - les personnages du lieu vivent (vie.ts), regardent celui qui parle ;
//   - la boucle d'image, et ce que le robot demande (où est une chose à l'écran, ce que la page sait).
// La page du lieu garde sa mise en scène (ses `temps`), ses états (`regler`) et ses gestes propres.
import { boucheEnCours } from './bouche'
import { Raycaster, Vector2, Vector3, type Object3D } from 'three'
import type { Camera } from './camera'
import { Lecture, type Style } from './lire'
import { designer, surSurvol } from './liens-boutons'
import { insecable } from './etiquette'
import { Navigation, contourner, jalonner, type DeclLieu, type ObjetLieu, type Touchable, type Zone } from './navigation'
import { params } from './page'
import { Personnage, type Couche } from './personnage'
import type { PageJeu } from './passage-jeu'
import { PILOTEE, piloter, type Paroles, type Scene } from './pilote'
import type { Rendu } from './rendu'
import type { Objet } from './tableau'
import { ecarter } from './ecart'
import { avance, enRoute, solidesDuLieu, type Trajet } from './envolee'
import { Attentes } from './temps-page'
import { GRAND, Sautiller, Vivant, vivre, type FormeSaut } from './vie'

export const VITE = params.has('vite') ? 6 : 1
export type Place = [number, number, number]

/** Une chose qui se touche (un id que la page du moteur ouvre) : ses objets (`id#zone`) ou ses zones, où Plume va. */
export interface Chose {
  objets?: string[]
  zones?: Zone[]
  place?: Place
  /** Par où l'on y va depuis l'attente, quand tout droit on traverserait quelque chose (un enclos) ; on en revient de même. */
  par?: [number, number][]
  /** Son rond doré, comme un chemin (seulement pour guider, jamais sur une réponse à trouver). */
  repere?: boolean
  /** Au-dessus d'elle, la flèche vers le bas. */
  dessus?: boolean
}

export interface OptionsLieu {
  R: Rendu
  cam: Camera
  plume: Personnage
  lieu: DeclLieu
  /** Le sol où Plume pose les pieds. */
  sol(x: number, z: number): number
  /** Un objet du décor par son id (pour toucher ses zones). */
  M(id: string): Objet | undefined
  choses: Record<string, Chose>
  vues: Record<string, number[]>
  /** Le monde à l'instant t (l'eau, le ciel…). */
  image(t: number, dt: number): void
  /** Après les corps, posés pour cette image : ce qu'on y ajoute (un objet tenu dans les mains). */
  apres?(t: number, dt: number): void
  /** Les autres personnages du lieu (ils vivent, regardent qui parle). */
  autres?: Record<string, Personnage>
  /** Ce que Plume regarde quand la page anime elle-même les autres (une foule : src/foule.ts) ; null : la caméra. */
  regard?(): Vector3 | null
  /** La tête de qui parle, quand la page mène elle-même ses personnages (un cortège) : Plume le regarde. */
  tete?(id: string): Vector3 | null
  /** Ce qu'un autre personnage joue en plus (une pose tenue : une roue portée à deux mains). */
  plus?(id: string): Couche[]
  /** Ce qu'un autre personnage est en train de faire, et qui dure (il dort, il nage) : son visage, son mouvement de fond, où il
   *  regarde. Pendant ce temps, ni gag ni coup d'œil. null : il vit comme d'habitude. */
  tenue?(id: string): { humeur?: Record<string, number>; fond?: string; regard?: Vector3 } | null
}

/** Les écrans d'un lieu piloté : lire de près (posés dans la page, pour tous les lieux pareils). */
function boites(): { boite: HTMLElement; texte: HTMLElement; avec: HTMLButtonElement; lu: HTMLButtonElement } {
  const d = document.createElement('div')
  d.id = 'lecture-pres'
  d.className = 'lecture-pres'
  d.hidden = true
  d.innerHTML = '<p id="ecrit"></p><div class="boutons"><button id="lire-ensemble">Lire avec Plume</button><button id="j-ai-lu" class="vert">J\'ai lu</button></div>'
  document.body.append(d)
  const st = document.createElement('style')
  // (petit écran : à droite des ronds du coin, comme les choix écrits de src/boutons.ts)
  st.textContent = '@media (max-height: 480px) and (max-width: 760px) { .enchaine body.en-boutique #lecture-pres { left: 236px !important; transform: none !important; } .enchaine body #choix-ecrit { left: 236px; right: 60px; } } #lecture-pres .boutons { display: flex; gap: 10px; justify-content: flex-end; } #lecture-pres .boutons button { font-size: 18px; padding: 8px 14px; } #lecture-pres .vert { background: #5c9a4a; border-color: #4b8239; color: #fff; } ' +
    '#voila-pilote { position: fixed; right: max(14px, env(safe-area-inset-right)); bottom: max(14px, env(safe-area-inset-bottom)); z-index: 7; font-size: 20px; padding: 10px 18px; border-radius: 12px; background: #5c9a4a; color: #fff; border: 0; box-shadow: 0 2px 8px rgba(40,25,10,.3); } #voila-pilote[hidden] { display: none; } .enchaine #voila-pilote { right: calc(72px + env(safe-area-inset-right)); }'
  document.head.append(st)
  return { boite: d, texte: d.querySelector('#ecrit')!, avec: d.querySelector('#lire-ensemble')!, lu: d.querySelector('#j-ai-lu')! }
}

export class LieuPilote {
  horloge = 0
  readonly nav = new Navigation()
  readonly vies = new Map<Personnage, Vivant>()
  /** Qui parle (la page du moteur le dit) : les autres le regardent. */
  parle: string | null = null
  lacet = 0
  pret = false
  /** Le chemin à reprendre d'abord pour quitter la chose où elle est (son `par`, à l'envers). */
  private retour: Vector3[] = []
  /** Plume est menée par autre chose que ses pas (elle plane, src/planer.ts) : appelé à chaque image à la place de sa marche. */
  mener: ((dt: number) => void) | null = null
  /** … et l’enfant peut toucher pendant ce temps (elle porte une caisse et attend qu’il dise où la poser). */
  menerEtToucher = false
  private readonly attentes = new Attentes(() => this.horloge)
  private trajet: { s: Trajet; t: number; tenir: () => void } | null = null
  private touche: ((t: Touchable) => void) | null = null
  private ouvertsIci: Touchable[] = []
  private readonly lecture: Lecture
  private readonly ecran = boites()
  private aLu: (() => void) | null = null
  /** « Lire avec Plume » : la page du moteur fait lire la voix (réglé par elle). */
  lireAvec: ((texte: string) => void) | null = null
  private enLecture = ''
  readonly canvas: HTMLCanvasElement

  constructor(readonly o: OptionsLieu) {
    this.canvas = o.R.renderer.domElement
    o.R.monde.add(this.nav.groupe)
    this.vies.set(o.plume, new Vivant(o.plume, { graine: 5, calme: 6 }))
    for (const [i, p] of Object.values(o.autres ?? {}).entries()) this.vies.set(p, new Vivant(p, { graine: 9 + i * 4, calme: 5 }))
    this.lecture = new Lecture(o.cam, { boite: this.ecran.boite, texte: this.ecran.texte })
    this.ecran.lu.onclick = () => { const f = this.aLu; this.aLu = null; f?.() }
    this.ecran.avec.onclick = () => this.lireAvec?.(this.enLecture)
    this.brancherToucher()
  }

  get plume(): Personnage { return this.o.plume }
  attendre = (s: number) => this.attentes.attendre(s / VITE)
  auSol = (x: number, z: number) => new Vector3(x, this.o.sol(x, z), z)
  voir(vue: string | number[], duree = 1.4): Promise<void> {
    const v = typeof vue === 'string' ? this.o.vues[vue] : vue
    if (!v) return Promise.resolve()
    return this.o.cam.aller(v, duree / VITE, { brute: true })
  }
  poserVue(vue: string): void { const v = this.o.vues[vue]; if (v) this.o.cam.poser(v) }

  private voile: HTMLElement | null = null
  /** L'image se ferme au noir (`oui`) puis se rouvre : on passe dans un autre coin du même lieu (le terrier, l'atelier). */
  async noir(oui: boolean): Promise<void> {
    if (!this.voile) {
      this.voile = document.createElement('div')
      this.voile.style.cssText = 'position:fixed;inset:0;background:#0D0906;opacity:0;pointer-events:none;transition:opacity .45s;z-index:5'
      document.body.append(this.voile)
      void this.voile.offsetWidth
    }
    this.voile.style.opacity = oui ? '1' : '0'
    await new Promise((f) => setTimeout(f, 480))
  }

  // ─── Marcher ───
  sautiller(pts: Vector3[], pas = 0.4): Promise<void> {
    const auSol = (l: Vector3[]) => l.map((p) => p.setY(this.o.sol(p.x, p.z)))
    // Elle contourne ce qui se dresse sur son chemin (sonde, 23/12 : l'aile dans la bâche d'un miroir, un sapin, un banc).
    const j = auSol(contourner(auSol(this.horsDesGens(jalonner([this.plume.racine.position.clone(), ...pts], pas))), solidesDuLieu(this.o.R.monde), 0.3, this.o.sol))
    return new Promise((tenir) => (this.trajet = { s: enRoute(j, this.plume, this.vies.get(this.plume)!, { vole: true, pause: 0.03 / VITE }), t: 0, tenir }))
  }
  /** Aucun pas ne passe à travers ceux qui sont là (src/ecart.ts) : Plume sortait de la tour dans Hector (Jérémie, 24/12). Le but
   *  ne bouge pas : la page l'a choisi. */
  private horsDesGens(j: Vector3[]): Vector3[] {
    const la = this.plume.racine.position, gens = Object.values(this.o.autres ?? {}).filter((b) => {
      let vu: Object3D | null = b.racine
      while (vu && vu.visible) vu = vu.parent
      return !vu && Math.abs(b.racine.position.y - la.y) < 1.5
    })
    return gens.length ? [...ecarter(j, this.plume, gens).slice(0, -1), j[j.length - 1]] : j
  }
  /** Par ces points tels quels, à leur propre hauteur (une galerie qui descend) : elle ne vole pas et ne contourne rien. */
  parLesPoints(pts: Vector3[]): Promise<void> {
    return this.suivreTrajet(enRoute(jalonner([this.plume.racine.position.clone(), ...pts]), this.plume, this.vies.get(this.plume)!, { vole: false, pause: 0.03 / VITE }))
  }
  /** Des bonds, un par point (une marche, un trou où l'on saute) : oiseau ou pas, tout le monde saute. `lacet` : sans se
   *  tourner vers où l'on va (monter à reculons sur un banc). */
  bondir(pts: Vector3[], f: FormeSaut = GRAND, lacet?: number): Promise<void> {
    const s = new Sautiller([this.plume.racine.position.clone(), ...pts], f, 0.06, this.vies.get(this.plume)!)
    return this.suivreTrajet(lacet === undefined ? s : { duree: s.duree, a: (t) => ({ ...s.a(t), lacet }) })
  }
  private suivreTrajet(s: Trajet): Promise<void> { return new Promise((tenir) => (this.trajet = { s, t: 0, tenir })) }
  async allerA([x, z, l]: Place, par: [number, number][] = []): Promise<void> {
    if (this.plume.racine.position.distanceTo(this.auSol(x, z)) > 0.05) await this.sautiller([...this.revenir(), ...par.map(([a, b]) => this.auSol(a, b)), this.auSol(x, z)])
    this.lacet = l
  }
  private revenir(): Vector3[] { const r = this.retour; this.retour = []; return r }
  poser([x, z, l]: Place): void { this.retour = []; this.trajet = null; this.plume.asseoir?.(null); this.plume.racine.position.copy(this.auSol(x, z)); this.lacet = l }
  tourner(vers: Vector3): void { this.lacet = Math.atan2(vers.x - this.plume.racine.position.x, vers.z - this.plume.racine.position.z) }
  /** Le chemin d'une sortie (du point d'attente au bout), en points au sol. */
  chemin(vers: string): Vector3[] { return (this.o.lieu.touchables.find((t) => t.vers === vers)?.chemin ?? []).map(([x, z]) => this.auSol(x, z)) }
  /** Arriver par la sortie `depuis` (Plume posée au bout, elle remonte le chemin jusqu'à l'attente) ; sinon à l'attente. */
  async arriver(depuis: string | null): Promise<void> {
    const ch = depuis ? this.chemin(depuis).reverse() : []
    if (ch.length < 2) { this.poser(this.o.lieu.plume); return }
    this.poser([ch[0].x, ch[0].z, 0])
    await this.sautiller(ch.slice(1))
    this.lacet = this.o.lieu.plume[2]
  }
  /** Partir par la sortie `vers` : du point d'attente (on y repasse) au bout du chemin. */
  async partir(vers: string): Promise<void> {
    const ch = this.chemin(vers)
    if (!ch.length) return
    await this.sautiller([...this.revenir(), ...ch])
  }

  // ─── Toucher ce que le moteur ouvre ───
  /** Des objets de la page qui ne sont pas du décor de l'atelier (le jardin caché de Caramel) : par leur nom. */
  readonly enPlus: Record<string, ObjetLieu> = {}
  private objet = (nom: string): ObjetLieu | undefined => {
    if (this.enPlus[nom]) return this.enPlus[nom]
    if (nom.startsWith('perso:')) { const p = this.o.autres?.[nom.slice(6)]; return p ? { racine: p.racine } : undefined }
    const o = this.o.M(nom)
    return o ? { racine: o.racine, zones: o.fiche.zones } : undefined
  }
  /** Les ids ouverts → touchables : une sortie du lieu, ou une chose de la page. */
  private touchables(ids: string[]): Touchable[] {
    return ids.flatMap((id) => {
      const s = this.o.lieu.touchables.find((t) => t.vers === id)
      if (s) return [s]
      const c = this.o.choses[id]
      return c ? [{ vers: id, objets: c.objets, zones: c.zones, repere: c.repere, dessus: c.dessus }] : []
    })
  }
  /** L'enfant touche l'un des `ids` ouverts ; Plume y va, sauf si `aller` dit non (la place de la chose, ou le chemin de la sortie), puis rend l'id. */
  toucher(ids: string[], aller: boolean | ((id: string) => boolean) = true): Promise<string> {
    const t = this.touchables(ids)
    this.ouvertsIci = t
    this.nav.montrer({ ...this.o.lieu, touchables: t }, new Set(t.map((x) => x.vers)), this.objet)
    this.pret = true
    return new Promise((ok) => {
      this.touche = async (x) => {
        this.fermer()
        if (typeof aller === 'function' ? aller(x.vers) : aller) {
          const c = this.o.choses[x.vers]
          if (c?.place) { await this.allerA(c.place, c.par); this.retour = (c.par ?? []).map(([a, b]) => this.auSol(a, b)).reverse() }
          else if (!c) await this.partir(x.vers)
        }
        ok(x.vers)
      }
    })
  }
  /** L'enfant a choisi autrement (un bouton écrit) : plus rien ne se touche, la promesse de `toucher` est oubliée. */
  cesser(): void { this.fermer() }
  /** Ce que la page prête au passage d'une mascotte (src/passage-jeu.ts) ; `dire` : la voix de la page du moteur. */
  pagePassage(dire: Paroles): PageJeu {
    let suite: ((t: Touchable) => void) | null = null, parle = false
    return {
      dire: async (r) => { parle = true; try { await dire(r.qui, r.texte) } finally { parle = false } },
      toucher: (t) => {
        this.ouvertsIci = t
        this.nav.montrer({ ...this.o.lieu, touchables: t }, new Set(t.map((x) => x.vers)), this.objet)
        this.pret = true
        return new Promise((ok) => (this.touche = suite = (x) => { this.fermer(); ok(x) }))
      },
      fermer: () => this.fermer(),
      occupee: () => parle || this.enTrainDeLire,
      pause: (oui) => { this.pret = !oui && this.touche === suite },
      noter: () => {},
    }
  }
  private fermer(): void { this.nav.cacher(); this.pret = false; this.touche = null; this.ouvertsIci = [] }
  /** Le robot : où toucher à l'écran pour un id ouvert (pixels de la page). */
  ou(id: string): [number, number] | null {
    const p = this.nav.ecran(id, this.o.R.camera, this.canvas)
    return p ? [p.x, p.y] : null
  }
  get ouverts(): string[] { return this.ouvertsIci.map((t) => t.vers) }
  private brancherToucher(): void {
    const rayon = new Raycaster(), c = this.canvas
    let appui: { x: number; y: number } | null = null
    const versRayon = (e: PointerEvent) => { const r = c.getBoundingClientRect(); rayon.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.o.R.camera) }
    c.addEventListener('pointerdown', (e) => (appui = { x: e.clientX, y: e.clientY }))
    c.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; versRayon(e); c.style.cursor = this.nav.survoler(this.pret ? rayon : null) ? 'pointer' : '' })
    c.addEventListener('pointerleave', () => { this.nav.survoler(null); c.style.cursor = '' })
    this.nav.prendre = (t) => { if (this.pret && this.touche && (!this.mener || this.menerEtToucher)) this.touche(t) }      // touchée pendant qu'on parlait encore
    c.addEventListener('pointerup', (e) => {
      if ((this.mener && !this.menerEtToucher) || !appui || Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 8) return
      versRayon(e)
      const t = this.pret && this.touche ? this.nav.toucher(rayon) ?? this.nav.aCote(rayon) : null
      if (t) this.touche!(t)
    })
  }

  // ─── Lire de près ───
  /** `o` null : un écrit tenu en main (pas d'objet dans le décor) : montré en grand sans s'approcher. */
  async lire(o: Objet | null, nom: string, texte: string, style: Style): Promise<void> {
    this.enLecture = texte
    if (o) await this.lecture.approcher(o, nom, texte, style, 1.4 / VITE)
    else { this.ecran.texte.textContent = insecable(texte); this.ecran.boite.className = `lecture-pres en-main ${style.matiere} ${style.ecriture}`; this.ecran.boite.hidden = false }
    await new Promise<void>((r) => (this.aLu = r))
    if (o) await this.lecture.revenir(1.1 / VITE)
    else this.ecran.boite.hidden = true
  }
  get enTrainDeLire(): boolean { return !this.ecran.boite.hidden }
  /** Un bouton « Voilà ! » en bas à droite (un geste fini par l'enfant : les aiguilles mises). */
  voila(texte = 'Voilà l\'heure !'): Promise<void> {
    let b = document.querySelector<HTMLButtonElement>('#voila-pilote')
    if (!b) { b = document.createElement('button'); b.id = 'voila-pilote'; document.body.append(b) }
    b.textContent = texte
    b.hidden = false
    return new Promise((ok) => (b!.onclick = () => { b!.hidden = true; ok() }))
  }

  // ─── L'image ───
  image(dt: number): void {
    this.horloge += dt
    this.attentes.image()
    this.o.cam.suivre = !!this.trajet     // au téléphone, un long chemin se suit de plus près
    this.o.cam.image(dt)
    this.o.image(this.horloge, dt)
    const plume = this.plume
    if (this.trajet) {
      this.trajet.t += avance(this.trajet.s, dt)
      const a = this.trajet.s.a(this.trajet.t)
      plume.racine.position.copy(a.pos)
      this.lacet = a.lacet
      if (a.fini) { const t = this.trajet; this.trajet = null; t.tenir() }
    }
    const tete = (b: Personnage) => b.versMonde(b.position('head'))
    if (this.mener) this.mener(dt)
    else {
      plume.racine.rotation.y = this.lacet
      plume.racine.updateMatrixWorld(true)
      const vu = this.o.regard?.() ?? null
      const parleur = this.parle && this.parle !== 'plume' ? this.o.autres?.[this.parle] : undefined
      const ailleurs = this.parle && this.parle !== 'plume' ? this.o.tete?.(this.parle) : null
      vivre(plume, this.vies.get(plume)!, { t: this.horloge, regard: ailleurs ?? (parleur && parleur.racine.visible ? tete(parleur) : vu ?? this.o.R.camera.position), ecoute: !!parleur || !!ailleurs || !!vu, humeur: { content: 0.7 }, bouche: this.parle === 'plume' ? boucheEnCours() : 0, plus: this.trajet ? [{ nom: 'accroupir', u: this.trajet.s.a(this.trajet.t).accroupi }] : [] })
      this.vies.get(plume)!.image(dt)
    }
    for (const [id, p] of Object.entries(this.o.autres ?? {})) {
      if (!p.racine.visible) continue
      const v = this.vies.get(p)!
      p.racine.updateMatrixWorld(true)
      const tenue = this.o.tenue?.(id)
      vivre(p, v, { t: this.horloge, regard: tenue?.regard ?? tete(plume), ecoute: !!tenue, humeur: tenue?.humeur ?? { content: 0.8 }, fond: tenue?.fond, bouche: this.parle === id ? boucheEnCours() : 0, plus: this.o.plus?.(id) })
      v.image(dt)
    }
    this.o.apres?.(this.horloge, dt)
    this.nav.image(this.horloge, this.o.R.camera)
  }
  /** Lance la boucle (arrêtée par le robot : `figer`, puis `avancer`). */
  demarrer(): void {
    let avant = performance.now()
    this.o.R.renderer.setAnimationLoop(() => {
      const n = performance.now()
      if (document.documentElement.dataset.dort) { avant = n; return }
      const dt = Math.min(Math.max((n - avant) / 1000, 0), 0.2)
      avant = n
      this.image(dt * VITE)
      this.o.R.renderer.render(this.o.R.monde, this.o.R.camera)
    })
  }

  /** Branche la page sur la page du moteur (seulement dans un cadre `#pilote`). */
  piloter(s: Omit<Scene, 'parle'> & Partial<Scene> & Record<string, unknown>): void {
    if (!PILOTEE) return
    piloter({
      arriver: (depuis: string | null) => this.arriver(depuis),
      toucher: (ids: string[]) => this.toucher(ids),
      cesser: () => this.cesser(),
      parle: (qui: string | null) => { this.parle = qui; if (qui === 'plume') void this.vies.get(this.plume)!.jouer('oui', 0.7) },
      designer,
      surSurvol,
      parlerChemin: (vers: string | null) => this.nav.parler(vers),
      ou: (id: string) => this.ou(id),
      ronds: () => this.nav.reperes.vus,      // pour le robot : les flèches qu'on voit
      // Pour le robot : la boucle arrêtée, il avance le temps lui-même et ne dessine que ce qu'il regarde.
      figer: () => this.o.R.renderer.setAnimationLoop(null),
      avancer: (dt: number) => this.image(dt),
      rendre: () => this.o.R.renderer.render(this.o.R.monde, this.o.R.camera),
      lireAvec: (f: (t: string) => void) => { this.lireAvec = f },
      ...s,
    } as Scene)
  }
}

/** Une place déclarée par l'atelier sur un objet (`places` de sa fiche), dans le repère du monde : [x, z, lacet, y?]. */
export function placeDe(o: Objet, nom: string): Place & { y?: number } {
  const p = (o.fiche as { places?: Record<string, { en: [number, number]; lacet: number; y?: number }> }).places?.[nom]
  if (!p) throw new Error(`« ${o.id} » n'a pas de place « ${nom} »`)
  o.racine.updateMatrixWorld(true)
  const w = new Vector3(p.en[0], p.y ?? 0, p.en[1]).applyMatrix4(o.racine.matrixWorld)
  const r = Object.assign([w.x, w.z, p.lacet + o.racine.rotation.y] as Place, { y: w.y })
  return r
}

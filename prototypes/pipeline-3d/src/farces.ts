// Les farces au toucher, communes à tous les tableaux (lot F0 du chantier des farces, 22/12 ; demande de Jérémie du 21/12 :
// « sous tous les tableaux rajouter des éléments optionnels cliquables d'animation marrante »). Né au grenier du moulin
// (grenier-farces.ts) et à l'aire de jeux de la rue (village.ts) : la deuxième fois, c'est devenu commun.
//
// UNE FARCE se déclare, sans code, dans le fichier de décor du lieu (scene/<lieu>.decor.json, à côté de « decor » et de
// « sorties ») : « farces »: [{ id, anim, objets?, bouge?, duree?, rejouable?, son?, r? }]
//   - id        : le nom de la farce (et, par défaut, l'objet du décor qui bouge et qu'on touche) ;
//   - anim      : une animation commune (ANIMS ci-dessous) ou propre au lieu (la page la donne à monterFarces) ;
//   - objets    : ce qu'on touche pour la lancer (ids du décor ; défaut [bouge]) ; ils s'éclairent au survol ;
//   - bouge     : l'objet qui bouge (défaut : id) ; ses « parties » sont les ids « <bouge>.<nom> » (coffre.couvercle) ;
//   - duree     : la durée de la farce (défaut : celle de l'anim) ; rejouable (défaut vrai) : false = une seule fois ;
//   - son       : un petit bruit (SONS), false pour aucun (défaut : celui de l'anim) ;
//   - r         : les réglages de l'anim (hauteur, amplitude…), chacun avec sa valeur par défaut ;
//   - sol       : l'id (ou le nom d'objet) d'une grande cible utile SUR laquelle la farce est posée (la jetée entière,
//                 qu'on touche depuis le quai pour aller au bout du quai) : là, l'utile prend le toucher d'abord
//                 (navigation cherchée avant la farce) et la farce ne lui vole rien ; le contrôle des 30 cm ne la
//                 mesure pas à cette cible-là, seulement si le pied de la farce est bien dessus (lot F1) ;
//   - pres      : seulement si la farce est à moins de 30 cm d'une cible utile ET qu'on ne peut pas la déplacer
//                 (objet déjà là avant la règle) : la raison, et le robot qui prouve que l'utile garde son toucher.
//
// LES RÈGLES (Jérémie, 21 et 22/12) :
//   - rien ne brille au repos ; à la souris, ce qu'on survole s'éclaire légèrement (`survoler`) ; au doigt, rien : les
//     farces se découvrent en touchant ;
//   - l'utile d'abord : la page cherche d'abord ce que l'histoire attend (navigation, puzzle, geste), la farce seulement
//     si le doigt n'a rien trouvé ; et une farce se tient à 30 cm au moins de toute cible utile (ECART_UTILE ; contrôle
//     de construction : outils/farces.ts ; au montage : `tropPres`) ;
//   - le verrou (`farcesOuvertes`) : aucune farce pendant une réplique, un défi, un geste guidé, ni dans le noir ;
//   - une farce ne déplace personne, ne dit rien (pas de voix), ne donne rien (on ne gagne rien) : un petit bruit, oui ;
//   - jamais sur un personnage de l'histoire ni un objet utile (UTILES) ; on AJOUTE des objets au décor, on n'en déplace pas.
import { AdditiveBlending, Box3, CanvasTexture, Matrix4, Sprite, SpriteMaterial, Mesh, MeshBasicMaterial, Quaternion, Ray, RingGeometry, SphereGeometry, Vector3, type Camera, type MeshStandardMaterial, type Object3D, type Raycaster } from 'three'
import type { Objet } from './tableau'

/** L'écart minimal entre une farce et une cible utile (m) : sinon la farce « vole » le toucher (piège du grenier, 21/12). */
export const ECART_UTILE = 0.3
/** Ce qui ne fait jamais de farce : les objets que l'histoire attend (et les personnages, qui ne sont pas dans le décor). */
export const UTILES = /^(lettre|sacoche|boite|drapeau|fagot|tronc|cloche|horloge|longue-vue|longuevue|barometre|poteau|tilleul|filet|rebord|morceau|cadre|enveloppe|trappe|panneau)/

export interface DeclFarce {
  id: string
  anim: string
  objets?: string[]
  bouge?: string
  duree?: number
  rejouable?: boolean
  son?: Son | false
  r?: Record<string, number>
  pres?: string
  sol?: string
}

/** Les farces d'un fichier de décor (vide s'il n'en dit pas). */
export const lireFarces = (json: unknown): DeclFarce[] => (Array.isArray(json) ? [] : ((json as { farces?: DeclFarce[] })?.farces ?? []))

// ─── Le verrou ──────────────────────────────────────────────────────────────────────────────────────────────────
/** Ce que la page sait d'elle-même. `parle` : une réplique en cours ; `defi` : un défi à l'écran (lecture, épreuve) ;
 *  `geste` : un geste guidé (une chose tenue, un radeau poussé) ; `noir` : le fondu (0 à 1) ; `ailleurs` : le lieu des
 *  farces n'est pas celui qu'on voit. */
export interface EtatPage { parle?: boolean; defi?: boolean; geste?: boolean; noir?: number; ailleurs?: boolean }
/** Les farces sont-elles ouvertes ? (la même règle pour toutes les pages) */
export const farcesOuvertes = (e: EtatPage): boolean => !e.parle && !e.defi && !e.geste && !e.ailleurs && (e.noir ?? 0) < 0.5

// ─── Les petits bruits (synthétisés : aucun fichier) ───────────────────────────────────────────────────────────
export type Son = 'boing' | 'pouf' | 'plouf' | 'cui' | 'bzz' | 'toc' | 'grince' | 'tic' | 'fiou' | 'flap' | 'ding' | 'roule' | 'pschit' | 'ploc' | 'scintille' | 'ronfle' | 'tonnerre' | 'trois-coups' | 'rideau' | 'bravos' | 'air' | 'sifflet' | 'tchou' | 'bele' | 'chanson' | 'hihan' | 'hennit' | 'ouaf' | 'grince-flute' | 'gratte' | 'cloche'
let ctx: AudioContext | null = null
let sonsOuverts = true
/** Couper ou rouvrir les bruits des farces (la page, une option des parents). */
export function sonsDesFarces(on: boolean): void { sonsOuverts = on }
function note(c: AudioContext, de: number, a: number, debut: number, duree: number, type: OscillatorType, fort: number): void {
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + debut
  o.type = type
  o.frequency.setValueAtTime(de, t)
  o.frequency.exponentialRampToValueAtTime(a, t + duree)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(fort, t + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree)
  o.connect(g).connect(c.destination)
  o.start(t)
  o.stop(t + duree + 0.05)
}
function souffle(c: AudioContext, debut: number, duree: number, fort: number, coupe: number): void {
  const n = Math.floor(c.sampleRate * duree), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n)
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + debut
  s.buffer = b
  f.type = 'lowpass'
  f.frequency.value = coupe
  g.gain.value = fort
  s.connect(f).connect(g).connect(c.destination)
  s.start(t)
}
const SONS: Record<Son, (c: AudioContext) => void> = {
  boing: (c) => { note(c, 220, 660, 0, 0.14, 'sine', 0.12); note(c, 660, 380, 0.14, 0.18, 'sine', 0.08) },
  pouf: (c) => souffle(c, 0, 0.35, 0.18, 900),
  plouf: (c) => { note(c, 500, 140, 0, 0.18, 'sine', 0.12); souffle(c, 0.05, 0.3, 0.1, 1800) },
  cui: (c) => [0, 0.11, 0.22].forEach((d) => note(c, 2300, 3000, d, 0.07, 'sine', 0.05)),
  bzz: (c) => note(c, 180, 230, 0, 0.6, 'sawtooth', 0.025),
  toc: (c) => { note(c, 900, 600, 0, 0.06, 'triangle', 0.1); note(c, 700, 500, 0.1, 0.06, 'triangle', 0.08) },
  grince: (c) => note(c, 420, 760, 0, 0.35, 'sawtooth', 0.025),
  tic: (c) => note(c, 1800, 1500, 0, 0.04, 'square', 0.03),
  fiou: (c) => note(c, 400, 1400, 0, 0.3, 'sine', 0.07),
  flap: (c) => [0, 0.08, 0.16, 0.24].forEach((d) => souffle(c, d, 0.05, 0.12, 1200)),
  ding: (c) => note(c, 1568, 1560, 0, 0.6, 'sine', 0.06),
  pschit: (c) => { souffle(c, 0, 0.7, 0.14, 3200); note(c, 300, 700, 0, 0.25, 'sine', 0.04) },
  roule: (c) => [0, 0.09, 0.18, 0.27].forEach((d, i) => note(c, 300 - i * 30, 260 - i * 30, d, 0.06, 'triangle', 0.08)),
  ploc: (c) => { note(c, 1400, 520, 0.0, 0.09, 'sine', 0.1); note(c, 900, 700, 0.12, 0.05, 'sine', 0.03) },
  // Le petit théâtre (jeu annexe 2) : une tôle secouée, les trois coups, le rideau, les bravos, quelques notes.
  tonnerre: (c) => { souffle(c, 0, 1.8, 0.5, 260); [0, 0.13, 0.3, 0.5, 0.75].forEach((d) => souffle(c, d, 0.5, 0.28, 700)); note(c, 70, 38, 0, 1.4, 'sine', 0.2) },
  'trois-coups': (c) => [0, 0.55, 1.1].forEach((d) => { note(c, 190, 90, d, 0.16, 'triangle', 0.3); souffle(c, d, 0.09, 0.25, 700) }),
  rideau: (c) => souffle(c, 0, 1.1, 0.07, 1500),
  bravos: (c) => { for (let i = 0; i < 46; i++) souffle(c, Math.random() * 2.4, 0.05, 0.1 + Math.random() * 0.08, 2200 + Math.random() * 1800) },
  air: (c) => [523, 659, 784, 659, 523, 659, 784, 1047].forEach((f, i) => note(c, f, f, i * 0.28, 0.42, 'triangle', 0.07)),
  // Le rouge-gorge chante pour l'horloge à oiseau (passage de Rubis) : trois petites phrases perlées.
  chanson: (c) => [[2093, 2637], [2349, 1976], [2637, 3136], [0, 0], [3136, 2637], [2349, 2794], [2637, 2093], [0, 0], [2093, 2637], [2637, 3136], [3136, 4186]].forEach(([de, a], i) => { if (de) { note(c, de, a, i * 0.2, 0.15, 'sine', 0.06); note(c, a, de, i * 0.2 + 0.09, 0.08, 'triangle', 0.02) } }),
  // Le petit train (22/12) : deux notes tenues et un peu de vapeur ; un « tchou » de la cheminée ; le mouton du wagon.
  sifflet: (c) => { for (const [d, l] of [[0, 0.22], [0.3, 0.6]]) { note(c, 880, 900, d, l, 'triangle', 0.09); note(c, 1108, 1130, d, l, 'triangle', 0.07) } souffle(c, 0.3, 0.6, 0.06, 4000) },
  tchou: (c) => souffle(c, 0, 0.16, 0.07, 700),
  bele: (c) => [0, 0.09, 0.18, 0.27, 0.36].forEach((d, i) => note(c, i % 2 ? 370 : 430, i % 2 ? 430 : 370, d, 0.12, 'sawtooth', 0.04)),
  // Les visiteurs du port (courrier du jour) : l'âne (aigu, grave, deux fois), le cheval (un tremblé qui descend), le chien.
  hihan: (c) => [0, 0.72].forEach((d) => { note(c, 480, 700, d, 0.26, 'sawtooth', 0.035); note(c, 330, 240, d + 0.3, 0.34, 'sawtooth', 0.045) }),
  hennit: (c) => Array.from({ length: 11 }, (_, i) => note(c, 1050 - i * 55, 900 - i * 50, i * 0.075, 0.08, 'triangle', 0.09 - i * 0.005)),
  ouaf: (c) => [0, 0.24].forEach((d) => { note(c, 520, 230, d, 0.13, 'sawtooth', 0.05); souffle(c, d, 0.1, 0.08, 1400) }),
  /** Une invention qui ronfle (jeu annexe 3) : une bouffée grave, puis un petit sifflement. */
  ronfle: (c) => { note(c, 95, 70, 0, 0.8, 'sawtooth', 0.03); note(c, 700, 520, 1.2, 0.7, 'sine', 0.02) },
  /** Une fausse note de la flûte de Pépin (jeu annexe 15). */
  'grince-flute': (c) => { note(c, 880, 860, 0, 0.18, 'sine', 0.09); note(c, 830, 700, 0.18, 0.45, 'triangle', 0.08) },
  /** Des griffes sous une planche (la nuit de guet). */
  gratte: (c) => [0, 0.07, 0.15, 0.21].forEach((d) => souffle(c, d, 0.06, 0.3, 2600)),
  // La cloche de la tour (horloge détraquée) : un bourdon, sa tierce mineure et ses aigus qui s'éteignent d'abord.
  cloche: (c) => { for (const [f, fort, duree] of [[131, 0.1, 3.4], [262, 0.13, 2.8], [314, 0.07, 2], [393, 0.05, 1.5], [524, 0.06, 1.2], [786, 0.03, 0.6]]) note(c, f, f * 0.998, 0, duree, 'sine', fort); souffle(c, 0, 0.05, 0.12, 2400) },
  scintille: (c) => [0, 0.09, 0.18, 0.27].forEach((d, i) => note(c, 1760 + i * 220, 1760 + i * 220, d, 0.25, 'sine', 0.035)),
}
/** Joue un petit bruit (sans bruit si le navigateur n'a pas de son, ou si les bruits sont coupés). */
export function jouerSon(s: Son): void {
  if (!sonsOuverts) return
  try {
    const C = globalThis.AudioContext ?? (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!C) return
    ctx ??= new C()
    if (ctx.state === 'suspended') void ctx.resume()
    SONS[s](ctx)
  } catch { /* pas de son */ }
}

// ─── Les animations ─────────────────────────────────────────────────────────────────────────────────────────────
export const lisse = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x) }
export const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1)
export const q = (axe: Vector3, a: number) => new Quaternion().setFromAxisAngle(axe, a)

/** Une farce montée, telle que son animation la voit. */
export interface Vive {
  decl: DeclFarce
  /** L'objet qui bouge (undefined si le décor ne l'a pas). */
  o: Objet | undefined
  /** Une partie de l'objet qui bouge (« couvercle » → l'objet « coffre.couvercle »), ou un autre objet par son id complet. */
  partie(nom: string): Objet | undefined
  /** Un réglage de l'anim (r dans la déclaration), ou sa valeur par défaut. */
  r(nom: string, defaut: number): number
  /** La pose de repos d'un objet (prise au montage). */
  base(o: Objet): { p: Vector3; q: Quaternion }
  /** Pose un objet : son repos, déplacé de `d` (repère du lieu) et tourné de `r` (dans son propre repère). */
  poser(o: Objet | undefined, d?: Vector3, r?: Quaternion): void
  /** Le groupe du lieu (les effets y vont : farine, gouttes). */
  ou: Object3D
  /** Le vent (0 à 1), si la page en a un. */
  vent(): number
  /** Pour l'anim : ce qu'elle a préparé au montage. */
  etat: Record<string, unknown>
}
/** Une animation : `image` reçoit `u`, les secondes depuis le toucher (99 : jamais touchée ; finie aussi, sauf `toujours`), et `t`, l'horloge.
 *  Sans `toujours`, elle n'est appelée que pendant la farce (et une fois après, pour rendre la pose de repos) : le
 *  reste du temps, l'objet est laissé à ce que fait le décor (decor.ts : ce qui flotte tangue). */
export interface Anim {
  duree: number
  son?: Son
  toujours?: (f: Vive) => boolean
  monter?(f: Vive): void
  image(f: Vive, u: number, t: number): void
}

// Les effets : des gouttes (ou de la farine) qui jaillissent, un rond sur l'eau qui s'élargit.
export interface Jet { m: Mesh[]; dir: Vector3[]; rond: Mesh | null }
/** Un jet de `n` gouttes (ou de farine) de couleur `couleur`, et un rond sur l'eau si `rond` : caché jusqu'à `jaillir`. */
export function jet(f: Vive, n: number, couleur: string, rayon: number, rond: boolean): Jet {
  const mat = new MeshBasicMaterial({ color: couleur, transparent: true, depthWrite: false, opacity: 0 })
  const m = Array.from({ length: n }, () => { const x = new Mesh(new SphereGeometry(rayon, 6, 4), mat); x.visible = false; f.ou.add(x); return x })
  const dir = m.map((_, i) => { const a = (i / n) * Math.PI * 2 * 2.618; return new Vector3(Math.cos(a) * (0.4 + (i % 3) * 0.2), 1, Math.sin(a) * (0.4 + (i % 4) * 0.15)) })
  let r: Mesh | null = null
  if (rond) {
    r = new Mesh(new RingGeometry(0.8, 1, 24), new MeshBasicMaterial({ color: '#FFFFFF', transparent: true, depthWrite: false, opacity: 0, blending: AdditiveBlending }))
    r.rotation.x = -Math.PI / 2
    r.visible = false
    f.ou.add(r)
  }
  return { m, dir, rond: r }
}
/** Montre un jet `w` secondes après son départ, en `p` (repère du lieu), de taille `s`. */
export function jaillir(j: Jet, p: Vector3, w: number, s = 1): void {
  const on = w >= 0 && w < 0.9
  const mat = j.m[0].material as MeshBasicMaterial
  mat.opacity = on ? 0.9 * (1 - w / 0.9) : 0
  j.m.forEach((m, i) => {
    m.visible = on
    if (!on) return
    const d = j.dir[i]
    m.position.set(p.x + d.x * 0.25 * s * w, p.y + (d.y * 1.6 * w - 4.9 * w * w) * s * 0.5, p.z + d.z * 0.25 * s * w)
  })
  if (j.rond) {
    const r = j.rond, ron = w >= 0 && w < 1.4
    r.visible = ron
    if (ron) { r.position.set(p.x, p.y + 0.003, p.z); r.scale.setScalar(0.03 + 0.25 * s * w); (r.material as MeshBasicMaterial).opacity = 0.5 * (1 - w / 1.4) }
  }
}

/** Les animations communes. Les réglages (r) et leur valeur par défaut sont dits à chacune. */
export const ANIMS: Record<string, Anim> = {
  /** Secouer : frissonne de gauche à droite, puis se calme. r : amp (0,18 rad), freq (28). */
  secouer: {
    duree: 1.2, son: 'toc',
    image(f, u) {
      const a = u < 1.2 ? f.r('amp', 0.18) * Math.exp(-u * 3) * Math.sin(u * f.r('freq', 28)) : 0
      f.poser(f.o, undefined, q(Z, a).multiply(q(X, a * 0.4)))
    },
  },
  /** Sautiller : trois petits sauts sur place. r : haut (0,08 m), sauts (3). */
  sautiller: {
    duree: 1.5, son: 'boing',
    image(f, u) {
      const n = f.r('sauts', 3), d = 1.5 / n
      const s = u < 1.5 ? Math.abs(Math.sin((u / d) * Math.PI)) * f.r('haut', 0.08) * (1 - u / 1.8) : 0
      f.poser(f.o, new Vector3(0, s, 0), q(Y, u < 1.5 ? 0.25 * Math.sin(u * 8) : 0))
    },
  },
  /** Rebondir (le ballon de l'aire de jeux) : trois rebonds qui s'amortissent, en tournant. r : haut (0,5 m). */
  rebondir: {
    duree: 2.4, son: 'boing',
    image(f, u) {
      if (u >= 2.4) return f.poser(f.o)
      f.poser(f.o, new Vector3(0, f.r('haut', 0.5) * Math.exp(-u * 1.3) * Math.abs(Math.sin(u * 4.2)), 0), q(Z, -u * 5 * Math.exp(-u * 0.6)))
    },
  },
  /** Culbute (le seau du bac à sable) : saute, fait la culbute, retombe. r : haut (1,4 : hauteur = haut·u·(1-u)). */
  culbute: {
    duree: 0.9, son: 'boing',
    image(f, u) {
      if (u >= 0.9) return f.poser(f.o)
      const v = u / 0.9
      f.poser(f.o, new Vector3(0, f.r('haut', 1.4) * v * (1 - v), 0), q(X, v * Math.PI * 2))
    },
  },
  /** Tourner sur soi (un globe trop vite, une girouette folle) : r : tours (3), axe (0 : y, 1 : x, 2 : z). */
  tourner: {
    duree: 2.2, son: 'fiou',
    image(f, u) {
      const v = Math.min(1, u / 2.2), a = f.r('tours', 3) * Math.PI * 2 * (1 - (1 - v) * (1 - v))
      f.poser(f.o, undefined, q([Y, X, Z][f.r('axe', 0)] ?? Y, u < 2.2 ? a : 0))
    },
  },
  /** Basculer (le cheval à bascule) : se balance sur ses patins (il roule sur l'arc de rayon `rayon` de sa fiche)
   *  et s'arrête peu à peu. r : amp (0,32 rad), amort (0,55), freq (4,2), rayon (fiche, sinon 0,35 m). */
  basculer: {
    duree: 7, son: 'grince',
    image(f, u) {
      const o = f.o
      if (!o) return
      const a = u < 7 ? f.r('amp', 0.32) * Math.exp(-u * f.r('amort', 0.55)) * Math.sin(u * f.r('freq', 4.2)) : 0
      const R = f.r('rayon', (o.fiche as unknown as { rayon?: number }).rayon ?? 0.35)
      // Rouler sans glisser : le centre de l'arc avance de R·a ; l'origine tourne autour de ce centre.
      const c = new Vector3(0, R, 0)
      const d = c.clone().add(new Vector3(0, 0, R * a)).sub(c.clone().applyQuaternion(q(X, a)))
      f.poser(o, d.applyQuaternion(f.base(o).q), q(X, a))
    },
  },
  /** Balancer (la lanterne du grenier, la balançoire de la rue, une enseigne) : poussé, part en grands allers-retours
   *  qui s'amortissent. r : amp (0,45), amort (0,38), freq (3,1), travers (0,4 : un peu de côté aussi) ;
   *  au repos : repos (0 : immobile), vitRepos (0,7), phase (0) ; le vent de la page grossit le repos (× 1 + 4 vent). */
  balancer: {
    duree: 9, son: 'grince',
    toujours: (f) => f.r('repos', 0) > 0,
    image(f, u, t) {
      const pousse = u < f.decl.duree! ? f.r('amp', 0.45) * Math.exp(-u * f.r('amort', 0.38)) * Math.sin(u * f.r('freq', 3.1)) : 0
      const a = f.r('repos', 0) * (1 + 4 * f.vent()) * Math.sin(t * f.r('vitRepos', 0.7) + f.r('phase', 0)) + pousse
      const tr = f.r('travers', 0.4)
      f.poser(f.o, undefined, tr ? q(X, a).multiply(q(Z, tr * a * Math.sin(u * 1.3))) : q(X, a))
    },
  },
  /** Le diable dans sa boîte (le coffre du grenier) : le couvercle (partie « couvercle ») s'ouvre, le diable (partie
   *  « diable ») jaillit sur son ressort, rebondit, rentre ; le couvercle retombe. r : ouvre (1,9 rad). */
  diable: {
    duree: 3.5, son: 'boing',
    monter(f) { const di = f.partie('diable'); if (di) { di.racine.scale.set(1, 0.08, 1); di.racine.visible = false } },
    image(f, u) {
      const ouvert = u < 0.25 ? lisse(u / 0.25) : u < 3.1 ? 1 : u < 3.5 ? 1 - lisse((u - 3.1) / 0.4) : 0
      f.poser(f.partie('couvercle'), undefined, q(X, -f.r('ouvre', 1.9) * ouvert))
      const di = f.partie('diable')
      if (!di) return
      let s = 0.08
      if (u >= 0.15 && u < 2.6) s = 1 + 0.35 * Math.exp(-(u - 0.15) * 2.2) * Math.sin((u - 0.15) * 14) - 0.92 * Math.max(0, 1 - (u - 0.15) / 0.12)
      else if (u >= 2.6 && u < 3.0) s = 1 - 0.92 * lisse((u - 2.6) / 0.4)
      f.poser(di, undefined, q(Z, u > 0.15 && u < 2.6 ? 0.25 * Math.sin(u * 6) * Math.exp(-(u - 0.15)) : 0))
      di.racine.scale.set(1, Math.max(0.08, s), 1)
      di.racine.visible = ouvert > 0.05 || u < 0.15
      if (u >= 3.4) di.racine.visible = false
    },
  },
  /** Le nuage (le sac de farine ; de la poussière, du pollen) : l'objet s'affaisse, un nuage sort par le haut.
   *  r : bouche (0,3 m au-dessus de l'origine), grains (16) ; couleur : #FFFDF6 (farine) ou r.gris = 1 (poussière). */
  nuage: {
    duree: 2, son: 'pouf',
    monter(f) {
      const n = f.r('grains', 16)
      const mat = new MeshBasicMaterial({ color: f.r('gris', 0) ? '#C9BFA8' : '#FFFDF6', transparent: true, depthWrite: false, opacity: 0 })
      const flocons = Array.from({ length: n }, (_, i) => {
        const m = new Mesh(new SphereGeometry(1, 8, 6), mat)
        m.visible = false
        f.ou.add(m)
        const a = (i / n) * Math.PI * 2 * 2.618
        return { m, dir: new Vector3(Math.cos(a) * (0.3 + (i % 3) * 0.2), 1, Math.sin(a) * (0.3 + (i % 4) * 0.15)).normalize(), v: 0.25 + (i % 5) * 0.06, r: 0.018 + (i % 3) * 0.008 }
      })
      Object.assign(f.etat, { mat, flocons, bouche: f.o ? f.base(f.o).p.clone().add(new Vector3(0, f.r('bouche', 0.3), 0)) : new Vector3() })
    },
    image(f, u) {
      const { mat, flocons, bouche } = f.etat as { mat: MeshBasicMaterial; flocons: { m: Mesh; dir: Vector3; v: number; r: number }[]; bouche: Vector3 }
      const pf = u < 0.6 ? Math.sin((u / 0.6) * Math.PI) : 0
      f.poser(f.o)
      f.o?.racine.scale.set(1 + 0.08 * pf, 1 - 0.12 * pf, 1 + 0.08 * pf)
      mat.opacity = u < 2 ? 0.85 * Math.min(1, u / 0.1) * (1 - lisse((u - 0.4) / 1.6)) : 0
      for (const fl of flocons) {
        fl.m.visible = u < 2
        if (!fl.m.visible) continue
        const w = Math.min(u, 2)
        fl.m.position.copy(bouche).addScaledVector(fl.dir, fl.v * (1 - Math.exp(-w * 2.2)) / 0.9)
        fl.m.position.y += 0.03 * w
        fl.m.scale.setScalar(fl.r * (1 + w * 1.6))
      }
    },
  },
  /** Glisser (l'ourson du toboggan, une baguette qui roule de l'étal) : glisse en descendant de (dx, dy) en penchant de
   *  `pente`, reste un peu en bas, puis remonte d'un grand bond. r : dx (1,27), dy (-0,83), pente (-0,55), bond (0,7). */
  glisser: {
    duree: 4.1, son: 'fiou',
    image(f, u) {
      const dx = f.r('dx', 1.27), dy = f.r('dy', -0.83), pente = f.r('pente', -0.55)
      let d = new Vector3(), rz = 0
      if (u < 0.25) d.y = 0.06 * Math.sin((u / 0.25) * Math.PI)
      else if (u < 1.1) { const v = ((u - 0.25) / 0.85) ** 2; d = new Vector3(dx * v, dy * v, 0); rz = pente }
      else if (u < 3.4) { d = new Vector3(dx, dy, 0); rz = pente * Math.max(0, 1 - (u - 1.1) * 3) + 0.08 * Math.sin((u - 1.1) * 9) * Math.exp(-(u - 1.1) * 2) }
      else if (u < 4.1) { const v = (u - 3.4) / 0.7; d = new Vector3(dx * (1 - v), dy * (1 - v) + f.r('bond', 0.7) * Math.sin(v * Math.PI), 0); rz = v * Math.PI * 2 }
      f.poser(f.o, d, q(Z, rz))
    },
  },
  /** Rentrer (l'escargot dans sa coquille, le hérisson en boule) : se ratatine, puis ressort. r : x (0,5), y (0,2) ;
   *  va (0 : immobile) : au repos, l'objet se promène de ± va mètres le long de x, très lentement (vitesse vit 0,04). */
  rentrer: {
    duree: 3.5, son: 'tic',
    toujours: (f) => f.r('va', 0) > 0,
    image(f, u, t) {
      const o = f.o
      if (!o) return
      const va = f.r('va', 0), ph = f.r('phase', 0), vit = f.r('vit', 0.04)
      f.poser(o, new Vector3(va * Math.sin(t * vit + ph), 0, 0))
      if (va) o.tour.multiply(q(Y, Math.cos(t * vit + ph) >= 0 ? 0 : Math.PI))
      const r = u < 3.5 ? Math.min(1, u / 0.2, (3.5 - u) / 0.5) : 0
      o.racine.scale.set(1 - f.r('x', 0.5) * r, 1 - f.r('y', 0.2) * r, 1)
    },
  },
  /** S'envoler (le moineau de la place, une coccinelle, une mouette) : s'envole en arc, fait un tour, revient se poser.
   *  Ailes : parties « g » et « d » (battent en vol). r : haut (2,2 m), large (1,6 m). */
  envoler: {
    duree: 3.2, son: 'flap',
    image(f, u, t) {
      const o = f.o
      if (!o) return
      const vol = u < 3.2 ? Math.min(1, u / 0.15, (3.2 - u) / 0.2) : 0
      if (u < 3.2) {
        const a = Math.min(1, u / 3.2), h = Math.sin(a * Math.PI) * f.r('haut', 2.2), r = Math.sin(a * Math.PI) * f.r('large', 1.6)
        f.poser(o, new Vector3(Math.sin(a * Math.PI * 2) * r, h, Math.cos(a * Math.PI * 2) * r * 0.6 - r * 0.4), q(Y, a * Math.PI * 2))
      } else f.poser(o)
      for (const [n, s] of [['g', 1], ['d', -1]] as const) f.poser(f.partie(n), undefined, q(Z, -s * vol * (0.4 + 0.8 * Math.sin(t * 26))))
    },
  },
  /** Sortir d'un trou (le coucou de l'horloge, le crabe du casier, la souris du mur) : caché au repos, l'objet monte de
   *  `profond` (le long de son haut), regarde à droite et à gauche, et redescend. r : profond (0,15 m). */
  trou: {
    duree: 3, son: 'cui',
    monter(f) { if (f.o) f.o.racine.visible = false },
    image(f, u) {
      const o = f.o
      if (!o) return
      const s = u < 0.3 ? lisse(u / 0.3) * (1 + 0.15 * Math.sin(u * 20)) : u < 2.5 ? 1 : u < 3 ? 1 - lisse((u - 2.5) / 0.5) : 0
      const h = f.r('profond', 0.15) * (s - 1)
      f.poser(o, new Vector3(0, h, 0).applyQuaternion(f.base(o).q), q(Y, u > 0.5 && u < 2.4 ? 0.6 * Math.sin((u - 0.5) * 3.3) : 0))
      o.racine.visible = s > 0.02
    },
  },
  /** Plouf (la grenouille du nénuphar, un crabe qui file dans l'eau) : saute en avant (+z local, `loin` m) dans l'eau
   *  (`eau` m sous l'origine), éclabousse, disparaît, puis revient à sa place. r : loin (0,4), haut (0,25), eau (0,02). */
  plouf: {
    duree: 3.5, son: 'plouf',
    monter(f) { f.etat.jet = jet(f, 10, '#E6F4FA', 0.012, true) },
    image(f, u) {
      const o = f.o
      if (!o) return
      const loin = f.r('loin', 0.4), b = f.base(o)
      const avant = new Vector3(0, 0, loin).applyQuaternion(b.q)
      const fin = b.p.clone().add(avant).add(new Vector3(0, -f.r('eau', 0.02), 0))
      if (u < 0.6) { const v = u / 0.6; f.poser(o, avant.clone().multiplyScalar(v).add(new Vector3(0, f.r('haut', 0.25) * 4 * v * (1 - v) - f.r('eau', 0.02) * v, 0)), q(X, -0.6 * v)); o.racine.visible = true }
      else if (u < 2.8) o.racine.visible = false
      else { const v = Math.min(1, (u - 2.8) / 0.5); f.poser(o, new Vector3(0, -0.05 * (1 - v), 0)); o.racine.visible = true }
      jaillir(f.etat.jet as Jet, fin, u - 0.6, 1)
    },
  },
  /** Saut d'eau (le poisson qui saute du rapide, du panier) : caché au repos, jaillit en arc de `loin` m (+z local) et
   *  replonge en éclaboussant. r : haut (0,35 m), loin (0,5 m). */
  sautEau: {
    duree: 1.8, son: 'plouf',
    monter(f) { if (f.o) f.o.racine.visible = false; f.etat.jet = jet(f, 8, '#E6F4FA', 0.01, true); f.etat.jet2 = jet(f, 8, '#E6F4FA', 0.01, true) },
    image(f, u) {
      const o = f.o
      if (!o) return
      const b = f.base(o), loin = f.r('loin', 0.5)
      const av = new Vector3(0, 0, loin).applyQuaternion(b.q)
      const on = u < 1
      o.racine.visible = on
      if (on) f.poser(o, av.clone().multiplyScalar(u - 0.5).add(new Vector3(0, f.r('haut', 0.35) * 4 * u * (1 - u), 0)), q(X, (u - 0.5) * 2.4))
      else f.poser(o)
      jaillir(f.etat.jet as Jet, b.p.clone().addScaledVector(av, -0.5), u, 0.7)
      jaillir(f.etat.jet2 as Jet, b.p.clone().addScaledVector(av, 0.5), u - 1, 0.9)
    },
  },
  /** Bourdonner (l'abeille du pot de fleurs, une mouche) : vole en huit autour de sa place, puis s'y repose.
   *  Ailes : parties « g » et « d ». r : large (0,35 m), haut (0,2 m). */
  bourdonner: {
    duree: 3.2, son: 'bzz',
    image(f, u, t) {
      const o = f.o
      if (!o) return
      const on = u < 3.2, a = (u / 3.2) * Math.PI * 4, e = on ? Math.min(1, u / 0.3, (3.2 - u) / 0.3) : 0
      const L = f.r('large', 0.35)
      f.poser(o, new Vector3(Math.sin(a) * L * e, (f.r('haut', 0.2) + 0.03 * Math.sin(t * 17)) * e, Math.sin(a * 2) * L * 0.4 * e), q(Y, on ? Math.atan2(Math.cos(a), Math.cos(a * 2) * 0.8) : 0))
      for (const [n, s] of [['g', 1], ['d', -1]] as const) f.poser(f.partie(n), undefined, q(Z, s * e * 0.7 * Math.sin(t * 60)))
    },
  },
  /** Ricochet (le galet de la berge) : file sur l'eau (+z local) en rebonds de plus en plus courts, coule, puis revient
   *  à sa place. r : loin (1,6 m), rebonds (4), eau (0 : hauteur de l'eau par rapport au repos). */
  ricochet: {
    duree: 3.6, son: 'toc',
    monter(f) { const n = f.r('rebonds', 4); f.etat.jets = Array.from({ length: n }, () => jet(f, 5, '#E6F4FA', 0.008, true)) },
    image(f, u) {
      const o = f.o
      if (!o) return
      const n = f.r('rebonds', 4), loin = f.r('loin', 1.6), eau = f.r('eau', 0), b = f.base(o)
      const av = new Vector3(0, 0, 1).applyQuaternion(b.q)
      // Chaque bond fait la moitié du précédent (distance et durée) ; le galet tourne sur lui-même en filant.
      const tot = 2 * (1 - 0.5 ** n), dur = 1.6
      let x = 0, h = 0, k = 0, cum = 0
      const w = Math.min(u, dur) / dur * tot
      for (k = 0; k < n; k++) { const l = 0.5 ** k; if (w <= cum + l || k === n - 1) { const v = Math.min(1, (w - cum) / l); x = (cum + l * v) / tot; h = 0.12 * l * 4 * v * (1 - v); break } cum += l }
      const on = u < dur
      o.racine.visible = on || u > 3.1
      f.poser(o, on ? av.clone().multiplyScalar(x * loin).add(new Vector3(0, h + eau * Math.min(1, u * 5), 0)) : undefined, q(Y, on ? u * 25 : 0))
      const jets = f.etat.jets as Jet[]
      let c = 0
      for (let i = 0; i < n; i++) { c += 0.5 ** i; const ti = (c / tot) * dur; jaillir(jets[i], b.p.clone().addScaledVector(av, (c / tot) * loin).setY(b.p.y + eau), u - ti, 0.6) }
    },
  },
  /** Filer de côté (le crabe du casier, celui de la jetée) : trotte le long de son x de `loin` m en se dandinant,
   *  s'arrête, lève ses pinces, et revient. r : loin (0,4 m). */
  filer: {
    duree: 3.2, son: 'tic',
    image(f, u) {
      const o = f.o
      if (!o) return
      if (u >= 3.2) return f.poser(o)
      const loin = f.r('loin', 0.4)
      const x = u < 0.9 ? loin * lisse(u / 0.9) : u < 2.1 ? loin : loin * (1 - lisse((u - 2.1) / 0.9))
      const trotte = u < 0.9 || u > 2.1 ? 1 : 0
      const hop = u > 1.2 && u < 1.8 ? 0.02 * Math.abs(Math.sin((u - 1.2) * Math.PI * 3)) : 0
      const d = new Vector3(x, 0.01 * trotte * Math.abs(Math.sin(u * 30)) + hop, 0).applyQuaternion(f.base(o).q)
      f.poser(o, d, q(Z, trotte * 0.12 * Math.sin(u * 30)))
    },
  },
  /** Clignoter (un réverbère, une lanterne) : la lumière s'allume, hésite, clignote, brille un instant puis s'éteint.
   *  Une lueur (une boule qui s'ajoute à la lumière) à `haut` m au-dessus de l'origine de l'objet, cachée au repos :
   *  rien ne brille tant qu'on n'a pas touché. r : haut (1,39 m : la lanterne du réverbère du quai), rayon (0,12 m). */
  clignoter: {
    duree: 2.4, son: 'tic',
    monter(f) {
      const o = f.o
      if (!o) return
      const mat = new MeshBasicMaterial({ color: '#FFD978', transparent: true, depthWrite: false, opacity: 0, blending: AdditiveBlending })
      const lueurs = [1, 2.2].map((k) => { const m = new Mesh(new SphereGeometry(f.r('rayon', 0.12) * k, 12, 8), k > 1 ? mat.clone() : mat); m.position.set(0, f.r('haut', 1.39), 0); m.visible = false; o.racine.add(m); return m })
      f.etat.lueurs = lueurs
    },
    image(f, u) {
      const lueurs = f.etat.lueurs as Mesh[] | undefined
      if (!lueurs) return
      // Allumé, éteint, allumé, éteint, puis allumé franchement, et ça s'éteint doucement.
      const marches = [0.12, 0.22, 0.32, 0.5, 0.58]
      const k = marches.findIndex((m) => u < m)
      const on = u >= 2.4 ? 0 : k === -1 ? 1 - lisse((u - 1.6) / 0.8) : k % 2 === 0 ? 1 : 0.15
      lueurs.forEach((m, i) => { m.visible = on > 0.01; (m.material as MeshBasicMaterial).opacity = on * (i ? 0.25 : 0.7) })
    },
  },

  /** Battant (le volet de l'auberge qui claque, l'affiche qui se décolle, un store, une porte de placard) : tourne d'un
   *  coup sur sa charnière (l'origine de l'objet) jusqu'à `ouvre`, rebondit, reste un instant en frémissant, puis
   *  revient claquer à sa place. r : axe (0 : y, 1 : x, 2 : z), ouvre (-2,9 rad, signé), tient (0,7 s), fremit (0,04 rad). */
  battant: {
    duree: 2.4, son: 'toc',
    image(f, u, t) {
      const A = f.r('ouvre', -2.9), tient = f.r('tient', 0.7), axe = [Y, X, Z][f.r('axe', 0)] ?? Y
      const t1 = 0.32, t2 = t1 + 0.25 + tient, t3 = t2 + 0.35
      let a = 0
      if (u < t1) a = A * (u / t1) ** 2                                                         // il part, de plus en plus vite
      else if (u < t2) { const w = u - t1; a = A * (1 - 0.12 * Math.exp(-w * 9) * Math.abs(Math.sin(w * 22))) + f.r('fremit', 0.04) * Math.sin(t * 17) }
      else if (u < t3) a = A * (1 - ((u - t2) / (t3 - t2)) ** 2)                                // il revient claquer
      else if (u < 2.4 + tient) { const w = u - t3; a = A * 0.1 * Math.exp(-w * 8) * Math.abs(Math.sin(w * 20)) }
      f.poser(f.o, undefined, q(axe, a))
    },
  },
  /** Gicler (la fontaine de la place, une gouttière qui déborde) : une gerbe d'eau jaillit plus haut que d'habitude au
   *  sommet de l'objet et retombe en pluie autour ; l'objet ne bouge pas (la page peut l'animer à côté).
   *  r : bouche (1,1 m au-dessus de l'origine), haut (0,9 m), large (0,45 m), gouttes (26). */
  gicler: {
    duree: 2.2, son: 'pschit',
    monter(f) {
      const n = f.r('gouttes', 26)
      const mat = new MeshBasicMaterial({ color: '#DDF1FA', transparent: true, depthWrite: false, opacity: 0.9 })
      const gouttes = Array.from({ length: n }, (_, i) => {
        const m = new Mesh(new SphereGeometry(0.022 + (i % 3) * 0.008, 6, 4), mat)
        m.visible = false
        f.ou.add(m)
        const a = (i / n) * Math.PI * 2 * 2.618
        return { m, dx: Math.cos(a) * (0.5 + (i % 4) * 0.17), dz: Math.sin(a) * (0.5 + (i % 4) * 0.17), part: (i % 12) * 0.07, v: 0.8 + (i % 5) * 0.06 }
      })
      Object.assign(f.etat, { mat, gouttes, bouche: f.o ? f.base(f.o).p.clone().add(new Vector3(0, f.r('bouche', 1.1), 0)) : new Vector3() })
    },
    image(f, u) {
      const { gouttes, bouche } = f.etat as { gouttes: { m: Mesh; dx: number; dz: number; part: number; v: number }[]; bouche: Vector3 }
      const v0 = Math.sqrt(2 * 9.8 * f.r('haut', 0.9)), L = f.r('large', 0.45)
      for (const g of gouttes) {
        const w = u - g.part, vol = (2 * v0 * g.v) / 9.8 + 0.25
        g.m.visible = u < 2.2 && w > 0 && w < vol
        if (!g.m.visible) continue
        g.m.position.set(bouche.x + g.dx * L * (w / vol) * 1.4, bouche.y + v0 * g.v * w - 4.9 * w * w, bouche.z + g.dz * L * (w / vol) * 1.4)
        g.m.scale.set(1, 1 + 0.8 * Math.max(0, 1 - w * 2), 1)
      }
    },
  },
  // Lot F4 (rive est et grottes, 22/12) : la chauve-souris du grenier sert une deuxième fois (bouche des grottes) et
  // devient commune ; tomber, ploc, luire et refermer sont nés là.
  /** La chauve-souris (grenier, bouche des grottes) : dort et respire ; touchée, elle déplie ses ailes (parties
   *  « aile.g », « aile.d »), bat, fait un tour sur elle-même, se rendort. */
  'chauve-souris': {
    duree: 3, toujours: () => true,
    image(f, u, t) {
      const reveil = u < 3 ? Math.min(1, u / 0.25, (3 - u) / 0.5) : 0
      const bat = reveil * (0.9 + 0.5 * Math.sin(u * 22))
      f.poser(f.o, undefined, q(Y, u < 3 ? lisse(u / 2.6) * Math.PI * 2 : 0).multiply(q(Z, 0.04 * Math.sin(t * 0.8) + 0.15 * reveil * Math.sin(u * 5))))
      f.o?.racine.scale.set(1, 1 + 0.03 * Math.sin(t * 1.6), 1)
      f.poser(f.partie('aile.g'), undefined, q(Z, -bat * 1.3).multiply(q(Y, bat * 0.4)))
      f.poser(f.partie('aile.d'), undefined, q(Z, bat * 1.3).multiply(q(Y, -bat * 0.4)))
    },
  },
  /** Tomber (le gland du chêne sur son tas) : caché au repos ; touché (on touche le tas), il tombe de `haut` m au-dessus
   *  de sa place, rebondit deux fois en roulant un peu, reste, puis disparaît. r : haut (2,5 m), roule (0,12 m le long de x). */
  tomber: {
    duree: 3.2, son: 'toc',
    monter(f) { if (f.o) { f.etat.e = f.o.racine.scale.x; f.o.racine.visible = false } },
    image(f, u) {
      const o = f.o
      if (!o) return
      const H = f.r('haut', 2.5), tc = Math.sqrt((2 * H) / 9.8)
      o.racine.visible = u < 3.2
      if (u >= 3.2) return f.poser(o)
      let y = 0, x = 0, rz = 0
      if (u < tc) y = H - 4.9 * u * u
      else {
        // deux rebonds de plus en plus petits, en roulant de `roule` mètres
        const w = u - tc, b1 = 0.28, b2 = 0.16
        if (w < b1) y = 0.1 * 4 * (w / b1) * (1 - w / b1)
        else if (w < b1 + b2) { const v = (w - b1) / b2; y = 0.03 * 4 * v * (1 - v) }
        const k = Math.min(1, w / (b1 + b2 + 0.3))
        x = f.r('roule', 0.12) * (1 - (1 - k) * (1 - k))
        rz = -x / 0.02
      }
      f.poser(o, new Vector3(x, y, 0).applyQuaternion(f.base(o).q), q(Z, rz))
      const s = u > 2.7 ? 1 - lisse((u - 2.7) / 0.5) : 1
      o.racine.scale.setScalar((f.etat.e as number) * Math.max(0.01, s))
    },
  },
  /** Ploc (la goutte des grottes) : caché au repos ; une goutte tombe de `haut` m dans la flaque, fait une petite
   *  couronne d'eau et un rond. r : haut (1,1 m). */
  ploc: {
    duree: 1.8,
    monter(f) { if (f.o) { f.etat.e = f.o.racine.scale.x; f.o.racine.visible = false } f.etat.jet = jet(f, 7, '#E6F4FA', 0.008, true) },
    image(f, u) {
      const o = f.o
      if (!o) return
      const H = f.r('haut', 1.1), tc = Math.sqrt((2 * H) / 9.8), b = f.base(o)
      o.racine.visible = u < tc
      f.poser(o, new Vector3(0, u < tc ? H - 4.9 * u * u : 0, 0))
      o.racine.scale.set(f.etat.e as number, (f.etat.e as number) * (u < tc ? 1 + u : 1), f.etat.e as number)
      if (u >= tc && !f.etat.sonne) { f.etat.sonne = true; jouerSon('ploc') }
      if (u < tc) f.etat.sonne = false
      jaillir(f.etat.jet as Jet, b.p, u - tc, 0.5)
    },
  },
  /** Luire (le champignon des grottes) : touché, il s'allume doucement d'une lueur vert d'eau, palpite, puis s'éteint.
   *  Rien ne luit au repos. r : haut (0,08 m : le centre de la lueur au-dessus de l'origine), large (0,35 m). */
  luire: {
    duree: 3.4, son: 'scintille',
    monter(f) {
      const c = typeof document === 'undefined' ? null : document.createElement('canvas')
      if (c) c.width = c.height = 64
      const g = c?.getContext('2d')
      if (g) { const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, '#D8FFF0'); d.addColorStop(0.35, '#8FE8C888'); d.addColorStop(1, '#8FE8C800'); g.fillStyle = d; g.fillRect(0, 0, 64, 64) }
      const halo = new Sprite(new SpriteMaterial({ map: c ? new CanvasTexture(c) : null, blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }))
      halo.visible = false
      f.ou.add(halo)
      f.etat.halo = halo
    },
    image(f, u, t) {
      const halo = f.etat.halo as Sprite, o = f.o
      if (!o) return
      const e = u < 3.4 ? Math.min(1, u / 0.6) * (1 - lisse((u - 2.4) / 1)) : 0
      halo.visible = e > 0.01
      const k = o.racine.scale.x
      halo.position.copy(f.base(o).p).add(new Vector3(0, f.r('haut', 0.08) * k, 0))
      halo.scale.setScalar(f.r('large', 0.35) * k * (0.8 + 0.2 * e + 0.05 * Math.sin(t * 7)))
      ;(halo.material as SpriteMaterial).opacity = 0.9 * e * (0.85 + 0.15 * Math.sin(t * 7))
      f.poser(o)
      o.racine.scale.setScalar(k)
    },
  },
  /** Refermer (le coquillage) : la valve du haut (partie « valve ») se referme d'un coup, le coquillage frissonne, puis
   *  se rouvre lentement. r : ferme (-1,2 rad, autour du z de la valve). */
  refermer: {
    duree: 3, son: 'toc',
    image(f, u) {
      const v = f.partie('valve')
      const k = u < 0.12 ? lisse(u / 0.12) : u < 1.6 ? 1 : u < 3 ? 1 - lisse((u - 1.6) / 1.4) : 0
      f.poser(v, undefined, q(Z, f.r('ferme', -1.2) * k))
      const fr = u > 0.12 && u < 0.7 ? 0.06 * Math.exp(-(u - 0.12) * 6) * Math.sin(u * 60) : 0
      f.poser(f.o, undefined, q(X, fr))
    },
  },
}

// ─── Monter les farces d'un lieu ────────────────────────────────────────────────────────────────────────────────
export interface Farces {
  /** Ce que le doigt touche (la plus petite chose gagne) : la farce part, et on rend son nom ; sinon null. */
  toucher(rayon: Raycaster): string | null
  /** Une farce est-elle sous le doigt ? (sans la jouer : pendant une réplique, elle attend, et le doigt ne part pas ailleurs) */
  vise(rayon: Raycaster): boolean
  /** À la souris : ce qu'on survole s'éclaire légèrement (rend vrai si quelque chose est sous le curseur). */
  survoler(rayon: Raycaster | null): boolean
  /** Fait partir une farce par son nom (pour le robot et la page d'essai) ; rend faux si elle ne peut pas repartir. */
  jouer(nom: string): boolean
  /** Les noms des farces, et le milieu de chacune dans le monde (pour le robot). */
  noms: string[]
  milieu(nom: string): Vector3
  /** Celles qui ont été jouées (pour le robot) ; vide au départ. */
  jouees(): string[]
  /** Les farces à moins de `ecart` d'une des boîtes utiles (dans le monde) : [farce, cible, distance]. Vide = propre. */
  tropPres(utiles: { nom: string; boite: Box3 }[], ecart?: number): [string, string, number][]
  image(t: number, dt: number): void
}

export interface Options {
  /** Les animations propres au lieu (en plus des communes, ou à la place d'une commune du même nom). */
  anims?: Record<string, Anim>
  /** Le vent (0 à 1) : ce qui se balance au repos se balance plus. */
  vent?: () => number
  /** Après les farces, à chaque image (un effet sans toucher : la poussière du grenier). */
  ambiance?: (t: number, dt: number) => void
}

/** Où sont, dans le monde, les farces des lieux montrés en ce moment (la caméra les garde dans l'image si elle peut). */
export function farcesMontrees(): Vector3[] {
  return [...montees].flatMap(({ f, ou }) => {
    for (let o: Object3D | null = ou; o; o = o.parent) if (!o.visible) return []
    return f.noms.map((n) => f.milieu(n))
  })
}
const montees = new Set<{ f: Farces; ou: Object3D }>()

/** Monte les farces déclarées d'un lieu. `M` : un objet du décor par son id ; `ou` : le groupe du lieu (les effets y
 *  vont, et le toucher se calcule dans son repère : le lieu peut être déplacé après coup). */
export function monterFarces(M: (id: string) => Objet | undefined, ou: Object3D, liste: DeclFarce[], opt: Options = {}): Farces {
  const anims = { ...ANIMS, ...opt.anims }
  const depuis = new Map<string, number>()
  let horloge = 0
  const repos = new Map<Objet, { p: Vector3; q: Quaternion }>()
  const base = (o: Objet) => { let r = repos.get(o); if (!r) { r = { p: o.position.clone(), q: o.tour.clone() }; repos.set(o, r) } return r }
  const poser = (o: Objet | undefined, d?: Vector3, r?: Quaternion) => {
    if (!o) return
    const b = base(o)
    o.position.copy(b.p)
    if (d) o.position.add(d)
    o.tour.copy(b.q)
    if (r) o.tour.multiply(r)
  }
  const vent = opt.vent ?? (() => 0)

  interface Une { v: Vive; a: Anim; prises: Objet[]; boite: Box3; mats: MeshStandardMaterial[]; finie: boolean }
  const farces = new Map<string, Une>()
  for (const d of liste) {
    const a = anims[d.anim]
    if (!a) throw new Error(`farce « ${d.id} » : pas d'animation « ${d.anim} »`)
    const bouge = d.bouge ?? d.id
    if (UTILES.test(bouge)) throw new Error(`farce « ${d.id} » : « ${bouge} » est un objet utile, il ne fait pas de farce`)
    const decl = { ...d, duree: d.duree ?? a.duree }
    const o = M(bouge)
    const v: Vive = {
      decl, o, ou, base, poser, vent, etat: {},
      partie: (n) => M(`${bouge}.${n}`) ?? M(n),
      r: (n, def) => d.r?.[n] ?? def,
    }
    const prises = (d.objets ?? [bouge]).map((i) => M(i)).filter((x): x is Objet => !!x)
    if (!prises.length) continue          // le décor ne l'a pas (pas encore fabriqué) : pas de farce
    if (o) base(o)
    for (const p of prises) base(p)
    farces.set(d.id, { v, a, prises, boite: new Box3(), mats: [], finie: true })
  }
  // Les poses de repos des parties sont prises avant toute anim ; puis chaque anim prépare son repos.
  for (const f of farces.values()) for (const n of ['g', 'd', 'couvercle', 'diable']) { const p = f.v.partie(n); if (p) base(p) }
  for (const f of farces.values()) f.a.monter?.(f.v)

  // Les boîtes de prise, au repos, dans le repère du lieu : la plus petite touchée gagne.
  ou.updateMatrixWorld(true)
  const versLieu = new Matrix4().copy(ou.matrixWorld).invert()
  for (const f of farces.values()) {
    for (const o of f.prises) {
      const vis = o.racine.visible
      o.racine.visible = true
      f.boite.union(new Box3().setFromObject(o.racine))
      o.racine.visible = vis
    }
    f.boite.applyMatrix4(versLieu).expandByScalar(0.02)
    for (const o of f.prises) o.racine.traverse((m) => { const x = (m as Mesh).material as MeshStandardMaterial | undefined; if (x && 'emissive' in x) f.mats.push(x) })
  }
  let survolee: string | null = null
  const enLieu = new Ray()
  const sous = (rayon: Raycaster): string | null => {
    enLieu.copy(rayon.ray).applyMatrix4(new Matrix4().copy(ou.matrixWorld).invert())
    let mieux: { v: number; nom: string } | null = null
    for (const [nom, f] of farces) {
      if (!enLieu.intersectsBox(f.boite)) continue
      const s = f.boite.getSize(new Vector3())
      const v = s.x * s.y * s.z
      if (!mieux || v < mieux.v) mieux = { v, nom }
    }
    return mieux?.nom ?? null
  }
  const k = (nom: string) => { const d = depuis.get(nom); return d === undefined ? 99 : horloge - d }
  const jouer = (nom: string): boolean => {
    const f = farces.get(nom)
    if (!f) return false
    if (depuis.has(nom) && (f.v.decl.rejouable === false || k(nom) <= 1.2)) return false
    depuis.set(nom, horloge)
    f.finie = false
    const s = f.v.decl.son === undefined ? f.a.son : f.v.decl.son
    if (s) jouerSon(s)
    return true
  }
  const versMonde = (b: Box3) => b.clone().applyMatrix4(ou.matrixWorld)

  const montee: Farces = {
    noms: [...farces.keys()],
    milieu: (nom) => ou.localToWorld(farces.get(nom)!.boite.getCenter(new Vector3())),
    jouees: () => [...depuis.keys()],
    toucher(rayon) { const n = sous(rayon); if (n) jouer(n); return n },
    vise: (rayon) => !!sous(rayon),
    survoler(rayon) { survolee = rayon ? sous(rayon) : null; return !!survolee },
    jouer,
    tropPres(utiles, ecart = ECART_UTILE) {
      ou.updateMatrixWorld(true)
      const r: [string, string, number][] = []
      for (const [nom, f] of farces) {
        const b = versMonde(f.boite).expandByScalar(-0.02)
        for (const u of utiles) {
          const d = boiteDistance(b, u.boite)
          if (d < ecart) r.push([nom, u.nom, Math.round(d * 100) / 100])
        }
      }
      return r
    },
    image(t, dt) {
      horloge += dt
      for (const [nom, f] of farces) {
        const u = k(nom), en = u < (f.v.decl.duree ?? 0), toujours = !!f.a.toujours?.(f.v)
        if (en || !f.finie || toujours) {
          f.a.image(f.v, en || toujours ? u : 99, t)
          if (!en) f.finie = true
        }
      }
      opt.ambiance?.(t, dt)
      // Le survol : un léger éclairage, sans pulser.
      for (const [nom, f] of farces) { const on = nom === survolee ? 0.16 : 0; for (const m of f.mats) m.emissive.setRGB(on, on * 0.8, on * 0.2) }
    },
  }
  montees.add({ f: montee, ou })
  return montee
}

/** La distance entre deux boîtes (0 si elles se touchent). */
export function boiteDistance(a: Box3, b: Box3): number {
  const dx = Math.max(0, a.min.x - b.max.x, b.min.x - a.max.x)
  const dy = Math.max(0, a.min.y - b.max.y, b.min.y - a.max.y)
  const dz = Math.max(0, a.min.z - b.max.z, b.min.z - a.max.z)
  return Math.hypot(dx, dy, dz)
}

/** Le toucher d'une page : l'utile d'abord (`utile` rend vrai s'il a pris le toucher), la farce ensuite, si le verrou
 *  est ouvert. Rend le nom de la farce partie, ou null. */
export function toucherOuFarce(rayon: Raycaster, utile: () => boolean, farces: Farces | null | undefined, ouvert: boolean): string | null {
  if (utile()) return null
  return ouvert && farces ? farces.toucher(rayon) : null
}

/** Ce qu'une page offre au robot des farces (outils/farces-robot.cjs), écrit une fois pour toutes (tournee.ts l'a en
 *  ligne ; à la troisième page, lot F4, c'est devenu commun) : les farces du lieu vu, où toucher chacune à l'écran
 *  (null hors de l'écran), et la place des objets utiles (pour voir qu'aucune farce n'en déplace). */
export function pourLeRobot(farces: () => Farces | null | undefined, camera: Camera, canvas: HTMLElement, objets: () => Iterable<[string, Objet]>, ouvertes: () => boolean) {
  return {
    farces: () => { const f = farces(); return { noms: [...(f?.noms ?? [])], jouees: f?.jouees() ?? [], ouvertes: ouvertes() } },
    ouFarce: (nom: string) => {
      const f = farces()
      if (!f?.noms.includes(nom)) return null
      const p = f.milieu(nom).project(camera)
      if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || p.z > 1) return null
      const r = canvas.getBoundingClientRect()
      return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height }
    },
    poses: () => Object.fromEntries([...objets()].filter(([id]) => UTILES.test(id)).map(([id, o]) => { const p = o.racine.getWorldPosition(new Vector3()); return [id, [p.x, p.y, p.z].map((v) => Math.round(v * 1000) / 1000).join(',')] })),
  }
}

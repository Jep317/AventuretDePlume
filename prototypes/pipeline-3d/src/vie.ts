// La vie des personnages entre les gestes utiles (né au quai vivant, lot C du 21/12) :
//   - Vivant : personne n'est immobile. Il cligne des yeux, jette des coups d'œil autour de lui, joue de petits
//     gestes de la bibliothèque quand on le lui demande (joie, saluer, oui…) ou de lui-même (son répertoire),
//     et tient des poses (montrerR…) qui s'installent et s'en vont doucement ;
//   - sauter / Sautiller : se déplacer sans marcher, par sauts (élan accroupi, arc, réception). Généralisé
//     depuis le saut du bateau au quai (tableau 3), au deuxième besoin : Margot et Plume sautillent.
// Rien de propre à un personnage ni à une scène : la page dit qui, où, quand. Les mouvements viennent de la
// bibliothèque commune (atelier/fabrique/mouvements.py), dosés comme des couches (Personnage.mouvoir).
import { Quaternion, Vector3 } from 'three'
import { gagsPossibles, type Gag } from './gags'
import { entre } from './gestes'
import { battementNeuf, bondir, marcher, pivoter, pivotNeuf, porter, type PoseMarche, type PoseSaut } from './marche'
import { NATUREL, type Couche, type Personnage } from './personnage'

// ─── Les sauts ───────────────────────────────────────────────────────────────
export interface FormeSaut {
  /** hauteur de l'arc au-dessus de la ligne droite (m) */
  hauteur: number
  /** durées : l'élan (accroupi), le vol, la réception (s) */
  elan: number
  vol: number
  recue: number
  /** combien on s'accroupit à l'élan et à la réception (0 à 1, pose « accroupir ») */
  accroupi: number
  /** Entrer dans un trou étroit ou en sortir : on passe au-dessus du bord avant de tomber tout droit, ou l'on monte tout droit
   *  avant de passer le bord (le point le plus bas est au fond). */
  aplomb?: boolean
}
/** Le grand saut (du bateau au quai), et le petit saut d'un oiseau qui se déplace. */
export const GRAND: FormeSaut = { hauteur: 0.32, elan: 0.35, vol: 0.6, recue: 0.35, accroupi: 0.5 }
export const PETIT: FormeSaut = { hauteur: 0.07, elan: 0.16, vol: 0.28, recue: 0.16, accroupi: 0.3 }
/** Les petits sauts d'une promenade (la tournée) : plus vifs, pour aller d'un lieu à l'autre sans traîner (Jérémie, 21/12 : « c'est lent »). */
export const VIF: FormeSaut = { hauteur: 0.08, elan: 0.09, vol: 0.22, recue: 0.09, accroupi: 0.26 }
export const dureeSaut = (f: FormeSaut) => f.elan + f.vol + f.recue

export interface ImageSaut { pos: Vector3; accroupi: number; enLair: boolean }

/** Un saut de `de` à `a` à l'instant t (0 : l'élan commence). */
export function sauter(t: number, de: Vector3, a: Vector3, f: FormeSaut): ImageSaut {
  const t1 = f.elan, t2 = f.elan + f.vol
  if (t < t1) return { pos: de.clone(), accroupi: f.accroupi * entre(t, 0, t1), enLair: false }
  if (t < t2) {
    const k = (t - t1) / f.vol
    const pos = de.clone().lerp(a, k)
    pos.y += Math.sin(Math.PI * k) * f.hauteur
    if (f.aplomb) {
      const [haut, bas, u] = de.y > a.y ? [de, a, k] : [a, de, 1 - k], cote = Math.min(1, u / 0.55), chute = Math.max(0, (u - 0.55) / 0.45)
      pos.lerpVectors(haut, bas, cote).setY(haut.y + (bas.y - haut.y) * chute * chute + f.hauteur * Math.sin(Math.PI * cote))
    }
    // l'élan se déplie au décollage, les jambes se replient un peu avant de toucher
    return { pos, accroupi: f.accroupi * (1 - entre(t, t1, t1 + 0.1)) + 0.25 * f.accroupi * entre(t, t2 - 0.12, t2), enLair: true }
  }
  const u = Math.min(t, t2 + f.recue)
  return { pos: a.clone(), accroupi: 0.9 * f.accroupi * entre(u, t2, t2 + 0.06) * (1 - entre(u, t2 + 0.06, t2 + f.recue)), enLair: false }
}

/** Tourne doucement un lacet vers un autre (par le plus court), à chaque image : rend le nouveau lacet. Pour qu'un
 *  personnage se tourne vers nous avant un grand geste (saluer, la joie) quand un meuble est à côté de lui. */
export function tourner(lacet: number, vers: number, dt: number, vite = 7): number {
  const d = Math.atan2(Math.sin(vers - lacet), Math.cos(vers - lacet))
  return lacet + d * Math.min(1, dt * vite)
}

/** Une suite de petits sauts par des points (le premier est le départ), avec une courte pause entre deux. */
export class Sautiller {
  readonly duree: number
  private readonly pas: number
  private lacet: number | null = null
  private vu = -1
  /** `vie` : celui qui saute. Avec lui, le corps entier saute (pattes, bascule, ailes : src/marche.ts, bondir) et il se
   *  tourne peu à peu vers où il va au lieu de pivoter d'un coup à chaque saut. */
  constructor(readonly points: Vector3[], readonly f: FormeSaut = PETIT, readonly pause = 0.08, readonly vie?: Vivant) {
    this.pas = dureeSaut(f) + pause
    this.duree = Math.max(0, points.length - 1) * this.pas
    if (vie) this.lacet = vie.b.racine.rotation.y
  }
  /** Le déplacement à l'instant t : la position, l'accroupi, et le lacet du chemin (vers où l'on va). */
  a(t: number): ImageSaut & { lacet: number; fini: boolean } {
    const n = this.points.length - 1
    if (n <= 0) return { pos: this.points[0].clone(), accroupi: 0, enLair: false, lacet: 0, fini: true }
    const i = Math.min(Math.floor(Math.max(t, 0) / this.pas), n - 1)
    const de = this.points[i], a = this.points[i + 1]
    const ts = Math.max(t, 0) - i * this.pas
    const s = sauter(ts, de, a, this.f)
    const vers = Math.atan2(a.x - de.x, a.z - de.z), fini = t >= this.duree
    if (!this.vie || this.lacet === null) return { ...s, lacet: vers, fini }
    const dt = this.vu < 0 ? 0 : Math.max(0, Math.min(0.1, t - this.vu))
    this.vu = t
    if (de.distanceTo(a) > 1e-3) this.lacet = tourner(this.lacet, vers, dt, 14)
    if (!fini) this.vie.saut = { air: s.enLair ? Math.min(1, entre(ts, this.f.elan, this.f.elan + 0.05), 1 - entre(ts, this.f.elan + this.f.vol - 0.04, this.f.elan + this.f.vol)) : 0, u: Math.min(1, Math.max(0, (ts - this.f.elan) / this.f.vol)) }
    return { ...s, lacet: this.lacet, fini }
  }
}

/** Le corps en vol à cette image (posé par envolee.ts, lu par vivre()). `air`, `ailes` : 0 à 1 ; `phase` : l'instant du
 *  battement, null quand elle plane, ailes ouvertes ; `coup` : la force du coup d'ailes ; `pose` : 0 à 1, elle va se
 *  poser (les pattes se tendent vers le sol). */
export interface PoseVol { air: number; ailes: number; pente: number; roulis: number; phase: number | null; coup: number; pose?: number }
/** Un équipement de vol sur le dos (equipement-vol.ts) : il s'anime d'après le vol ; ses bras à lui ne battent pas. */
export interface EquipementVol { image(vol: PoseVol | null, t: number): void }

// ─── Le repos vivant ─────────────────────────────────────────────────────────
interface GesteEnCours { nom: string; t: number; duree: number; poids: number; tenir: () => void }

export class Vivant {
  private gestes: GesteEnCours[] = []
  private poses = new Map<string, { u: number; cible: number; montee: number }>()
  private horloge = 0
  private prochainClin: number
  private clinDebut = -9
  private prochainCoup: number
  private coup: { debut: number; fin: number; dir: Vector3 } | null = null
  private prochainGeste: number
  private alea: () => number
  /** S'il peut faire de lui-même un geste de son répertoire (la page l'éteint pendant un geste utile). */
  libre = true
  /** Ce que la page retient d'un geste en cours (0 : rien du geste, 1 : tout) : un oiseau replie ses ailes pour passer une
   *  porte (voler.ts, EnVol.passages). */
  readonly retenue = new Map<string, number>()
  /** En vol (envolee.ts le pose à chaque image du trajet ; vivre() le lit et l'efface). */
  vol: PoseVol | null = null
  /** En marche, ou pendant un petit saut (src/marche.ts : Marche et Sautiller le posent à chaque image ; vivre() le lit et l'efface). */
  marche: PoseMarche | null = null
  saut: PoseSaut | null = null
  penche = false
  /** Porté par ses ailes sans trajet d'envolée (voler.ts, EnVol, le pose à chaque image) : 0 à 1. */
  porte = 0
  /** Ce qu'il reste des ailes ouvertes une fois posée : elles se referment en douceur après le trajet. */
  ailes = 0
  /** Ce que vivre() retient d'une image à l'autre : le battement des ailes, le tour sur place (src/marche.ts). */
  readonly battement = battementNeuf()
  readonly pivot = pivotNeuf()
  /** La durée de la dernière image (posée par image()). */
  pas = 0
  equipement: EquipementVol | null = null
  /** De petits effets (poussière, vent) avancés avec lui : chacun rend faux quand il est fini. */
  effets: ((dt: number) => boolean)[] = []
  /** Quelqu'un parle (vivre() le tient à jour) : pas de gag, et un gag en cours s'arrête. */
  retenu = false
  // Les petits gags sans paroles (src/gags.ts) : ceux que son modèle sait jouer, rares.
  private readonly gags: Gag[]
  private gag: { g: Gag; t: number; fait: number } | null = null
  private prochainGag: number
  private yeux = { u: 0, cible: 0, montee: 0.2 }
  private humeurGag: { h: Record<string, number>; k: number; cible: number } = { h: {}, k: 0, cible: 0 }

  constructor(readonly b: Personnage, readonly o: { graine?: number; repertoire?: { nom: string; poids?: number }[]; calme?: number } = {}) {
    let s = (o.graine ?? 7) * 9301 + 49297
    this.alea = () => ((s = (s * 9301 + 49297) % 233280) / 233280)
    this.prochainClin = 1 + this.alea() * 3
    this.prochainCoup = 2 + this.alea() * 3
    this.prochainGeste = (o.calme ?? 6) * (0.6 + this.alea())
    // Un personnage que la page veut immobile (répertoire vide) n'a pas de gag.
    this.gags = o.repertoire && o.repertoire.length === 0 ? [] : gagsPossibles(b.fiche.mouvements)
    this.prochainGag = 25 + this.alea() * 30
  }

  /** Le gag en cours (son nom), ou null. */
  gagEnCours(): string | null { return this.gag?.g.nom ?? null }
  private finis = new Map<string, number>()
  /** Depuis combien de secondes ce gag a fini (Infinity s'il n'a jamais été joué). */
  depuisGag(nom: string): number { const f = this.finis.get(nom); return f === undefined ? Infinity : this.horloge - f }

  /** Joue un gag tout de suite (s'il le sait) : pour les essais et les robots. */
  jouerGag(nom: string): boolean {
    const g = this.gags.find((x) => x.nom === nom)
    if (!g || this.gag) return false
    this.gag = { g, t: 0, fait: 0 }
    return true
  }

  /** Arrête net le gag en cours : il se remet (poses lâchées, yeux ouverts, humeur de la page). */
  private finirGag(): void {
    if (!this.gag) return
    for (const e of this.gag.g.etapes) if (e.pose) this.tenir(e.pose, 0, 0.25)
    this.yeux.cible = 0
    this.yeux.montee = 0.15
    this.humeurGag.cible = 0
    this.gag = null
  }

  private avancerGag(dt: number): void {
    if (this.gag && (!this.libre || this.retenu)) this.finirGag()
    if (!this.gag && this.gags.length && this.horloge >= this.prochainGag) {
      if (this.libre && !this.retenu && !this.occupe() && this.poses.size === 0) this.gag = { g: this.gags[Math.floor(this.alea() * this.gags.length)], t: 0, fait: 0 }
      this.prochainGag = this.horloge + 45 + this.alea() * 40
    }
    const G = this.gag
    if (G) {
      G.t += dt
      while (G.fait < G.g.etapes.length && G.g.etapes[G.fait].a <= G.t) {
        const e = G.g.etapes[G.fait++]
        if (e.geste) void this.jouer(e.geste, e.poids ?? 1)
        if (e.pose) this.tenir(e.pose, e.u ?? 1, e.montee)
        if (e.yeux !== undefined) { this.yeux.cible = e.yeux; this.yeux.montee = e.yeuxMontee ?? 0.2 }
        if (e.humeur) {
          if (Object.keys(e.humeur).length) this.humeurGag = { h: e.humeur, k: 0, cible: 1 }
          else this.humeurGag.cible = 0
        }
      }
      if (G.t >= G.g.duree) { this.finis.set(G.g.nom, this.horloge); this.gag = null; this.yeux.cible = 0; this.humeurGag.cible = 0 }
    }
    const y = this.yeux
    y.u += Math.sign(y.cible - y.u) * Math.min(Math.abs(y.cible - y.u), dt / Math.max(0.02, y.montee))
    const h = this.humeurGag
    h.k += Math.sign(h.cible - h.k) * Math.min(Math.abs(h.cible - h.k), dt / 0.25)
  }

  /** L'humeur du visage : celle de la page, et celle du gag en cours par-dessus. */
  humeur(page: Record<string, number>): Record<string, number> {
    const k = this.humeurGag.k
    if (k <= 0.001) return page
    const r: Record<string, number> = {}
    for (const [n, w] of Object.entries(page)) r[n] = w * (1 - k)
    for (const [n, w] of Object.entries(this.humeurGag.h)) r[n] = (r[n] ?? 0) + w * k
    return r
  }

  /** Joue un geste de la bibliothèque une fois ; tenue à sa fin. */
  jouer(nom: string, poids = 1): Promise<void> {
    return new Promise((tenir) => this.gestes.push({ nom, t: 0, duree: this.b.duree(nom), poids, tenir }))
  }
  /** Un geste est-il en cours ? */
  occupe(): boolean { return this.gestes.length > 0 }

  /** Tient une pose (`u` de 0 à 1), qui s'installe doucement ; 0 la retire. Une boucle (danser, chanter) se tient de même :
   *  elle tourne tant qu'on ne la retire pas. */
  tenir(nom: string, u: number, montee = 0.35): void {
    const p = this.poses.get(nom)
    if (p) { p.cible = u; p.montee = montee }
    else this.poses.set(nom, { u: 0, cible: u, montee })
  }

  /** Les boucles tenues suivent l'heure de la page, la même pour tous : on danse ensemble. `allure` : plus vite ou moins vite
   *  que la boucle telle qu'elle est écrite ; `decalage` : en part de la boucle (0,5 : à l'inverse de son voisin). */
  readonly mesure = { allure: 1, decalage: 0 }

  /** Où en est une pose tenue (0 si elle n'est pas tenue). */
  dose(nom: string): number { return this.poses.get(nom)?.u ?? 0 }

  image(dt: number): void {
    this.horloge += dt
    this.pas = dt
    if (this.effets.length) this.effets = this.effets.filter((f) => f(dt))
    for (const g of this.gestes) g.t += dt
    for (const g of this.gestes.filter((x) => x.t >= x.duree)) g.tenir()
    this.gestes = this.gestes.filter((g) => g.t < g.duree)
    for (const [nom, p] of this.poses) {
      p.u += Math.sign(p.cible - p.u) * Math.min(Math.abs(p.cible - p.u), dt / Math.max(0.02, p.montee))
      if (p.u <= 0 && p.cible <= 0) this.poses.delete(nom)
    }
    // Le clin d'œil : toutes les 2 à 5 secondes, 0,16 s.
    if (this.horloge >= this.prochainClin) { this.clinDebut = this.horloge; this.prochainClin = this.horloge + 2 + this.alea() * 3 }
    // Le coup d'œil autour : toutes les 3 à 7 secondes, pendant 0,8 à 1,6 s, vers un côté au hasard.
    if (!this.coup && this.horloge >= this.prochainCoup) {
      const a = (this.alea() - 0.5) * 2.4
      this.coup = { debut: this.horloge, fin: this.horloge + 0.8 + this.alea() * 0.8, dir: new Vector3(Math.sin(a), (this.alea() - 0.4) * 0.5, Math.cos(a)) }
    }
    if (this.coup && this.horloge >= this.coup.fin) { this.coup = null; this.prochainCoup = this.horloge + 3 + this.alea() * 4 }
    // Un geste de son répertoire, de temps en temps, s'il est libre.
    const rep = this.o.repertoire ?? []
    if (rep.length && this.horloge >= this.prochainGeste) {
      if (this.libre && !this.occupe() && !this.gag) {
        const g = rep[Math.floor(this.alea() * rep.length)]
        void this.jouer(g.nom, g.poids ?? 0.6)
      }
      this.prochainGeste = this.horloge + (this.o.calme ?? 6) * (0.6 + this.alea())
    }
    this.avancerGag(dt)
  }

  /** Les couches à donner à Personnage.mouvoir (gestes en cours, poses tenues), plus celles de la page. */
  couches(plus: Couche[] = [], heure = this.horloge): Couche[] {
    const boucle = (nom: string, u: number): Couche => {
      const d = this.b.duree(nom)
      // (jamais 0 tout juste : un geste à l'instant 0 ne compte pas, et la boucle, elle, n'y est pas debout)
      return { nom, t: ((((heure * this.mesure.allure) / d + this.mesure.decalage) % 1) + 1e-6) * d, poids: entre(u, 0, 1) }
    }
    return [
      ...[...this.poses].filter(([, p]) => p.u > 0.001).map(([nom, p]) => (this.b.genre(nom) === 'boucle' ? boucle(nom, p.u) : { nom, u: p.u })),
      ...this.gestes.map((g) => ({ nom: g.nom, t: g.t, poids: g.poids * (this.retenue.get(g.nom) ?? 1) })),
      ...plus,
    ]
  }

  /** Les paupières du clin d'œil (0 ouvertes, 1 fermées). */
  clin(): number {
    const t = this.horloge - this.clinDebut
    const c = t < 0 || t > 0.16 ? 0 : Math.sin((Math.PI * t) / 0.16)
    return Math.max(c, this.yeux.u)
  }

  /**
   * Où regarder : la cible de la page, ou, pendant un coup d'œil, un point à côté (dans le monde).
   * `poids` de 0 à 1 : la force du coup d'œil (0 : il ne quitte pas la cible des yeux, quand on lui parle).
   */
  regard(cible: Vector3, poids = 1): Vector3 {
    if (!this.coup || poids <= 0) return cible
    const k = Math.min(entre(this.horloge, this.coup.debut, this.coup.debut + 0.25), 1 - entre(this.horloge, this.coup.fin - 0.25, this.coup.fin)) * poids
    const tete = this.b.versMonde(this.b.position('head'))
    const ailleurs = tete.clone().add(this.coup.dir.clone().applyQuaternion(this.b.racine.quaternion).multiplyScalar(2))
    return cible.clone().lerp(ailleurs, k)
  }
}


// ─── Une image de repos vivant ───────────────────────────────────────────────
/**
 * Joue une image d'un personnage au repos vivant : ses couches (gestes, poses, plus celles de la page), les pieds
 * au sol, le regard (avec les coups d'œil, retenus s'il écoute), l'humeur, le clin d'œil et la bouche.
 * Né au quai (arrivee.ts, Plume et Margot), rendu commun au deuxième usage (la poste : Plume et Barnabé).
 */
export function vivre(b: Personnage, vie: Vivant, o: { t: number; plus?: Couche[]; regard: Vector3; ecoute?: boolean; humeur?: Record<string, number>; bouche?: number; fond?: string }): void {
  // `fond` : le mouvement de fond (« nager » pour un castor dans l'eau : ses pieds restent libres).
  // Quelqu'un parle (ou il parle lui-même) : pas de gag (src/gags.ts).
  // En vol (src/envolee.ts) : le corps penché, les ailes qui battent, les pattes repliées en arrière, les yeux devant.
  const vol = vie.vol
  vie.vol = null          // la page le redonne à chaque image du trajet : un trajet coupé ne laisse rien
  let marche = vol ? null : vie.marche
  const saut = vol || marche ? null : vie.saut
  vie.marche = null
  vie.saut = null
  // Debout, tourné par la page : il se tourne à petits pas (src/marche.ts, pivoter).
  const tourne = pivoter(b, vie.pivot, vie.pas)
  if (tourne && !vol && !marche && !saut && !o.fond && !b.assise && !b.piedsLibres) marche = tourne
  vie.retenu = !!o.ecoute || (o.bouche ?? 0) > 0 || !!vol || !!marche
  if (vol || vie.penche) {
    b.racine.rotation.order = 'YXZ'
    b.racine.rotation.x = vol?.pente ?? 0
    b.racine.rotation.z = vol?.roulis ?? 0
    b.racine.updateMatrixWorld(true)
    vie.penche = !!vol
  }
  const plus = [...(o.plus ?? [])]
  // Le battement de la bibliothèque : quatre battements de 0,2 à 1,267 s, repris en boucle ; ailes ouvertes à 0,333 s.
  if (vol && vol.ailes > 0.001) plus.push({ nom: 'battre', t: vie.equipement ? 0.2 : vol.phase === null ? 0.333 : 0.2 + ((vol.phase * 1.5) % 1.0667), poids: vol.ailes * (vie.equipement ? 0.45 : 1) })
  // Posée, le trajet fini : les ailes ouvertes pour freiner se referment en un tiers de seconde.
  if (vol) vie.ailes = NATUREL.vol && !vie.equipement && vol.phase === null && vol.pose === 1 ? vol.ailes : 0
  else if (vie.ailes > 0.001) { vie.ailes = Math.max(0, vie.ailes - vie.pas / 0.55); plus.push({ nom: 'battre', t: 0.333, poids: vie.ailes * vie.ailes * (3 - 2 * vie.ailes) / 0.65 * 0.6 }) }
  // Un petit saut : les ailes s'écartent un instant pour l'équilibre (celui qui en a).
  if (saut && saut.air > 0.001 && b.fiche.mouvements.some((m) => m.nom === 'battre')) plus.push({ nom: 'battre', t: 0.333, poids: 0.2 * (vie.retenue.get('battre') ?? 1) * saut.air * Math.sin(Math.PI * saut.u) })
  // Dans une foule (personne n'y cherche les meubles), le corps n'est remis à jour en entier qu'une fois, à la fin.
  b.mouvoir(o.t, vie.couches(plus, o.t), o.fond, !!b.obstacles || !!vol || !!vie.equipement)
  if (o.fond) { /* dans l'eau : les jambes jouent le mouvement */ }
  else if (marche && marche.k > 0.001) marcher(b, marche)
  else if (saut && saut.air > 0.001) bondir(b, saut)
  else b.poserPieds()
  // En vol : le corps porté par ses ailes, les pattes repliées ou tendues pour se poser (src/marche.ts, porter).
  if (vol && (vol.air > 0.001 || vol.ailes > 0.001)) porter(b, vol, vie.battement, vie.pas)
  else if (vie.porte > 0.001) porter(b, { air: 0, ailes: vie.porte, pente: 0, roulis: 0, phase: 0, coup: 0 }, vie.battement, vie.pas)
  else vie.battement.moy = null
  vie.porte = 0
  vie.equipement?.image(vol, o.t)
  const cl = b.duMonde(vie.regard(o.regard, o.ecoute ? 0.2 : 1).clone())
  if (vol) cl.lerp(new Vector3(0, b.fiche.taille * 0.8, 2.5), Math.min(1, 1.5 * vol.air))
  const cou = b.fiche.cou
  b.regarder(cl, 0.8, cou.lacet, cou.haut, cou.bas)
  b.exprimer(vie.humeur(o.humeur ?? {}), { paupieres: vie.clin(), machoire: o.bouche ?? 0 })
  b.yeux(cl, 1)
  b.pendre()
  b.racine.updateMatrixWorld(true)
}

// ─── Montrer quelque chose ───────────────────────────────────────────────────
/**
 * Montrer de la main UNE chose (un tas de lettres…) et pas seulement « devant soi » : à jouer après vivre(), avec la
 * pose `montrer<cote>` tenue. Le bras de la pose (index tendu, coude, poignet) est tourné d'un bloc autour de
 * l'épaule pour que la main aille vers `cible` (dans le monde) ; `k` de 0 à 1 dose cette rotation (on lui donne
 * l'avancée de la pose, pour qu'elle s'installe et s'en aille avec elle). Né à la poste (B4, « le pire, c'est ça »).
 */
export function montrerVers(b: Personnage, cote: 'L' | 'R', cible: Vector3, k: number): void {
  if (k <= 0.001) return
  const libre = b.mainLibre(cote)
  const epaule = b.position(b.fiche.bras[cote].os[0])
  const bras = libre.centre.clone().sub(epaule)
  const vers = b.duMonde(cible.clone()).sub(epaule).normalize()
  const q = new Quaternion().slerp(new Quaternion().setFromUnitVectors(bras.clone().normalize(), vers), Math.min(1, k))
  // le bras se tend un peu plus que dans la pose (la poserMain arrête la main au bout du bras)
  const tendu = bras.clone().applyQuaternion(q).multiplyScalar(1 + 0.3 * Math.min(1, k))
  b.poserMain(cote, epaule.clone().add(tendu), q.clone().multiply(libre.repere), libre.coude.clone().applyQuaternion(q))
  b.racine.updateMatrixWorld(true)
}

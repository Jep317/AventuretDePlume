// Lire de près un écrit du décor (lot PE, gestes communs du pont : la notice, la liste des fagots, le vieux plan,
// l'inscription de la cloche, les plaques, le panneau des marées ; déjà avant : la lettre violette, les noms du casier).
//   - `ecrire` : le texte des fiches posé sur une étiquette vierge de l'objet (o.etiquette dans l'atelier), dans la
//     matière de l'objet (papier, bois, pierre, ardoise ou bois à la craie) et dans l'écriture que demande le défi
//     (imprimerie, attachée, gravée). Aucun texte n'est écrit ici : il vient toujours des fiches de l'histoire.
//   - `vueDePres` : la caméra en face de l'étiquette, assez près pour qu'elle remplisse l'écran (avec une marge) ;
//   - `Lecture` : la caméra s'approche (travelling, src/camera.ts), le texte s'affiche aussi en grand à l'écran dans
//     la même matière et la même écriture, puis la caméra revient d'où elle venait.
import { Mesh, PerspectiveCamera, Vector3, type WebGLRenderer } from 'three'
import type { Camera, Vue } from './camera'
import { insecable, plaque, poser } from './etiquette'
import { SEUIL } from './lisible'
import type { Objet } from './tableau'

export type Matiere = 'papier' | 'bois' | 'pierre' | 'craie'
export type Ecriture = 'imprimerie' | 'attachee' | 'gravee'
/** `encre` et `haut` : la main de celui qui écrit (sa couleur ; la taille de ses lettres, en mètres, du haut d'un « l » au bas
 *  d'un « p »). Sans eux, l'encre de la matière et la plus grande écriture qui tient. `surLaFeuille` : l'encre seule, sans le
 *  fond crème, quand la feuille de l'objet a déjà sa couleur (la lettre violette). */
export interface Style { matiere: Matiere; ecriture: Ecriture; encre?: string; haut?: number; surLaFeuille?: boolean }

/** Les deux écritures du jeu (celles de l'écran d'essai) : la page les charge (FontFace) avant d'écrire. */
export const POLICES: Record<Ecriture, string> = { imprimerie: 'Andika', attachee: 'Playwrite FR Trad', gravee: 'Andika' }

/** L'encre et le fond selon la matière ; `effet` : la craie (trait poudreux) et la gravure (creux ombré). */
function teintes(s: Style): { encre: string; fond: string | null; effet?: 'craie' | 'grave' } {
  if (s.ecriture === 'gravee') return { encre: s.matiere === 'bois' ? '#3B2412' : '#4A4640', fond: null, effet: 'grave' }
  if (s.matiere === 'craie') return { encre: '#F4F1EA', fond: null, effet: 'craie' }
  if (s.matiere === 'papier') return { encre: '#2A1E14', fond: '#F6EFDC' }
  if (s.matiere === 'pierre') return { encre: '#2E2C2A', fond: null }
  return { encre: '#2B1A0E', fond: null }                    // peint sur le bois
}

/** Écrit `texte` sur l'étiquette `nom` de l'objet ; rend la plaque (déjà posée dans l'objet). `lignes` : au plus (1 : un nom), pour un texte
 *  court ; un moyen ou un long en prend davantage, sinon il s'écrirait tout petit. `famille` : les
 *  mots parmi lesquels on choisit, tous à la même taille (etiquette.ts). */
export function ecrire(renderer: WebGLRenderer, objet: Objet, nom: string, texte: string, s: Style, lignes = 6, famille: string[] = []): Mesh {
  const e = objet.fiche.etiquettes?.find((x) => x.nom === nom)
  if (!e) throw new Error(`« ${objet.id} » n'a pas d'étiquette « ${nom} ».`)
  const t = teintes(s)
  const m = plaque(renderer, texte, POLICES[s.ecriture], e.largeur, e.hauteur, s.encre ?? t.encre, s.surLaFeuille ? null : t.fond, lignes > 1 && texte.length > 45 ? Math.max(lignes, 8) : lignes, t.effet, famille, false, s.haut)
  objet.racine.add(poser(m, e))
  return m
}

/** La vue en face de l'étiquette : l'œil sur sa normale, à la distance où elle tient dans l'écran (marge 1,25). */
export function vueDePres(objet: Objet, nom: string, camera: PerspectiveCamera, marge = 1.25): Vue {
  const e = objet.fiche.etiquettes?.find((x) => x.nom === nom)
  if (!e) throw new Error(`« ${objet.id} » n'a pas d'étiquette « ${nom} ».`)
  objet.racine.updateMatrixWorld(true)
  const M = objet.racine.matrixWorld
  const c = new Vector3(...e.centre).applyMatrix4(M)
  const n = new Vector3(...e.normale).transformDirection(M)
  const haut = new Vector3(...(e.haut ?? [0, 1, 0])).transformDirection(M)
  const s = objet.echelle
  const fov = (camera.fov * Math.PI) / 180
  const dH = (e.hauteur * s * marge) / 2 / Math.tan(fov / 2)
  const dL = (e.largeur * s * marge) / 2 / Math.tan(fov / 2) / camera.aspect
  // Une étiquette couchée (sur une planche) se lit d'un peu de biais, du côté du bas du texte : on ne passe pas au zénith.
  const biais = Math.abs(n.y) > 0.7 ? n.clone().addScaledVector(haut, -0.55).normalize() : n
  const p = c.clone().addScaledVector(biais, Math.max(dH, dL, 0.12))
  return [p.x, p.y, p.z, c.x, c.y, c.z]
}

/** La vue `v`, avancée si un texte long y serait écrit trop petit au téléphone (src/lisible.ts) : juste assez pour qu'il se lise,
 *  la feuille toujours entière dans l'image. `plusPres` : la distance la plus courte permise d'habitude sur cette page. Rend aussi la distance de l'œil. */
function assezPres(objet: Objet, nom: string, texte: string, camera: PerspectiveCamera, v: Vue, plusPres: number): { vue: Vue; distance: number } {
  const e = objet.fiche.etiquettes!.find((x) => x.nom === nom)!
  let haut = 0
  objet.racine.traverse((o) => { const x = o.userData.ecrit as { texte: string; haut: number } | undefined; if (x?.texte === texte) haut = x.haut })
  const oeil = new Vector3().fromArray(v), vise = new Vector3().fromArray(v, 3), t = 2 * Math.tan((camera.fov * Math.PI) / 360)
  const la = Math.max(plusPres, oeil.distanceTo(vise))
  const lisible = (haut * objet.echelle * 412) / (SEUIL * t), entiere = (1.04 * objet.echelle * Math.max(e.hauteur, e.largeur / camera.aspect)) / t
  if (!haut || lisible >= la) return { vue: v, distance: la }
  const d = Math.min(la, Math.max(lisible, entiere, Math.min(0.2, plusPres)))      // jamais plus loin que la vue demandée (une montre se lit à 12 cm)
  oeil.sub(vise).setLength(d).add(vise)
  return { vue: [oeil.x, oeil.y, oeil.z, vise.x, vise.y, vise.z], distance: d }
}

/** La lecture de près : s'approcher, montrer le texte en grand, revenir. */
export class Lecture {
  private avant: Vue | null = null
  /** La distance la plus courte permise d'habitude, à remettre après avoir lu. */
  private plusPres: number | null = null
  constructor(readonly camera: Camera, readonly ecran: { boite: HTMLElement; texte: HTMLElement }) {}

  /** S'approche de l'écrit et le montre en grand (le texte et son style : ceux qu'on a écrits sur l'objet).
   *  `marge` : plus petite pour une page pleine de texte, qui doit remplir l'écran pour se lire (l'album du Capitaine). */
  async approcher(objet: Objet, nom: string, texte: string, s: Style, duree = 1.4, marge = 1.25): Promise<void> {
    this.avant ??= this.camera.vue()
    this.ecran.boite.hidden = true
    const oeil = this.camera.R.camera as PerspectiveCamera, orbite = this.camera.R.orbit
    this.plusPres ??= orbite.minDistance
    const { vue, distance } = assezPres(objet, nom, texte, oeil, vueDePres(objet, nom, oeil, marge), this.plusPres)
    orbite.minDistance = Math.min(this.plusPres, distance)
    await this.camera.aller(vue, duree, { brute: true })
    this.ecran.texte.textContent = insecable(texte)
    this.ecran.boite.className = `lecture-pres ${s.matiere} ${s.ecriture}`
    this.ecran.boite.hidden = false
  }

  /** Cache le texte et laisse la caméra là : la page la mène ailleurs. */
  quitter(): void {
    this.ecran.boite.hidden = true
    this.avant = null
    this.reculer()
  }

  /** Cache le texte et revient à la vue d'avant. */
  async revenir(duree = 1.1): Promise<void> {
    this.ecran.boite.hidden = true
    const v = this.avant
    this.avant = null
    if (v) await this.camera.aller(v, duree, { brute: true })
    this.reculer()
  }
  private reculer(): void {
    if (this.plusPres !== null) this.camera.R.orbit.minDistance = this.plusPres
    this.plusPres = null
  }
}

// Se déplacer d'un lieu à l'autre, et choisir, EN TOUCHANT L'IMAGE (lot N de la tournée, décision de Jérémie du
// 21/12 10 h 31 : « plus de fenêtre Aller à… ; les déplacements et les choix sont intégrés à l'image »).
// Chaque lieu déclare ce qui s'y touche (scene/<lieu>.lieu.json) : la porte pour sortir de la poste, les bras du
// poteau indicateur et les chemins sur la place… Le moteur de l'histoire dit ce qui est ouvert (monde.ts : sorties,
// et les options d'un choix en cours) ; seul ce qui est ouvert brille.
//   - Les CHEMINS se voient (Jérémie, 23/12) : un rond doré sur chacun, src/reperes.ts ; toujours au doigt, par moments à
//     la souris. Survolé, c'est ce rond qui grossit : le sol du chemin ne s'éclaire pas. Ce qui suit ne vaut plus que pour le reste (les lettres, les boîtes, les défis) :
//   - Ce qui se touche se devine SANS être désigné (Jérémie, 21/12 13 h 55 : « une main indique le banc, c'est un trop
//     gros indice […] on doit voir ce qui est cliquable mais sans jouer à la place de l'enfant ») : rien ne brille au
//     repos, pas de doigt ; à la souris, la chose survolée s'éclaire légèrement (`survoler`, la page met aussi le
//     curseur main). Au doigt : rien.
//   - Partir : Plume va en petits sauts (src/vie.ts, Sautiller) par le chemin déclaré ; la page fait le fondu, change
//     de lieu, et Plume arrive par le chemin qui mène, dans le nouveau lieu, au lieu d'où elle vient (`arrivee`).
// Rien de propre à un lieu : tout est dans les fichiers de lieu. Ne dépend pas d'une page (le robot, la tournée, les
// tableaux de la tournée s'en servent).
import { AdditiveBlending, Box3, BoxGeometry, CylinderGeometry, CanvasTexture, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Sprite, SpriteMaterial, SRGBColorSpace, Vector3, type Camera, type PerspectiveCamera, type Object3D, type Raycaster } from 'three'
import { designees, direSurvol } from './liens-boutons'
import { donnerLaMain, preterOuverture, signalerAgi } from './passer'
import { nomDuChemin } from './chemins-noms'
import { Reperes, type RondAuSol } from './reperes'
import type { Morceau } from './solides'

/** Une boîte du lieu (repère du lieu, mètres) : centre et taille. */
export interface Zone { centre: [number, number, number]; taille: [number, number, number] }

/**
 * Une chose qui se touche dans un lieu. `vers` dit ce qu'elle fait :
 *  - un lieu des fiches (« village.place ») : une sortie de monde.ts ;
 *  - « dormir » : l'action dormir du moteur (la porte de l'auberge) ;
 *  - « option:<id> » : l'option d'un choix en cours (« option:dormir », « option:se-promener »).
 * Ce qu'on touche : des `zones` (qui brillent) et des `objets` du lieu nommés (qui s'éclairent) ; « id#zone » : une
 * zone que l'atelier a déclarée sur l'objet (fiche.zones : la porte d'une façade, un bras du poteau, un chemin), qui
 * brille à son tour (posée au sol si c'est un bout de chemin). `chemin` : par où
 * Plume s'en va, du lieu où elle attend jusqu'à la sortie (le dernier point est hors de l'image ou sur le seuil).
 * `picto` : un petit signe au-dessus de la zone, seulement quand il faut distinguer deux choix au même endroit.
 */
export interface Touchable { vers: string; zones?: Zone[]; objets?: string[]; chemin?: [number, number][]; picto?: string; devant?: boolean
  /** Un chemin que son `vers` ne dit pas (l'entrée des grottes, la passerelle) : il a son rond doré. */
  repere?: boolean
  /** Son rond doré se tient au-dessus de la chose et la montre du haut (la pierre où poser la pomme). */
  dessus?: boolean
  /** Ce que dit l'étiquette de son rond, quand la page le sait mieux que src/chemins-noms.ts. */
  nom?: string
  /** Où poser son rond doré [x, y, z], quand sa porte est derrière autre chose (un panneau à lire) ; sinon : sur elle. */
  rond?: [number, number, number]
  /** À la place du rond debout, le même couché à plat sur le sol (devant une porte qu'un panneau cache). */
  auSol?: RondAuSol }

/** Est-ce une façon de SE DÉPLACER (un lieu des fiches, « aller:… », « chemin:… », le train) ? Pas « dormir » : la porte de
 *  l'auberge finit la journée, elle ne mène nulle part. */
const CHEMIN = /^((aller:|chemin:)?[a-z-]+\.[a-z-]+|chemin:[a-z-]+|train)$/
export const estChemin = (t: Touchable) => t.repere ?? CHEMIN.test(t.vers)

/** Le rayon touche-t-il une des zones de cette chose (« objet#zone »), même fermée ? Pour dire pourquoi un chemin attend. */
export function surZone(rayon: Raycaster, t: Touchable, objet: (nom: string) => ObjetLieu | undefined, marge = 0.05): boolean {
  return (t.objets ?? []).some((ref) => {
    const [nom, zn] = ref.split('#'), o = objet(nom), z = zn ? o?.zones?.[zn] : undefined
    if (!o || !z) return false
    o.racine.updateWorldMatrix(true, false)
    const ray = rayon.ray.clone().applyMatrix4(o.racine.matrixWorld.clone().invert())
    return ray.intersectsBox(new Box3().setFromCenterAndSize(new Vector3(...z.centre), new Vector3(...z.demi).multiplyScalar(2)).expandByScalar(marge))
  })
}

/** Un lieu tel que la tournée le montre. */
export interface DeclLieu {
  lieu: string
  /** Pour l'adulte (la barre du bas) : ce qu'on voit. Pas un texte de l'histoire. */
  titre: string
  /** Le plan large : [x, y, z, visé x, visé y, visé z] ; `angle` : dans une pièce, l'angle du grand angle (src/camera.ts). */
  vue: number[]
  angle?: number
  /** Dehors : l'angle de la caméra (degrés), 32 si rien n'est dit. */
  fov?: number
  /** Dehors : jusqu'où l'on voit avant la brume (m), 80 si rien n'est dit (plus loin, pour des montagnes). */
  brume?: number
  /** Dehors : d'où vient le soleil (repère du lieu), si le lieu est tourné par rapport à celui dont on voit le décor autour. */
  soleil?: [number, number, number]
  /** Le fichier de décor du lieu (scene/<decor>.decor.json) : ses sorties rejoignent les touchables (`rejoindre`). */
  decor?: string
  /** Sur un écran debout (téléphone), si le plan large ne montre pas tout ce qui se touche : un autre plan. */
  vueEtroite?: number[]
  /** Où Plume attend, tournée de `lacet` (0 : vers le spectateur). */
  plume: [number, number, number]
  touchables: Touchable[]
  /** Pour aller jusqu'à un objet du décor (son nom) sans traverser une clôture : les points de passage [x, z] (un
   *  portillon), dans l'ordre de l'aller ; le retour les reprend à l'envers quand Plume part d'auprès de l'objet. */
  acces?: Record<string, [number, number][]>
  /** Les clôtures du lieu, chacune une ligne au sol (`de`, `a`) et son portillon : un point de chaque côté, au milieu de
   *  l'ouverture. Aucun trajet ne la coupe ailleurs (`parLesPortillons`), d'où qu'il vienne et où qu'il aille. */
  clotures?: { de: [number, number]; a: [number, number]; passage: [[number, number], [number, number]] }[]
  /** Voir de près en longeant le lieu (la rue : lire les noms des boîtes quand on tient une lettre) : la caméra va
   *  de x = `de` à `a` (flèches sur l'image) ; `vue` est le plan au point x (positions relatives en x). */
  pres?: { de: number; a: number; vue: number[] }
}

export const lireLieu = (json: unknown) => json as DeclLieu

/** Ce que la page sait d'un objet du lieu : sa racine, et les zones que l'atelier y a déclarées. */
export interface ObjetLieu { racine: Object3D; zones?: Record<string, { centre: [number, number, number]; demi: [number, number, number] }>; places?: Record<string, { en: [number, number]; lacet: number }> }

/**
 * Ajoute à un lieu les sorties qu'écrit son fichier de décor (lot H : { vers | choix, touche, zone }) : chacune devient
 * un objet touché (« touche#zone ») de la chose touchable qui va au même endroit. Le fichier de lieu garde le reste
 * (vue, place de Plume, chemins) ; le décor dit ce qui se touche. Un seul endroit pour chaque chose.
 */
export function rejoindre(lieu: DeclLieu, sorties: { vers?: string; choix?: string; touche: string; zone?: string }[]): DeclLieu {
  const touchables = lieu.touchables.map((t) => ({ ...t, objets: [...(t.objets ?? [])] }))
  for (const s of sorties) {
    const vers = s.vers ?? s.choix!
    let t = touchables.find((x) => x.vers === vers)
    if (!t) touchables.push((t = { vers, objets: [] }))
    t.objets.push(s.zone ? `${s.touche}#${s.zone}` : s.touche)
  }
  return { ...lieu, touchables }
}

/** Les empreintes au sol, gonflées de `rayon`, de ce qui se dresse à hauteur du corps ; `dedans` : de combien un point y entre.
 *  `sol` : la hauteur du terrain, là où il n'est pas plat (les lieux de « Là-haut »). */
function empreintes(solides: { mesh: Object3D; morceaux: Morceau[] }[], rayon: number, sol?: (x: number, z: number) => number) {
  // Les empreintes : chaque morceau, dans le repère de son maillage, s'il se dresse à hauteur du corps.
  const inv = new Matrix4(), coin = new Vector3()
  const emp: { inv: Matrix4; m: Matrix4; box: Box3; r: number }[] = []
  for (const s of solides) {
    s.mesh.updateWorldMatrix(true, false)
    const e = s.mesh.matrixWorld.getMaxScaleOnAxis()
    for (const m of s.morceaux) {
      let bas = Infinity, haut = -Infinity
      for (let k = 0; k < 8; k++) {
        coin.set(k & 1 ? m.box.max.x : m.box.min.x, k & 2 ? m.box.max.y : m.box.min.y, k & 4 ? m.box.max.z : m.box.min.z).applyMatrix4(s.mesh.matrixWorld)
        bas = Math.min(bas, coin.y); haut = Math.max(haut, coin.y)
      }
      if (sol) {
        // Un relief d'un seul morceau n'est pas un obstacle (comme pour voler, envolee.ts).
        if ((m.box.max.x - m.box.min.x) * e > 9 && (m.box.max.z - m.box.min.z) * e > 9) continue
        m.box.getCenter(coin).applyMatrix4(s.mesh.matrixWorld)
        const y = sol(coin.x, coin.z)
        bas -= y; haut -= y
      }
      if (haut < 0.08 || bas > 1) continue
      emp.push({ inv: inv.copy(s.mesh.matrixWorld).invert().clone(), m: s.mesh.matrixWorld, box: m.box, r: rayon / e })
    }
  }
  const l = new Vector3()
  // Un point à l'intérieur d'une empreinte gonflée (de combien il y entre : 0 s'il est libre).
  const dedans = (p: Vector3): number => {
    let pire = 0
    for (const E of emp) {
      l.copy(p).setY(sol ? p.y + 0.4 : 0.4).applyMatrix4(E.inv)
      const b = E.box
      const m = Math.min(l.x - (b.min.x - E.r), b.max.x + E.r - l.x, l.z - (b.min.z - E.r), b.max.z + E.r - l.z)
      if (m > pire) pire = m
    }
    return pire
  }
  return { emp, dedans }
}

/**
 * La place où l'on s'arrête devant une chose, hors de tout ce qui est solide (22/12, sonde : Plume cherchait sous la
 * fontaine une jambe dans la margelle). Si le corps y touche quelque chose, elle recule en s'éloignant de `centre`, par
 * pas de 4 cm, 80 cm au plus ; si rien n'est libre, la place demandée est rendue telle quelle. `rayon` : le corps avec
 * ses ailes au repos (plus large que pour un chemin : là, elle reste).
 */
export function placeLibre(but: Vector3, centre: Vector3, solides: { mesh: Object3D; morceaux: Morceau[] }[], rayon = 0.36): Vector3 {
  const { dedans } = empreintes(solides, rayon)
  const dir = but.clone().sub(centre).setY(0)
  if (!dedans(but) || dir.length() < 0.01) return but
  dir.normalize()
  for (let e = 0.04; e < 0.82; e += 0.04) {
    const p = but.clone().addScaledVector(dir, e)
    if (!dedans(p)) return p
  }
  return but
}

/**
 * Un chemin qui CONTOURNE ce qui est solide (22/12, règle des traversées : Plume passait dans la cabane du quai, le
 * réverbère de la boulangerie, la margelle de la fontaine en suivant un chemin tracé à la main). Chaque point du
 * chemin, sauf le départ et le but, est poussé hors de l'empreinte au sol de chaque morceau solide qui se dresse à
 * hauteur du corps (du dessus du sol, 8 cm, à 1 m), gonflée de `rayon` (la demi-largeur du personnage). Le chemin
 * est relu finement, poussé, puis rejalonné au même pas : les petits sauts gardent leur rythme.
 * `solides` : src/solides.ts (solidesSous). Ce qu'on touche au bout (une porte, une boîte) reste atteignable : le but
 * ne bouge pas. `sol` : la hauteur du terrain quand il n'est pas plat (les points sont alors déjà posés dessus).
 */
export function contourner(points: Vector3[], solides: { mesh: Object3D; morceaux: Morceau[] }[], rayon = 0.22, sol?: (x: number, z: number) => number): Vector3[] {
  if (points.length < 2 || !solides.length) return points
  let long = 0
  for (let i = 1; i < points.length; i++) long += points[i].distanceTo(points[i - 1])
  const pas = long / (points.length - 1)
  const fin = jalonner(points, 0.08)
  const { emp, dedans } = empreintes(solides, rayon, sol)
  const l = new Vector3()
  for (let i = 1; i < fin.length - 1; i++) {
    const p = fin[i]
    const avant = p.clone(), gene = dedans(p)
    if (!gene) continue
    for (let tour = 0; tour < 4; tour++) {
      let bouge = false
      for (const E of emp) {
        // Dans le repère du maillage ; on suppose son « haut » vertical (meubles et décor sont posés droits).
        l.copy(p).setY(sol ? p.y + 0.4 : 0.4).applyMatrix4(E.inv)
        const b = E.box
        if (l.y < b.min.y - E.r || l.y > b.max.y + E.r) l.y = (b.min.y + b.max.y) / 2
        const dx0 = l.x - (b.min.x - E.r), dx1 = b.max.x + E.r - l.x, dz0 = l.z - (b.min.z - E.r), dz1 = b.max.z + E.r - l.z
        if (dx0 <= 0 || dx1 <= 0 || dz0 <= 0 || dz1 <= 0) continue
        const m = Math.min(dx0, dx1, dz0, dz1)
        if (m === dx0) l.x -= dx0 + 1e-3; else if (m === dx1) l.x += dx1 + 1e-3; else if (m === dz0) l.z -= dz0 + 1e-3; else l.z += dz1 + 1e-3
        const y = p.y
        p.copy(l.applyMatrix4(E.m)).setY(y)
        bouge = true
      }
      if (!bouge) break
    }
    // Un passage plus étroit que le personnage (une porte entre deux montants) : pousser hors d'un côté jette dans
    // l'autre. On ne garde le point déplacé que s'il gêne moins, et sans l'écarter de plus de 40 cm du chemin tracé.
    if (dedans(p) >= gene || p.distanceTo(avant) > 0.4) p.copy(avant)
  }
  // Rejalonner au pas d'origine, en gardant le départ et le but.
  return jalonner(rejalonner(fin, pas), pas)
}
/** Les points d'une ligne, à `pas` m l'un de l'autre le long d'elle (le dernier gardé). */
function rejalonner(l: Vector3[], pas: number): Vector3[] {
  const out = [l[0].clone()]
  let reste = pas
  for (let i = 1; i < l.length; i++) {
    let a = l[i - 1].clone()
    let d = a.distanceTo(l[i])
    while (d >= reste) {
      a = a.lerp(l[i], reste / d)
      out.push(a.clone())
      d = a.distanceTo(l[i])
      reste = pas
    }
    reste -= d
  }
  if (out[out.length - 1].distanceTo(l[l.length - 1]) > 1e-3) out.push(l[l.length - 1].clone())
  return out
}

/** Des points de sol rapprochés (`pas` m au plus entre deux) : un petit saut chacun. */
export function jalonner(points: Vector3[], pas = 0.4): Vector3[] {
  const out = [points[0].clone()]
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    const n = Math.max(1, Math.ceil(a.distanceTo(b) / pas))
    for (let k = 1; k <= n; k++) out.push(a.clone().lerp(b, k / n))
  }
  return out
}
const sol = (p: [number, number]) => new Vector3(p[0], 0, p[1])
/** Où ab coupe cd au sol (0 en a, 1 en b), ou null ; `v` : de même le long de cd. */
function croise(a: Vector3, b: Vector3, c: Vector3, d: Vector3): { u: number; v: number } | null {
  const rx = b.x - a.x, rz = b.z - a.z, sx = d.x - c.x, sz = d.z - c.z, det = rx * sz - rz * sx
  if (Math.abs(det) < 1e-9) return null
  const u = ((c.x - a.x) * sz - (c.z - a.z) * sx) / det, v = ((c.x - a.x) * rz - (c.z - a.z) * rx) / det
  return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? { u, v } : null
}
/**
 * Un trajet passe les clôtures du lieu par leur portillon (Jérémie, 23/12 : la lettre du tilleul prise, Plume repartait à
 * travers la barrière). Une clôture est trop mince et trop longue pour `contourner`, qui ne pousse un point que de
 * 40 cm ; ici, une ligne droite du trajet qui la coupe hors de l'ouverture est refaite par les deux points du portillon.
 */
export function parLesPortillons(points: Vector3[], clotures: NonNullable<DeclLieu['clotures']>, pas = 0.45): Vector3[] {
  /** À moins de ça du milieu du portillon, on est dans l'ouverture. */
  const OUVERT = 0.2
  let refait = false
  // Les coins seulement : les points d'une même ligne droite ne disent rien de plus.
  const coins = points.filter((p, i) => {
    if (!i || i === points.length - 1) return true
    const a = p.clone().sub(points[i - 1]).setY(0), b = points[i + 1].clone().sub(p).setY(0)
    return a.length() < 1e-6 || b.length() < 1e-6 ? false : a.angleTo(b) > 0.02
  })
  let out = coins
  for (const k of clotures) {
    const c = sol(k.de), d = sol(k.a), [p, q] = k.passage.map(sol), porte = croise(p, q, c, d)
    const cote = (x: Vector3) => Math.sign((d.x - c.x) * (x.z - c.z) - (d.z - c.z) * (x.x - c.x))
    const suite = [out[0]]
    for (let i = 1; i < out.length; i++) {
      const a = out[i - 1], b = out[i], x = croise(a, b, c, d)
      if (x && cote(a) !== cote(b) && (!porte || Math.abs(x.v - porte.v) * c.distanceTo(d) > OUVERT)) {
        refait = true
        suite.push(...(cote(p) === cote(a) ? [p, q] : [q, p]))
      }
      suite.push(b)
    }
    out = suite
  }
  return refait ? jalonner(out, pas) : points
}
/** La fin d'un chemin, longue de `long` m au plus (on n'arrive pas de très loin : le reste est dans le noir). */
function fin(points: Vector3[], long: number): Vector3[] {
  let reste = long
  const out = [points[points.length - 1].clone()]
  for (let i = points.length - 1; i > 0 && reste > 0; i--) {
    const d = points[i].distanceTo(points[i - 1])
    if (d >= reste) { out.unshift(points[i].clone().lerp(points[i - 1], reste / d)); break }
    reste -= d
    out.unshift(points[i - 1].clone())
  }
  return out
}

/** Le chemin de départ : de là où est Plume, par le chemin de la sortie. */
export function depart(t: Touchable, ici: Vector3, pas?: number): Vector3[] {
  return jalonner([new Vector3(ici.x, 0, ici.z), ...(t.chemin ?? []).map(sol)], pas)
}
/**
 * Le chemin d'arrivée dans `lieu` quand on vient de `depuis` : la sortie du lieu qui ramène à `depuis`, parcourue à
 * l'envers (on entre par là où l'on ressortirait), puis jusqu'à la place d'attente. Sans telle sortie : sur place.
 */
export function arrivee(lieu: DeclLieu, depuis: string | null, long = 2.2, pas?: number): Vector3[] {
  const attente = new Vector3(lieu.plume[0], 0, lieu.plume[1])
  const retour = lieu.touchables.find((t) => t.vers === depuis && t.chemin?.length)
  if (!retour) return [attente]
  return jalonner(fin([...retour.chemin!.map(sol).reverse(), attente], long), pas)
}

/**
 * Le sens d'un chemin à la hauteur d'un point (le rond doré) : du point du chemin le plus proche vers celui qui est
 * `avant` m plus loin. Pas sa toute fin : un sentier de montagne tourne, et sa fin peut partir à l'opposé de ce qu'on voit
 * (24/12, la forêt : la flèche de l'alpage montrait la gauche, le sentier partait à droite). Tout au bout : son dernier pas.
 */
export function sensDuChemin(chemin: [number, number][], ici: Vector3, avant = 2.5): Vector3 | null {
  const pts = chemin.map(sol), but = ici.clone().setY(0)
  let mieux = { d: Infinity, i: 1, p: pts[0] }
  for (let i = 1; i < pts.length; i++) {
    const ab = pts[i].clone().sub(pts[i - 1]), u = Math.min(1, Math.max(0, but.clone().sub(pts[i - 1]).dot(ab) / (ab.lengthSq() || 1)))
    const p = pts[i - 1].clone().addScaledVector(ab, u), d = p.distanceTo(but)
    if (d < mieux.d) mieux = { d, i, p }
  }
  let reste = avant, bout = mieux.p.clone()
  for (let i = mieux.i; i < pts.length && reste > 0; i++) {
    const d = bout.distanceTo(pts[i])
    bout = d > reste ? bout.lerp(pts[i], reste / d) : pts[i].clone()
    reste -= d
  }
  const s = bout.sub(mieux.p)
  if (s.length() < 0.3) s.copy(pts[pts.length - 1]).sub(pts[pts.length - 2])
  return s.length() ? s : null
}

/** Un picto (un caractère, emoji compris) dans une bulle ronde, toujours face à la caméra. */
function bulle(picto: string): Sprite {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = 'rgba(255,250,240,0.95)'
  g.strokeStyle = '#C9A97E'
  g.lineWidth = 6
  g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2); g.fill(); g.stroke()
  g.font = '64px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif'
  g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillText(picto, 64, 70)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  const s = new Sprite(new SpriteMaterial({ map: t, depthTest: false, transparent: true }))
  s.scale.setScalar(0.32)
  s.renderOrder = 10
  return s
}

interface Cible { t: Touchable; formes: Object3D[]; boites: Mesh[]; justes: Box3[]; zones: Mesh[]; lueurs: Mesh[]; mats: MeshStandardMaterial[]; bulles: Sprite[]; plats: Mesh[] }

/** Le doigt ou la souris : le dernier pointeur posé (la marge du doigt, `aCote`). */
let dernierPointeur = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse'
export const auDoigt = () => dernierPointeur !== 'mouse'
/** Le volume (m³) sous lequel une chose touchée tout juste passe avant un rond doré : une lettre, pas un tas de poutres. */
const PETITE = 0.05
if (typeof addEventListener === 'function') addEventListener('pointerdown', (e) => { dernierPointeur = (e as PointerEvent).pointerType }, true)

declare global { interface Window { /** Pour les robots : le lieu, ses ronds et leurs étiquettes, à l'écran en ce moment. */ chemins?: () => { lieu: string; ronds: { vers: string; x: number; y: number }[]; etiquettes: { vers: string; x: number; y: number; large: number; haut: number }[] } } }
/** Ce qui se touche dans le lieu montré : le survol, le toucher. */
export class Navigation {
  /** Les zones et les lueurs (à mettre dans la scène, dans le repère du lieu). */
  readonly groupe = new Group()
  private cibles: Cible[] = []
  private static toutes = new Set<Navigation>()
  constructor() { this.groupe.add(this.reperes.groupe); if (!Navigation.toutes.size) preterOuverture(() => [...Navigation.toutes].some((n) => n.cibles.length > 0 && !n.enPassant)); Navigation.toutes.add(this) }
  /** Tout ce qui se touche en ce moment dans la page, la première zone de chaque chose (contrôle des cadrages). */
  static montrees(): { vers: string; zone: Mesh }[] {
    return [...Navigation.toutes].flatMap((n) => n.cibles.flatMap((c) => (c.zones[0] ? [{ vers: c.t.vers, zone: c.zones[0] }] : [])))
  }
  /** Les ronds dorés des chemins ouverts (src/reperes.ts). */
  readonly reperes = new Reperes()
  private survolee: Cible | null = null
  /** Ce qu'un bouton éclaire en ce moment (`eclairer`). */
  eclairee: string | null = null
  private teinte = new MeshBasicMaterial({ color: '#FFD873', transparent: true, opacity: 0.22, blending: AdditiveBlending, depthWrite: false })
  private invisible = new MeshBasicMaterial({ visible: false })

  /**
   * Montre ce qui se touche : `ouverts` (ce que le moteur permet), parmi les touchables du lieu.
   * `objet(nom)` : l'objet du lieu qui porte ce nom (pour l'éclairer et le toucher).
   * `enPassant` : quelqu'un parle ou propose un jeu ; les chemins restent, mais l'enfant n'a pas la main pour autant. Seuls leur
   * rond et leur nom se touchent (`leRond`) : le sol, on le touche pour couper une réplique.
   */
  montrer(lieu: DeclLieu, ouverts: Set<string>, objet: (nom: string) => ObjetLieu | undefined, enPassant = false): void {
    this.ranger()
    this.enPassant = enPassant
    if (typeof window !== 'undefined') window.chemins = () => ({ lieu: lieu.lieu, ronds: this.reperes.vus, etiquettes: this.reperes.etiquettes })
    for (const t of lieu.touchables) {
      if (!ouverts.has(t.vers)) continue
      const c: Cible = { t, formes: [], boites: [], justes: [], zones: [], lueurs: [], mats: [], bulles: [], plats: [] }
      const boites: Mesh[] = []
      for (const z of t.zones ?? []) {
        const zone = new Mesh(new BoxGeometry(...z.taille), this.invisible)
        zone.position.set(...z.centre)
        // La lueur : la zone un peu plus grande, d'une lumière chaude qui s'ajoute à l'image (rien n'est caché).
        // Au sol (un bout de chemin), une flaque de lumière ronde ; debout (une porte), une boîte.
        const plat = z.taille[1] < 0.1
        const l = new Mesh(plat ? new CylinderGeometry(0.5, 0.5, 0.02, 40).scale(z.taille[0] + 0.04, 1, z.taille[2] + 0.04) : new BoxGeometry(z.taille[0] + 0.04, z.taille[1] + 0.04, z.taille[2] + 0.04), this.teinte)
        l.position.copy(zone.position)
        if (plat) l.position.y = 0.012
        l.renderOrder = 5
        this.groupe.add(zone, l)
        c.zones.push(zone)
        if (plat) c.plats.push(zone)
        l.visible = false
        c.lueurs.push(l)
        if (t.picto) {
          const b = bulle(t.picto)
          b.position.set(z.centre[0], z.centre[1] + z.taille[1] / 2 + 0.22, z.centre[2])
          this.groupe.add(b)
          c.bulles.push(b)
        }
      }
      for (const ref of t.objets ?? []) {
        const [nom, zn] = ref.split('#')
        const ol = objet(nom)
        if (!ol) throw new Error(`${lieu.lieu} : l'objet « ${nom} » n'est pas dans le lieu`)
        const o = ol.racine
        o.updateMatrixWorld(true)
        if (zn) {
          // Une zone de l'atelier, dans le repère de l'objet : elle se touche, et elle brille.
          const z = ol.zones?.[zn]
          if (!z) throw new Error(`${lieu.lieu} : pas de zone « ${zn} » sur « ${nom} »`)
          const taille = z.demi.map((x) => x * 2) as [number, number, number]
          const zone = new Mesh(new BoxGeometry(...taille), this.invisible)
          zone.position.set(...z.centre)
          o.add(zone)
          const sol = z.centre[1] - z.demi[1] < 0.06 && Math.max(z.demi[0], z.demi[2]) > z.demi[1]
          // Une zone suspendue à l'emprise carrée (un bras de poteau, déclaré par une boîte qui l'englobe quel que soit
          // son sens) : la lueur suit le bras, de l'axe de l'objet vers la zone, fine, sans déborder sur ses voisins
          // (Jérémie, 21/12 : « surbrillance trop large pour les panneaux, ça collisionne »).
          const bras = !sol && Math.abs(z.demi[0] - z.demi[2]) < 0.02 && Math.hypot(z.centre[0], z.centre[2]) > 0.1
          const l = new Mesh(
            sol ? new CylinderGeometry(0.5, 0.5, 0.02, 40).scale(taille[0], 1, taille[2])
            : bras ? new BoxGeometry(Math.hypot(z.centre[0], z.centre[2]) * 1.6, taille[1] * 0.8, 0.06)
            : new BoxGeometry(...taille.map((x, i) => x + (i === 1 ? 0.04 : 0.12)) as [number, number, number]), this.teinte)
          l.position.set(z.centre[0], sol ? 0.05 - o.position.y : z.centre[1], z.centre[2])
          if (bras) l.rotation.y = Math.atan2(-z.centre[2], z.centre[0])
          l.renderOrder = 5
          o.add(l)
          boites.push(zone)
          if (sol) c.plats.push(zone)
          l.visible = false
          c.lueurs.push(l)
          continue
        }
        // On le touche par sa boîte, un peu agrandie : un objet mince (un bras de poteau) se touche facilement du doigt.
        const b = new Box3().setFromObject(o).expandByScalar(0.06)
        // À la souris, qui vise juste, une grande chose ne garde presque pas de marge (24/12 : le tronc s'éclairait sous lui).
        c.justes.push(new Box3().setFromObject(o).expandByScalar(Math.max(...b.getSize(new Vector3()).toArray()) > 0.6 ? 0.015 : 0.2))
        // Une petite chose (une lettre coincée) : au moins 30 cm de côté, pour le doigt, sans plus.
        const s = b.getSize(new Vector3()), m = b.getCenter(new Vector3())
        b.setFromCenterAndSize(m, s.max(new Vector3(0.3, 0.3, 0.3)))
        const zone = new Mesh(new BoxGeometry(...b.getSize(new Vector3()).toArray()), this.invisible)
        b.getCenter(zone.position)
        this.groupe.add(zone)
        boites.push(zone)
        c.boites.push(zone)
        c.formes.push(o)
        o.traverse((x) => { const m = (x as Mesh).material as MeshStandardMaterial | undefined; if ((x as Mesh).isMesh && m?.isMeshStandardMaterial) c.mats.push(m) })
      }
      c.zones = [...c.zones, ...boites]          // le doigt et le robot visent la première chose déclarée (les zones du lieu d'abord)
      this.cibles.push(c)
      if (estChemin(t)) {
        // Le rond est au sol du chemin quand il y en a un, sinon sur la première chose (une porte).
        const z = c.plats[0] ?? c.zones[0], ch = t.chemin
        const p = this.centre(z)
        if (p && t.dessus) this.reperes.poser(t.vers, () => this.centre(z)!.add(new Vector3(0, 0.35, 0)), p.clone())
        else if (p) {
          // La flèche suit le chemin là où est le rond ; sans chemin déclaré, elle s'éloigne de la place de Plume.
          const ici = this.groupe.worldToLocal(p.clone()), rondIci = t.rond ? new Vector3(...t.rond) : ici
          const sens = (ch && ch.length > 1 ? sensDuChemin(ch, rondIci) : null) ?? ici.sub(new Vector3(lieu.plume[0], 0, lieu.plume[1])).setY(0)
          const rond = t.rond && this.groupe.localToWorld(new Vector3(...t.rond))
          // Une porte : la flèche se dessine comme si elle était à son seuil (à hauteur d'œil, « tout droit » ne se voit pas).
          const seuil = rond || c.plats[0] ? 0 : (new Box3().setFromObject(z).min.y - p.y)
          this.reperes.poser(t.vers, () => rond ?? this.centre(z)!, sens.length() ? (rond ?? p).clone().add(this.groupe.localToWorld(sens.normalize().multiplyScalar(0.4)).sub(this.groupe.localToWorld(new Vector3()))).add(new Vector3(0, seuil, 0)) : null, !!rond, t.auSol, t.nom ?? nomDuChemin(lieu.lieu, t.vers))
        }
      }
    }
    if (this.cibles.length && !enPassant) donnerLaMain((r) => this.refaire(r as Raycaster))
  }
  enPassant = false
  /** Ce que fait la page d'une chose touchée : pour le toucher gardé (chaque page le donne une fois). */
  prendre: ((t: Touchable) => void) | null = null
  /** Le toucher gardé (src/passer.ts) visait-il une de ces choses ? Un chemin qui s'en va ne compte que s'il est la seule
   *  chose ouverte : on touche souvent le sol pour couper une réplique, sans vouloir partir. */
  private refaire(garde: Raycaster): (() => void) | null {
    for (const c of this.cibles) for (const z of c.zones) z.updateWorldMatrix(true, false)
    const t = this.toucher(garde)
    if (!t || !this.prendre || (t.chemin && this.cibles.length > 1)) return null
    return () => { if (this.cibles.some((c) => c.t === t)) this.prendre!(t) }
  }

  /** Plus rien ne brille ni ne se touche (pendant un trajet, une parole). `garder` : ce qui reste allumé (le choix fait). */
  cacher(garder?: string): void {
    if (this.cibles.length && !this.enPassant) signalerAgi()
    this.ranger(garder)
  }
  private ranger(garder?: string): void {
    for (const c of this.cibles) {
      if (c.t.vers === garder) continue
      for (const m of c.mats) m.emissive.set('#000000')
      for (const x of [...c.zones, ...c.lueurs, ...c.bulles]) x.removeFromParent()
    }
    this.eclairee = null
    this.reperes.retirer(garder)
    this.cibles = this.cibles.filter((c) => c.t.vers === garder)
    if (this.survolee && !this.cibles.includes(this.survolee)) this.survolee = null
  }

  /** Ce qui est montré (dans l'ordre du fichier de lieu). */
  get ouverts(): Touchable[] { return this.cibles.map((c) => c.t) }

  /**
   * Ce que touche le rayon. Sous le doigt, la plus PETITE chose gagne (une boîte aux lettres posée sur le chemin
   * qui ramène à la place : on veut la boîte) ; à taille égale, la plus proche. Né dans la page du village (lot H),
   * commun depuis la tournée jouable (lot J). Une chose `devant` gagne toujours : une personne derrière sa boîte aux
   * lettres, qu'on touche pour lui parler (lot JA0). Entre deux personnes `devant` (Mila, au loin, dépasse derrière
   * Hector), celle dont le milieu est le plus près du doigt : sinon la plus proche de l'œil prend tout.
   */
  toucher(rayon: Raycaster): Touchable | null {
    let mieux: { v: number; d: number; t: Touchable } | null = null
    const m = new Vector3(), toutes: { c: Cible; v: number; angle: number }[] = []
    for (const c of this.cibles) {
      const h = rayon.intersectObjects(c.zones, false).find((x) => {
        const juste = dernierPointeur === 'mouse' ? c.justes[c.boites.indexOf(x.object as Mesh)] : undefined
        return !juste || rayon.ray.intersectsBox(juste)
      })
      if (!h) continue
      const z = h.object as Mesh
      z.geometry.computeBoundingBox()
      const t = z.geometry.boundingBox!.getSize(new Vector3()).multiply(z.getWorldScale(new Vector3()))
      const v = c.t.devant ? 0 : Math.max(t.x, 0.05) * Math.max(t.y, 0.05) * Math.max(t.z, 0.05)
      const d = c.t.devant ? z.localToWorld(z.geometry.boundingBox!.getCenter(m)).sub(rayon.ray.origin).angleTo(rayon.ray.direction) : h.distance
      if (c.formes.length && !c.t.devant) toutes.push({ c, v, angle: z.localToWorld(z.geometry.boundingBox!.getCenter(m)).sub(rayon.ray.origin).angleTo(rayon.ray.direction) })
      if (!mieux || v < mieux.v - 1e-6 || (Math.abs(v - mieux.v) <= 1e-6 && d < mieux.d)) mieux = { v, d, t: c.t }
    }
    // Des choses pareilles et serrées (un tas de troncs, 24/12) : leurs boîtes agrandies se chevauchent. Celle que l'on VOIT sous
    // la flèche gagne ; juste à côté de toutes, celle dont le milieu est le plus près.
    const serrees = toutes.filter((x) => x.v <= mieux!.v * 1.5)
    if (mieux && !mieux.t.devant && serrees.length > 1) {
      const formes = serrees.flatMap((x) => { const h = rayon.intersectObjects(x.c.formes, true)[0]; return h ? [{ d: h.distance, t: x.c.t }] : [] })
      const pres = formes.length ? formes : serrees.map((x) => ({ d: x.angle, t: x.c.t }))
      mieux.t = pres.reduce((a, b) => (b.d < a.d ? b : a)).t
    }
    // Un rond doré sous le doigt : on voulait ce chemin, même si une grande chose est derrière lui. Une petite chose (une
    // lettre) ou une personne touchée tout juste garde le sien.
    if (mieux && mieux.v < PETITE && !estChemin(mieux.t)) return mieux.t
    return this.sousLeRond(rayon) ?? mieux?.t ?? null
  }

  /** Le chemin dont le rond doré est sous le doigt. */
  sousLeRond(rayon: Raycaster): Touchable | null {
    if (!rayon.camera) return null
    const p = rayon.ray.at(1, new Vector3()).project(rayon.camera)
    const vers = this.reperes.sous(((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight, auDoigt())
    return vers === null ? null : this.cibles.find((c) => c.t.vers === vers)?.t ?? null
  }
  /** Le chemin dont l'étiquette est sous le doigt : après les farces (elle en couvre parfois une), d'où `aCote` et pas `toucher`. */
  private surLEtiquette(rayon: Raycaster): Touchable | null {
    if (!rayon.camera) return null
    const p = rayon.ray.at(1, new Vector3()).project(rayon.camera), vers = this.reperes.sousLEtiquette(((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight)
    return vers === null ? null : this.cibles.find((c) => c.t.vers === vers)?.t ?? null
  }
  /** Le chemin dont on touche le rond ou le nom. */
  leRond(rayon: Raycaster): Touchable | null { return this.sousLeRond(rayon) ?? this.surLEtiquette(rayon) }
  /** Plume parle de ce chemin : son rond sautille (null : elle a fini). Rien si le chemin n'est pas ouvert. */
  parler(vers: string | null): void { this.reperes.parler(vers) }

  /**
   * Un DOIGT à côté : la chose dont le cadre à l'écran est à moins de 24 points (22/12, critique CR5 : au téléphone une
   * chose lointaine, un bout de chemin, n'est haute que de quelques points ; un doigt en couvre 48). À demander en
   * dernier, quand ni l'utile ni une farce n'est juste sous le doigt. Rien à la souris, qui voit ce qu'elle survole.
   */
  aCote(rayon: Raycaster, marge = 24): Touchable | null {
    const nomme = this.surLEtiquette(rayon)
    if (nomme) return nomme
    if (dernierPointeur === 'mouse' || !rayon.camera) return null
    const p = rayon.ray.at(1, new Vector3()).project(rayon.camera), ici = { x: (p.x * innerWidth) / 2, y: (p.y * innerHeight) / 2 }
    let mieux: { d: number; t: Touchable } | null = null
    const q = new Vector3()
    for (const c of this.cibles) for (const z of c.zones) {
      z.updateWorldMatrix(true, false)
      z.geometry.computeBoundingBox()
      const b = z.geometry.boundingBox!
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, derriere = false
      for (let k = 0; k < 8; k++) {
        z.localToWorld(q.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z)).project(rayon.camera)
        if (q.z > 1) derriere = true
        const x = (q.x * innerWidth) / 2, y = (q.y * innerHeight) / 2
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
      }
      if (derriere) continue
      const d = Math.hypot(Math.max(x0 - ici.x, 0, ici.x - x1), Math.max(y0 - ici.y, 0, ici.y - y1))
      if (d <= marge && (!mieux || d < mieux.d)) mieux = { d, t: c.t }
    }
    return mieux?.t ?? null
  }

  /** À quelle distance le rayon rencontre une chose touchable (Infinity s'il la manque). */
  distance(rayon: Raycaster, t: Touchable): number {
    let d = Infinity
    for (const c of this.cibles) if (c.t === t) for (const h of rayon.intersectObjects(c.zones, false)) d = Math.min(d, h.distance)
    return d
  }

  /** Le milieu d'une chose touchable, dans le monde (pour le robot). */
  milieu(vers: string): Vector3 | null {
    const c = this.cibles.find((x) => x.t.vers === vers)
    return c ? this.centre(c.zones[0]) ?? null : null
  }
  private centre(z: Mesh | undefined): Vector3 | undefined {
    if (!z) return undefined
    z.geometry.computeBoundingBox()
    return z.localToWorld(z.geometry.boundingBox!.getCenter(new Vector3()))
  }

  /** Le point de l'écran (pixels) où toucher une chose, s'il est dans l'écran. */
  ecran(vers: string, camera: Camera, canvas: HTMLCanvasElement): { x: number; y: number } | null {
    // Un même lieu peut se toucher par plusieurs choses (un sentier, une balançoire) : la première qui est dans l'écran.
    const dedans = (p: Vector3 | undefined) => !!p && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && p.z <= 1
    const p = this.cibles.filter((c) => c.t.vers === vers).map((c) => this.centre(c.zones[0])?.project(camera)).find(dedans)
    if (!p) return null
    const r = canvas.getBoundingClientRect()
    return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height }
  }

  /**
   * La souris passe sur l'image : ce qu'elle survole s'éclaire un peu (null : rien). Rend la chose survolée, pour que la
   * page mette le curseur main. Jamais appelé au doigt sur un écran tactile.
   */
  survoler(rayon: Raycaster | null): Touchable | null {
    const t = !rayon ? null : this.enPassant ? this.leRond(rayon) : this.toucher(rayon) ?? this.surLEtiquette(rayon)
    this.survolee = t ? this.cibles.find((c) => c.t === t) ?? null : null
    return t
  }

  /** Montrer d'un coup TOUT ce qui se touche, de la même façon, pendant `s` secondes : on voit ce qui sert, sans que rien ne
   *  dise par quoi commencer (Jérémie, 23/12, le radeau : « on indique tout d'un coup »). */
  toutEclairer(s: number): void { this.tout = performance.now() + s * 1000 }
  private tout = 0
  /** La chose dont un bouton écrit parle s'éclaire, franchement, tant qu'on survole le bouton (« Ondine conduit ») ; null : plus rien. */
  eclairer(vers: string | null): void { this.eclairee = vers }

  /** Ce qui est survolé s'éclaire, légèrement et sans pulser (d'un chemin au sol, c'est le rond qui grossit) ; les ronds des chemins, eux, battent (`t` : l'horloge ;
   *  `camera` : celle de la page, sans elle pas de ronds). */
  image(t = 0, camera?: Camera): void {
    this.reperes.survole = this.survolee?.t.vers ?? null
    direSurvol(this.reperes.survole)
    // Le bouton survolé montre sa flèche ; s'il n'a pas de flèche dans l'image, la chose elle-même s'éclaire.
    const d = designees(), liees = d.length ? this.cibles.filter((c) => d.includes(c.t.vers)) : [], fleches = liees.filter((c) => estChemin(c.t))
    this.reperes.designes = fleches.map((c) => c.t.vers)
    if (camera) this.reperes.image(t, camera as PerspectiveCamera, auDoigt())
    const tout = performance.now() < this.tout ? 0.2 + 0.12 * Math.sin(performance.now() / 160) : 0
    for (const c of this.cibles) {
      const on = c === this.survolee || (!fleches.length && liees.includes(c))
      // Un chemin a son rond : le sol ne s'éclaire pas en plus (Jérémie, 23/12 : « Bizarre les doubles cercles »).
      for (const l of c.lueurs) l.visible = on && !(estChemin(c.t) && l.geometry instanceof CylinderGeometry)
      const k = Math.max(c.t.vers === this.eclairee ? 0.22 : on ? 0.16 : 0, tout)
      for (const m of c.mats) m.emissive.setRGB(k, k * 0.8, k * 0.2)
    }
  }
}

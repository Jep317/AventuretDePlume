// L'intérieur de la boulangerie, en jeu (jeu annexe 1, src/gouter.ts, lot JA1) : les assiettes garnies et leurs étiquettes,
// le plateau qui se remplit, les clients qui montent au comptoir l'un après l'autre. Toutes les places viennent de la
// fiche de l'atelier (atelier/objets/boulangerie_dedans.py) ; la page prête ses gens et ce qui se touche.
import { CanvasTexture, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, Vector3, type WebGLRenderer } from 'three'
import { poser } from './etiquette'
import { GOURMANDISES, LISTE, type Gourmandise } from './gouter.textes'
import type { Boutique } from './gouter'
import type { Volants } from './objets-volants'
import type { FicheObjet } from './tableau'

/** Comment chaque gourmandise s'empile sur son assiette : x, y, z, tour, taille. */
const PILES: Record<Gourmandise, [number, number, number, number, number][]> = {
  croissant: [[-0.035, 0, -0.05, 0.15, 0.85], [0.04, 0, 0.05, -0.2, 0.85]],
  baguette: [[0, 0, -0.045, 0.12, 0.92], [0, 0, 0.02, -0.08, 0.92], [0, 0.05, -0.012, 0.03, 0.92]],
  brioche: [[-0.066, 0, -0.03, 0, 0.88], [0.066, 0, 0.0, 0.4, 0.88]],
  chou: [[-0.06, 0, 0.03, 0, 1], [0.06, 0, 0.03, 0.5, 1], [0, 0, -0.065, 1, 1]],
  sable: [[-0.07, 0, -0.03, 0.15, 0.95], [0.07, 0, -0.03, -0.15, 0.95], [0, 0, 0.05, 0, 0.95]],
  chausson: [[-0.02, 0, -0.05, 0.15, 0.95], [0.02, 0, 0.055, -0.1, 0.95]],
  tarte: [[0, 0, 0, 0, 1.35]],
}
/** Sur le plateau : tour et taille (une baguette se met de biais). */
const SUR_PLATEAU: Partial<Record<Gourmandise, [number, number]>> = { baguette: [0.6, 0.85], croissant: [0, 1], chausson: [0.25, 0.95] }

/** Le nom et le prix sur l'étiquette (deux lignes ; la gemme est dessinée : pareille sur tous les appareils). */
function etiquettePrix(renderer: WebGLRenderer, nom: string, prix: number, l: number, h: number): Mesh {
  const c = document.createElement('canvas'), g = c.getContext('2d')!
  c.width = 512
  c.height = Math.round((512 * h) / l)
  g.fillStyle = '#3B2A1A'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  let t = c.height * 0.46
  do { g.font = `bold ${t}px Andika`; t *= 0.95 } while (g.measureText(nom).width > 484)
  g.fillText(nom, 256, c.height * 0.3)
  g.font = `bold ${c.height * 0.42}px Andika`
  g.fillText(String(prix), 212, c.height * 0.76)
  const forme = (couleur: string, pts: [number, number][]) => { g.fillStyle = couleur; g.beginPath(); for (const [x, y] of pts) g.lineTo(250 + x * 4.4, c.height * 0.55 + y * 4.4); g.fill() }
  forme('#4FC3D9', [[5, 1], [19, 1], [23, 8], [12, 21], [1, 8]])
  forme('#A9E8F2', [[5, 1], [8, 8], [16, 8], [19, 1]])
  forme('#2E9DB8', [[8, 8], [16, 8], [12, 21]])
  const x = new CanvasTexture(c)
  x.colorSpace = SRGBColorSpace
  x.anisotropy = renderer.capabilities.getMaxAnisotropy()
  return new Mesh(new PlaneGeometry(l, h), new MeshStandardMaterial({ map: x, transparent: true, roughness: 0.9 }))
}

/** Garnit les assiettes et écrit les prix (une fois, quand la pièce est montée). */
export function garnir(renderer: WebGLRenderer, racine: Group, fiche: FicheObjet, neuf: (nom: string) => Group): void {
  for (const q of LISTE) {
    const a = fiche.accroches!.find((x) => x.nom === `assiette.${q}`)!, e = fiche.etiquettes!.find((x) => x.nom === `prix.${q}`)!
    for (const [x, y, z, ry, s] of PILES[q]) {
      const o = neuf(`gourmandise_${q}`)
      o.position.set(a.centre[0] + x, a.centre[1] + y, a.centre[2] + z)
      o.rotation.y = ry
      o.scale.setScalar(s)
      racine.add(o)
    }
    racine.add(poser(etiquettePrix(renderer, GOURMANDISES[q].nom, GOURMANDISES[q].prix, e.largeur, e.hauteur), e))
  }
}

export interface HoteBoutique {
  fiche: FicheObjet
  racine: Group
  neuf(nom: string): Group
  volants: Volants
  /** Attend qu'une de ces choses soit touchée dans l'image (« dedans#zone ») ; `annuler` rend null. */
  toucher(zones: string[]): { choix: Promise<string | null>; annuler(): void }
  /** Là où la gourmandise arrive : devant quelqu'un, à hauteur de poitrine. */
  devant(qui: string): Vector3
  /** Fait aller quelqu'un par ces points (x, y, z), puis le tourne. */
  marcher(qui: string, points: Vector3[], lacet: number): Promise<void>
  joie(qui: string): void
  partir(qui: string): void
  sortir(): Promise<void>
}

const ATTENTE = ['client', 'attend1', 'attend2']
export function ouvrirBoutique(h: HoteBoutique, clients: string[]): Boutique {
  const file = [...clients]
  const poses: Group[] = []
  let dessus: Gourmandise[] = []
  const place = (nom: string) => { const p = h.fiche.places![nom]; return { ou: new Vector3(p.en[0], p.y ?? 0, p.en[1]), lacet: p.lacet } }
  /** Au pied de la marche, juste derrière : on y monte et on en descend d'un seul saut. */
  const bas = place('client').ou.clone().setY(0).add(new Vector3(0, 0, -0.39))
  const rang = (k: number) => new Vector3(...h.fiche.accroches!.find((a) => a.nom === `place.${k}`)!.centre)
  const poserSur = (q: Gourmandise, k: number) => {
    const o = h.neuf(`gourmandise_${q}`), [ry, s] = SUR_PLATEAU[q] ?? [0, 1]
    o.rotation.y = ry
    o.scale.setScalar(s)
    o.position.copy(rang(k))
    h.racine.add(o)
    return o
  }
  return {
    toucher(places) {
      const zones = [...LISTE, ...Array.from({ length: places }, (_, k) => `place.${k}`)]
      const t = h.toucher(zones.map((z) => `dedans#${z}`))
      return { choix: t.choix.then((v) => { const z = v?.slice(7); return !z ? null : z.startsWith('place.') ? Number(z.slice(6)) : (z as Gourmandise) }), annuler: t.annuler }
    },
    plateau(l) {
      // Une de plus : elle saute de son assiette ; sinon (reprise, aide) tout se remet en ordre.
      const plus = l.length === dessus.length + 1 && dessus.every((q, i) => q === l[i])
      if (!plus) { for (const o of poses.splice(0)) o.removeFromParent(); l.forEach((q, k) => poses.push(poserSur(q, k))) } else {
        const q = l.at(-1)!, k = l.length - 1, o = poserSur(q, k), vers = o.position.clone()
        o.position.set(...h.fiche.accroches!.find((a) => a.nom === `assiette.${q}`)!.centre)
        poses.push(o)
        void h.volants.voler(o, vers, 0.35, 0.12)
      }
      dessus = [...l]
    },
    async donner(qui) {
      const l = poses.splice(0)
      dessus = []
      const vers = h.devant(qui)
      h.joie(qui)
      await Promise.all(l.map(async (o, i) => { await h.volants.voler(o, vers.clone().add(new Vector3((i - (l.length - 1) / 2) * 0.05, 0, 0)), 0.5 + i * 0.12, 0.2, 0.55); o.removeFromParent() }))
    },
    async suivant() {
      const servi = file.shift()
      if (!servi) return
      const porte = place('porte'), marche = place('client').ou
      const sort = h.marcher(servi, [marche, bas, new Vector3(0.1, 0, -1.7), porte.ou], Math.PI).then(() => h.partir(servi))
      if (!file.length) return sort
      await h.volants.animer(0.7, () => {})          // le servi dégage la marche avant que le suivant y monte
      await Promise.all(file.map((qui, i) => {
        const p = place(ATTENTE[i]), de = place(ATTENTE[i + 1]).ou
        return h.marcher(qui, i ? [de, p.ou] : [de, bas, p.ou], p.lacet)
      }))
    },
    async manger(q) {
      for (const o of poses.splice(0)) o.removeFromParent()
      dessus = []
      const o = poserSur(q, 0)
      await h.volants.voler(o, h.devant('plume'), 0.5, 0.2, 0.85)
      await h.volants.manger(o)
      h.joie('plume')
    },
    sortir: () => h.sortir(),
  }
}

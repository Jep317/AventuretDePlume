// Le lieu de la hutte et du barrage des castors (riviere.hutte), monté dans une page de jeu : le décor du lot PD
// (scene/hutte.decor.json, scene/hutte.json : la souche et le vieux plan), l'eau du barrage (barrage.ts), la petite
// cascade du fond, les étiquettes des fagots (venues des fiches), la nature qui vit (libellules, papillons).
// Sorti au deuxième usage (lot PF2, 21/12) : la page du décor (hutte.ts) a gardé sa copie, la page jouable du pont
// (pont.ts) monte le lieu ici, dans un groupe à part qu'elle montre quand Plume y est.
import { separerArbres } from './arbres'
import { Group, Raycaster, Vector3, type Object3D } from 'three'
import { indexOf } from '../../../src/adventure/noyau/etat'
import { AVENTURE } from '../../../src/adventure/histoire'
import { Barrage } from './barrage'
import { ajouter, animer, lire, placer, type Pose } from './decor'
import { nature } from './details'
import { Eau } from './eau'
import { hexton } from './matieres'
import { semer, touffes } from './relief'
import { plaque, poser as poserPlaque } from './etiquette'
import type { Rendu } from './rendu'
import decorHutte from '../scene/hutte.decor.json'
import sceneHutte from '../scene/hutte.json'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'

export interface MondeHutte {
  T: Tableau
  groupe: Group
  barrage: Barrage
  poses: Pose[]
  /** Les places déclarées par les berges (hutte_rive) : plume, firmin, plan. */
  places: Record<string, { en: [number, number]; lacet: number }>
  /** La hauteur du sol (les berges, la passerelle si elle est là) en (x, z). */
  sol(x: number, z: number): number
  /** Ce qui peut boucher la vue (la hutte, les arbres) : pour le masque de la page. */
  cachables: Object3D[]
  image(t: number): void
}

/** Monte le lieu. `persos` : qui l'habite (les castors), `meubles` / `objets` : ce que la page y ajoute (le poteau de la liste). */
export async function monterHutte(R: Rendu, res: Ressources, png: (c: string) => string, plus: Partial<Pick<DefTableau, 'meubles' | 'objets' | 'personnages'>>): Promise<MondeHutte> {
  const DECOR = lire(decorHutte)
  const base = sceneHutte as unknown as DefTableau
  const def = ajouter({ ...base, meubles: [...base.meubles, ...(plus.meubles ?? [])], objets: [...base.objets, ...(plus.objets ?? [])], personnages: plus.personnages ?? [] }, DECOR)
  const avant = new Set(R.monde.children)
  const T = await Tableau.monter(def, res)
  const poses = placer(T, DECOR)
  await R.habiller(T, png)
  const groupe = new Group()
  groupe.name = 'riviere.hutte'
  const barrage = new Barrage(T, R.monde)
  const cascade = new Eau([new Vector3()], { genre: 'chute', largeur: 1.1, travers: new Vector3(1, 0, 0), vitesse: 1.8, motif: 0.9 })
  const pied = new Eau([new Vector3()], { genre: 'ecume', largeur: 1.4, travers: new Vector3(1, 0, 0) })
  R.monde.add(cascade.mesh, pied.mesh)
  let niveau = NaN
  function poserCascade(): void {
    const n = barrage.niveauLac
    if (n === niveau) return
    niveau = n
    cascade.poser([new Vector3(1.4, 2.45, -19.2), new Vector3(1.4, 2.4, -18.75), new Vector3(1.4, 1.2, -18.45), new Vector3(1.4, n, -18.2)])
    pied.poser([new Vector3(1.4, n + 0.01, -18.3), new Vector3(1.4, n + 0.01, -17.0)])
  }
  // Tout ce qui vient d'être ajouté au monde va dans le groupe du lieu.
  for (const o of [...R.monde.children]) if (!avant.has(o)) groupe.add(o)
  R.monde.add(groupe)

  // Les étiquettes des fagots : le bois (« saule-1 » → « saule »), en imprimerie, comme le dit le défi.
  const fagots = indexOf(AVENTURE).defis.get('liste-des-fagots')!.attendu as { parmi: string[] }
  const bois = [...new Set(fagots.parmi.map((id) => id.replace(/-\d+$/, '')))]
  for (const id of fagots.parmi) {
    const o = T.meubles.get(`fagot.${id}`)
    const e = o?.fiche.etiquettes?.find((x) => x.nom === 'nom')
    if (o && e) o.racine.add(poserPlaque(plaque(R.renderer, id.replace(/-\d+$/, ''), 'Andika', e.largeur, e.hauteur, '#2A1E14', null, 1, undefined, bois), e))
  }

  const rive = [...T.meubles.values()].find((o) => o.fiche.id === 'hutte_rive')!
  const passerelle = T.meubles.get('passerelle')!
  const ray = new Raycaster()
  const bas = new Vector3(0, -1, 0)
  function sol(x: number, z: number): number {
    ray.set(new Vector3(x, 6, z), bas)
    const cibles: Object3D[] = [rive.racine, ...(passerelle.racine.visible ? [passerelle.racine] : [])]
    return ray.intersectObjects(cibles, true)[0]?.point.y ?? 0
  }
  groupe.add(solDetaille())
  separerArbres(groupe)          // tout est planté : aucun arbre dans un autre
  const CACHE = new Set(['hutte', 'hutte_saule', 'hutte_sapin', 'hutte_bouleau'])
  const cachables = [...T.meubles.values()].filter((o: Objet) => CACHE.has(o.fiche.id)).map((o) => o.racine)

  function image(t: number): void {
    poserCascade()
    animer(poses, t)
    for (const [i, p] of poses.entries()) {
      const id = p.d.id ?? '', o = p.o, [x, z] = p.d.en, ph = i * 1.37
      if (id.startsWith('libellule.')) {
        const eau = z < -2.6 ? barrage.niveauLac : barrage.niveauAval
        const u = t * 0.5 + ph, a = (Math.floor(u) + Math.min(1, (u % 1) * 2.5)) * 1.9
        o.position.set(x + Math.cos(a) * 0.9, eau + (p.d.y ?? 0.3) + Math.sin(t * 3.1 + ph) * 0.03, z + Math.sin(a * 1.3) * 0.7)
        o.racine.rotation.set(0, -a - Math.PI / 2, 0)
        o.racine.scale.set(1, 1, 0.35 + 0.65 * Math.abs(Math.sin(t * 40 + ph)))
      } else if (id.startsWith('papillon.')) {
        const a = t * 0.7 + ph
        o.position.set(x + Math.cos(a) * 0.5, (p.d.y ?? 0.6) + Math.sin(t * 2.3 + ph) * 0.12, z + Math.sin(a * 1.3) * 0.4)
        o.racine.rotation.set(0, -a - Math.PI / 2, 0)
        o.racine.scale.set(1, 1, 0.25 + 0.75 * Math.abs(Math.sin(t * 14 + ph)))
      }
    }
    barrage.couler(t)
    cascade.couler(t)
    pied.couler(t)
  }
  return { T, groupe, barrage, poses, places: rive.fiche.places as MondeHutte['places'], sol, cachables, image }
}

// Les petits détails du sol (charte des matières, README § 9, lot H du 22/12 : « oui, partout ») : comme aux grottes, au
// pont et au village. Touffes et fleurettes sur les deux rives ; amas de cailloux, arbustes et jeunes arbres seulement
// loin de là où l'on joue (rive ouest de x -6 à -3, z -3 à 3,5 : fagots, souche, Plume) et hors du premier plan de la
// vue large. Hauteur : celle des berges et des bosses fabriquées (atelier/objets/_hutte.py, `hauteur`, recopiée ici).
const RIV = 2.6, BZ = -2.6, LAC_X = 6.0, EST = 0.4
const BOSSES: [number, number, number, number, number, number][] = [
  [-10.5, -0.6, -1.0, 4.6, 2.4, 5.5], [-12.0, -1.0, -10.0, 5.5, 3.6, 5.0], [-9.5, -0.5, 7.5, 3.8, 1.8, 4.0],
  [-15.5, -1.5, 2.5, 6.0, 4.5, 7.0], [-7.2, -0.4, -6.5, 2.4, 1.1, 2.6],
  [8.6, -0.7, 0.5, 4.2, 1.9, 4.0], [11.5, -1.2, 6.5, 5.0, 3.0, 4.5], [12.5, -1.0, -6.0, 5.0, 3.2, 5.5],
  [6.8, -0.3, 6.8, 2.2, 0.8, 2.2], [-6.5, -1.0, -15.0, 5.0, 3.4, 4.0], [9.5, -1.0, -14.5, 5.0, 3.8, 4.5],
]
function hauteurHutte(x: number, z: number): number {
  let h = (x > RIV + 0.5 && z > BZ) || x > LAC_X + 0.5 ? EST : 0
  for (const [cx, cy, cz, rx, ry, rz] of BOSSES) {
    const d = 1 - ((x - cx) / rx) ** 2 - ((z - cz) / rz) ** 2
    if (d > 0) h = Math.max(h, cy + ry * Math.sqrt(d))
  }
  return h - 0.02
}
export function solDetaille(): Group {
  // sur la terre ferme, loin du bord de l'eau (les talus descendent de 0,8 m environ)
  const ferme = (x: number, z: number) => x < -RIV - 1.0 || (z > BZ && x > RIV + 1.4) || (z <= BZ && x > LAC_X + 1.4)
  const jeu = (x: number, z: number) => x > -6.2 && x < -2.8 && z > -3.2 && z < 3.8
  const devant = (x: number, z: number) => z > 5 && x > -7 && x < 2      // le premier plan de la vue large
  const libre = (x: number, z: number) => ferme(x, z) && !jeu(x, z)
  const loin = (x: number, z: number) => libre(x, z) && !devant(x, z) && (Math.abs(x) > 6.5 || z < -6)
  const T = (l: [number, number][], f: (i: number) => number): [number, number, number][] => l.map(([x, z], i) => [x, z, f(i)])
  const g = new Group()
  g.name = 'sol-details'
  g.add(touffes([...T(semer(3200, -26, 22, -26, 13, libre, 71), (i) => 0.7 + (i % 5) * 0.14),
    // un peu d'herbe aussi là où l'on joue, au pied de la souche et du tas, basse
    ...T(semer(90, -6.2, -3.0, -3.2, 3.8, (x, z) => ferme(x, z) && Math.hypot(x + 3.6, z - 0.6) > 0.9 && Math.hypot(x + 4.6, z + 1) > 0.7, 72), (i) => 0.4 + (i % 3) * 0.08)],
  hauteurHutte, [hexton('herbe', 1.9), hexton('herbe', 2.4), hexton('herbe', 1.6), hexton('herbe', 2.7)]))
  g.add(nature({
    fleurettes: T(semer(160, -26, 22, -26, 13, libre, 73), (i) => 0.8 + (i % 4) * 0.15),
    amas: T(semer(28, -26, 22, -26, 13, loin, 74), (i) => 0.3 + (i % 4) * 0.1),
    arbustes: T(semer(34, -26, 22, -26, 13, loin, 75), (i) => 0.55 + (i % 5) * 0.12),
    arbrisseaux: T(semer(10, -26, 22, -26, 13, (x, z) => loin(x, z) && (Math.abs(x) > 9 || z < -10), 76), (i) => 0.7 + (i % 3) * 0.15),
    bois: T(semer(8, -26, 22, -26, 13, (x, z) => loin(x, z) && hauteurHutte(x, z) < 0.6, 77), (i) => 0.6 + (i % 3) * 0.1),
  }, hauteurHutte))
  return g
}

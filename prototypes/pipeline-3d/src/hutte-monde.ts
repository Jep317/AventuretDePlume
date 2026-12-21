// Le lieu de la hutte et du barrage des castors (riviere.hutte), monté dans une page de jeu : le décor du lot PD
// (scene/hutte.decor.json, scene/hutte.json : la souche et le vieux plan), l'eau du barrage (barrage.ts), la petite
// cascade du fond, les étiquettes des fagots (venues des fiches), la nature qui vit (libellules, papillons).
// Sorti au deuxième usage (lot PF2, 21/12) : la page du décor (hutte.ts) a gardé sa copie, la page jouable du pont
// (pont.ts) monte le lieu ici, dans un groupe à part qu'elle montre quand Plume y est.
import { Group, Raycaster, Vector3, type Object3D } from 'three'
import { indexOf } from '../../../src/adventure/noyau/etat'
import { AVENTURE } from '../../../src/adventure/histoire'
import { Barrage } from './barrage'
import { ajouter, animer, lire, placer, type Pose } from './decor'
import { Eau } from './eau'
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
  for (const id of fagots.parmi) {
    const o = T.meubles.get(`fagot.${id}`)
    const e = o?.fiche.etiquettes?.find((x) => x.nom === 'nom')
    if (o && e) o.racine.add(poserPlaque(plaque(R.renderer, id.replace(/-\d+$/, ''), 'Andika', e.largeur, e.hauteur, '#2A1E14', null), e))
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

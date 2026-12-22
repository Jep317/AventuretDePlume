// La tenue choisie au vestiaire du jeu, portée en 3D dans l'aventure.
//
// Le jeu garde ce qui est équipé dans sa sauvegarde (localStorage `plume.save` : `companion`, `equipped`, `outfits` ;
// clés « objet:couleur »). L'aventure est servie à côté du jeu, donc lit la même : chaque page, en s'ouvrant, met à
// la mascotte ce qu'elle porte (src/rendu.ts, `habiller`). Rien n'est écrit dans la sauvegarde.
// Les modèles sont à côté des pages (vestiaire/<mascotte>/, outils/vestiaire.ts) : une page ne charge que ce qui est
// porté. Un objet pas encore fait en 3D, ou un fichier absent, est laissé de côté sans bruit : l'aventure se joue sans.
import { MeshStandardMaterial, type Texture } from 'three'
import { COMPAGNONS, MASCOTTES, ROLE, sauvegardeDuJeu } from './heros'
import { Piece, type FichePiece, type Personnage } from './personnage'

/** Les objets portés par cette mascotte. `#tenue=beanie:rouge,boots:jaune` les donne à la place (essais, robots) ; `#tenue=` : rien. */
export function tenueDe(perso: string): string[] {
  const qui = COMPAGNONS[perso]
  if (!qui) return []
  const essai = new URLSearchParams(location.hash.slice(1)).get('tenue')
  if (essai !== null) return essai.split(',').filter(Boolean)
  const s = sauvegardeDuJeu()
  const t = (s.companion ?? 'owl') === qui ? s.equipped : s.outfits?.[qui]
  return Array.isArray(t) ? t.filter((k): k is string => typeof k === 'string') : []
}

/** Ce qui existe en 3D pour une mascotte : objet → son nom, son emplacement, ses couleurs (la première : celle de départ). */
export type Rayon = Record<string, { nom: string; emplacement: string; couleurs: string[]; de?: string }>
/** Les mascottes qui ont des objets retaillés pour elles (outils/vestiaire.ts <dossier> <mascotte>). */
const RETAILLES = new Set(['caramel'])
const rayons = new Map<string, Promise<Rayon>>()
/**
 * Une mascotte se sert au rayon de Plume (même gabarit, src/heros.ts) ; ce qui ne lui va pas est retaillé pour elle dans
 * `vestiaire/<mascotte>/` et passe devant (`de` dit d'où vient l'objet) : les chaussures de Caramel, qui a de grands pieds.
 */
export function rayon(perso: string): Promise<Rayon> {
  const lire = async (de: string): Promise<Rayon> => {
    const r = await fetch(`vestiaire/${de}/index.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})) as Rayon
    return Object.fromEntries(Object.entries(r).map(([id, o]) => [id, { ...o, de }]))
  }
  if (!rayons.has(perso)) rayons.set(perso, perso in MASCOTTES
    ? Promise.all([lire(ROLE), RETAILLES.has(perso) ? lire(perso) : {}]).then(([p, a]) => ({ ...p, ...a }))
    : lire(perso))
  return rayons.get(perso)!
}

/** Met ces objets à la mascotte et ôte ceux du vestiaire qui n'y sont plus (les pièces de l'histoire ne sont pas touchées). */
export async function mettreTenue(b: Personnage, cles: string[], image: (url: string) => Promise<Texture>): Promise<void> {
  const perso = b.fiche.id
  if (!cles.length && !rayons.has(perso)) return
  const tout = await rayon(perso)
  const voulus = new Map(cles.map((k) => k.split(':') as [string, string]).filter(([id]) => tout[id]))
  for (const id of [...b.pieces.keys()]) if (tout[id] && !voulus.has(id)) b.retirer(id)
  await Promise.all([...voulus].map(async ([id, couleur]) => {
    try {
      const base = `vestiaire/${tout[id].de}/${id}`
      const c = tout[id].couleurs.includes(couleur) ? couleur : tout[id].couleurs[0]
      const map = await image(`${base}.${c}.webp`)
      if (!b.pieces.has(id)) {
        if (b.rangees.has(id)) b.remettre(id)
        else {
          const [glb, fiche] = await Promise.all([fetch(`${base}.glb`).then((r) => r.arrayBuffer()), fetch(`${base}.json`).then((r) => r.json() as Promise<FichePiece>)])
          b.porter(await Piece.lire(glb, fiche))
        }
      }
      const peau = b.pieces.get(id)!.peau
      peau.material = new MeshStandardMaterial({ map, roughness: 0.8 })
      peau.castShadow = peau.receiveShadow = true
    } catch (e) { console.warn(`vestiaire : « ${id} » n'a pas pu être mis`, e) }
  }))
}

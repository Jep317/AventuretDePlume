// La vie de la place (lot H, demande de Jérémie du 21/12 : « vivante comme dans Adibou ») : moineaux qui picorent et
// s'envolent quand on les touche, chat roux qui dort et fait sa toilette, papillons, girouette, eau de la fontaine.
// Pour la tournée jouable (tournee.ts), qui ne l'avait jamais reprise de la page d'essai village.ts (Jérémie, 21/12
// 23 h 35 : « les oiseaux ne bougent plus et ne s'envolent plus au clic »). Les farces de l'aire de jeux sont dans les
// farces communes (src/farces.ts, lot F0) ; village.ts garde sa copie tant que la réunion ne l'a pas branchée ici. Juste pour le plaisir : la page n'appelle `toucher` que si le doigt n'a rien trouvé du jeu,
// rien ne brille au repos, et à la souris ce qu'on survole s'éclaire un peu (règle du 21/12, 13 h 55).
// Même façon de faire que les farces du grenier : « depuis quand on l'a touché » → une pose.
import { Box3, MeshBasicMaterial, MeshStandardMaterial, Vector3, type Mesh, type Raycaster } from 'three'
import type { Pose } from './decor'

export interface VieDuVillage {
  /** Ce que le doigt touche (la plus petite chose gagne) : la bête ou la farce part, et on rend son nom ; sinon null.
   *  `exact` : seulement si le doigt est sur la bête elle-même (pas sa boîte) ; la page l'essaie AVANT le jeu, pour
   *  que le chat couché sur le banc se touche sans se tromper (Jérémie, 21/12), puis sans `exact` après le jeu. */
  toucher(rayon: Raycaster, exact?: boolean): string | null
  /** À la souris : ce qu'on survole s'éclaire légèrement (rend vrai si quelque chose est sous le curseur). */
  survoler(rayon: Raycaster | null, exact?: boolean): boolean
  /** Fait partir une bête ou une farce par son nom (pour le robot et les pages d'essai). */
  jouer(nom: string, a?: number): void
  /** Ce qui se touche ici, et son milieu dans le monde (pour le robot). */
  noms: string[]
  milieu(nom: string): Vector3
  /** Ce qui a été touché (pour le robot). */
  jouees(): string[]
  /** L'horloge de la page (s). */
  image(t: number): void
}

/** Ce qui se touche pour le plaisir (les morceaux d'une chose portent son nom, suivi d'un point). */
const TOUCHABLE = /^(moineau\.\d+|chat|girouette)$/
const TOILETTE = 7          // secondes : se redresser, faire sa toilette, se recoucher
const lisse = (x: number) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u) }

/** Le temps qu'il fait (src/meteo.ts), si la page en a un : la girouette se met dans le vent,
 *  les papillons s'abritent la nuit et sous la pluie. */
export interface TempsVie { souffle: number; cap: number; actuel: { vent: number; nuit: number; pluie: number } }

export function monterVie(poses: Pose[], meteo?: TempsVie): VieDuVillage {
  const depuis = new Map<string, number>()
  let horloge = 0
  const parId = new Map(poses.filter((p) => p.d.id).map((p) => [p.d.id!, p]))
  const noms = [...parId.keys()].filter((id) => TOUCHABLE.test(id))
  /** Une chose et ses morceaux (chat → chat, chat.tete, chat.pattes, chat.queue). */
  const morceaux = (nom: string) => poses.filter((p) => p.d.id === nom || p.d.id?.startsWith(nom + '.'))
  const boite = (nom: string) => {
    const b = new Box3()
    for (const p of morceaux(nom)) b.union(new Box3().setFromObject(p.o.racine))
    // Un moineau est tout petit : sa prise est un peu plus large que lui (au doigt, sur un téléphone).
    return b.expandByScalar(nom.startsWith('moineau') ? 0.12 : 0.02)
  }
  const mats = new Map<string, MeshStandardMaterial[]>()
  for (const nom of noms) {
    const l: MeshStandardMaterial[] = []
    for (const p of morceaux(nom)) p.o.racine.traverse((m) => { const x = (m as Mesh).material as MeshStandardMaterial | undefined; if (x && 'emissive' in x) l.push(x) })
    mats.set(nom, l)
  }
  let survolee: string | null = null

  /** Un moineau en vol ne se touche pas (il s'envole déjà) : il ne prend pas le toucher destiné au chat derrière lui. */
  const enVol = (nom: string) => nom.startsWith('moineau') && k(nom.split('.').slice(0, 2).join('.')) < 3.2
  const sous = (rayon: Raycaster, exact = false): string | null => {
    if (exact) {
      // Sur la bête elle-même : la plus proche du doigt.
      let pres: { d: number; nom: string } | null = null
      for (const nom of noms) {
        if (!parId.get(nom)!.o.racine.visible || enVol(nom)) continue
        // Un moineau est trop petit pour un doigt sur un téléphone : sa boîte élargie compte comme lui.
        const pt = nom.startsWith('moineau') ? rayon.ray.intersectBox(boite(nom), new Vector3()) : null
        const d = pt ? rayon.ray.origin.distanceTo(pt) : rayon.intersectObjects(morceaux(nom).map((p) => p.o.racine), true)[0]?.distance
        if (d !== undefined && (!pres || d < pres.d)) pres = { d, nom }
      }
      if (!pres) return null
      // Rien devant elle (le doigt sur la boîte d'Hector ne touche pas le bac à sable derrière sa maison).
      const devant = rayon.intersectObjects(poses.filter((p) => p.o.racine.visible && !enVol(p.d.id ?? '')).map((p) => p.o.racine), true)[0]
      return devant && devant.distance < pres.d - (pres.nom.startsWith('moineau') ? 0.3 : 0.03) ? null : pres.nom
    }
    let mieux: { v: number; nom: string } | null = null
    const devant = rayon.intersectObjects(poses.filter((p) => p.o.racine.visible && !TOUCHABLE.test((p.d.id ?? '').split('.').slice(0, (p.d.id ?? '').startsWith('moineau') ? 2 : 1).join('.'))).map((p) => p.o.racine), true)[0]
    const ici = new Vector3()
    for (const nom of noms) {
      if (!parId.get(nom)!.o.racine.visible || enVol(nom)) continue
      const b = boite(nom)
      // Sa boîte, si rien du décor n'est franchement devant (un mur, une maison).
      if (!rayon.ray.intersectBox(b, ici)) continue
      if (devant && devant.distance < rayon.ray.origin.distanceTo(ici) - 0.3) continue
      const s = b.getSize(new Vector3()), v = s.x * s.y * s.z
      if (!mieux || v < mieux.v) mieux = { v, nom }
    }
    return mieux?.nom ?? null
  }
  const k = (nom: string) => { const d = depuis.get(nom); return d === undefined ? 99 : horloge - d }
  /** `a` : l'instant du départ (par défaut, maintenant). */
  function jouer(nom: string, a = horloge): void {
    if (nom === 'chat' && k('chat') < TOILETTE && a === horloge) return
    if (nom.startsWith('moineau')) {
      // Un moineau qu'on touche fait s'envoler toute la bande (chacun un peu après l'autre).
      for (const id of noms) if (id.startsWith('moineau') && (k(id) > 3.2 || a !== horloge)) depuis.set(id, a + (a === horloge ? Math.random() * 0.2 : 0))
      return
    }
    depuis.set(nom, a)
  }

  function image(t: number): void {
    horloge = t
    for (const p of poses) {
      const id = p.d.id ?? '', o = p.o, [x, z] = p.d.en, ph = p.phase
      if (/^moineau\.\d+\.[gd]$/.test(id)) {
        // Les ailes : repliées le long du dos au sol, ouvertes et battantes en vol (celle de droite tournée d'un demi-tour).
        const kk = Math.max(0, k(id.slice(0, -2)))
        const vol = kk < 3.2 ? Math.min(1, kk / 0.15, (3.2 - kk) / 0.2) : 0
        const s = id.endsWith('.g') ? 1 : -1
        o.racine.rotation.set(0, (s > 0 ? 0 : Math.PI) - s * 1.4 * (1 - vol), 0)
        o.racine.rotateX(-vol * (0.25 + 0.75 * Math.sin(t * 26)))
      } else if (/^moineau\.\d+$/.test(id)) {
        const kk = k(id)
        if (kk >= 0 && kk < 3.2) {
          // Il s'envole en arc, fait un tour au-dessus de la place, et revient se poser.
          const a = Math.min(1, kk / 3.2), h = Math.sin(a * Math.PI) * 2.2, r = Math.sin(a * Math.PI) * 1.6
          o.position.set(x + Math.sin(a * Math.PI * 2 + ph) * r, p.y + h, z + Math.cos(a * Math.PI * 2 + ph) * r * 0.6 - r * 0.4)
          o.racine.rotation.set(0, (p.d.lacet ?? 0) + a * Math.PI * 2, 0)
          o.racine.scale.set(1, 1 + 0.3 * Math.sin(t * 40), 1)
        } else {
          // Au sol : petits sauts et coups de bec, chacun à son rythme.
          const s = (t * 0.9 + ph) % 3
          const saut = s > 2.4 ? Math.sin(((s - 2.4) / 0.6) * Math.PI) * 0.05 : 0
          const bec = s < 1.6 ? Math.max(0, Math.sin(s * 9)) * 0.55 : 0
          o.position.set(x + Math.floor((t * 0.9 + ph) / 3) % 2 * 0.06, p.y + saut, z)
          o.racine.rotation.set(0, (p.d.lacet ?? 0) + Math.floor((t * 0.9 + ph) / 3) * 0.9, -bec)
          o.racine.scale.set(1, 1, 1)
        }
      } else if (id === 'chat' || id === 'chat.tete' || id === 'chat.pattes') {
        // Le chat dort (il respire, la tête posée) ; touché : il se redresse assis, fait sa toilette, se recouche.
        const kk = k('chat')
        const assis = kk < 1 ? lisse(kk) : kk < TOILETTE - 1.2 ? 1 : kk < TOILETTE ? 1 - lisse((kk - (TOILETTE - 1.2)) / 1.2) : 0
        const leche = kk > 1.2 && kk < TOILETTE - 1.4 ? 1 : 0
        if (id === 'chat') {
          o.racine.rotation.z = 0.55 * assis
          o.racine.scale.y = o.racine.scale.x * (1 + 0.025 * Math.sin(t * 1.6) * (1 - assis))
        } else if (id === 'chat.pattes') {
          // Assis, les pattes avant descendent droit jusqu'à l'assise (de l'épaule levée : 0,23 m plus bas).
          const droit = -Math.PI / 2 + 0.08 - 0.55 + 0.12
          o.racine.rotation.set(0, 0, droit * assis)
          o.racine.scale.set(1 + 1.15 * assis, 1, 1)
        } else {
          // La tête reste droite quand il s'assoit ; elle dort penchée, ou lèche le poitrail à petits coups.
          const coup = Math.max(0, Math.sin((kk - 1.2) * 9))
          o.racine.rotation.set(0.25 * leche * Math.sin((kk - 1.2) * 1.3), 0, -0.55 * assis - 0.18 * (1 - assis) + leche * (-0.55 - 0.25 * coup) + 0.03 * Math.sin(t * 1.6) * (1 - assis))
        }
      } else if (id === 'chat.queue') {
        o.racine.rotation.set(0, 0.35 * Math.sin(t * 1.3) + 0.15 * Math.sin(t * 3.1), 0)
      } else if (/^papillon\.\d+$/.test(id)) {
        const a = t * 0.8 + ph
        o.position.set(x + Math.cos(a) * 0.45, (p.d.y ?? 0.5) + Math.sin(t * 2.3 + ph) * 0.12, z + Math.sin(a * 1.3) * 0.35)
        o.racine.rotation.set(0, -a - Math.PI / 2, 0)
        o.racine.scale.set(1, 1, 0.25 + 0.75 * Math.abs(Math.sin(t * 14 + ph)))
        if (meteo) o.racine.visible = meteo.actuel.nuit < 0.5 && meteo.actuel.pluie < 0.3          // la nuit, sous la pluie : à l'abri
      } else if (id === 'jets') {
        // Les filets : translucides, ils miroitent (l'eau qui coule).
        o.racine.traverse((m) => { const x = (m as Mesh).material as MeshBasicMaterial | undefined; if (x) { x.transparent = true; x.depthWrite = false; x.opacity = 0.55 + 0.12 * Math.sin(t * 13) } })
        o.racine.scale.set(1, 1 + 0.015 * Math.sin(t * 9), 1)
      } else if (id === 'eau') {
        // L'eau de la fontaine : la nappe frémit (reflets qui glissent), monte et descend à peine.
        o.racine.rotation.y = 0.18 * Math.sin(t * 0.7) + 0.06 * Math.sin(t * 2.3)
        o.position.y = p.y + 0.004 * Math.sin(t * 2.1)
      } else if (id.startsWith('rond.')) {
        // Un rond s'élargit là où tombe un filet, puis s'efface, et recommence.
        const kk = ((t + ph * 0.37) % 1.6) / 1.6
        o.racine.scale.set(0.4 + 1.4 * kk, 1, 0.4 + 1.4 * kk)
        o.racine.traverse((m) => { const x = (m as Mesh).material as MeshBasicMaterial | undefined; if (x) { x.transparent = true; x.opacity = 0.85 * (1 - kk) } })
      } else if (id === 'girouette') {
        const kk = Math.min(9, k(id))
        // Par vent fort, elle se tourne dans le vent et tremble (src/meteo.ts : cap, souffle).
        const w = meteo ? Math.min(1, meteo.actuel.vent * 1.5) : 0, calme = 0.6 * Math.sin(t * 0.21) + 0.25 * Math.sin(t * 0.67 + 1)
        o.racine.rotation.y = (1 - w) * calme + (meteo ? w * (-meteo.cap + 0.25 * meteo.souffle * Math.sin(t * 5.3)) : 0) + (kk < 2 ? (1 - Math.cos((kk / 2) * Math.PI)) * Math.PI : 0)
      }
    }
    // Le survol : un léger éclairage, sans pulser.
    for (const [nom, l] of mats) { const on = nom === survolee ? 0.16 : 0; for (const m of l) m.emissive.setRGB(on, on * 0.8, on * 0.2) }
  }

  return {
    noms,
    milieu: (nom) => boite(nom).getCenter(new Vector3()),
    jouees: () => [...depuis.keys()],
    toucher(rayon, exact) { const n = sous(rayon, exact); if (n) jouer(n); return n },
    survoler(rayon, exact) { survolee = rayon ? sous(rayon, exact) : null; return !!survolee },
    jouer,
    image,
  }
}

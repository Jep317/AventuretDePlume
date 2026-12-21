// Le grenier du moulin (lot T1 du pont en trois voies, 21/12) : ce que la page pose autour du décor de l'atelier
// (scene/grenier.decor.json) : la lumière du jour qui entre par la lucarne, la pénombre du reste, et la lueur de
// l'encre brillante de l'enveloppe violette (src/lueur.ts, commune avec la lucarne vue de dehors). Le puzzle lui-même
// (porter un morceau, le poser dans sa case, issue douce) est le travail de la page de jeu (lot J1) : src/porter.ts,
// src/poser.ts (Emplacements du cadre : prises « place.1 » à « place.6 ») et src/lire.ts (étiquettes « bord.g »,
// « bord.d » des morceaux, « g.k » et « d.k » du cadre).
import { Color, DirectionalLight, PointLight, type Group, type Object3D } from 'three'
import { Lueur } from './lueur'
import type { Rendu } from './rendu'
import type { Objet } from './tableau'

export interface MondeGrenier {
  /** La lueur de l'encre brillante (on l'éteint quand l'enveloppe est ouverte et vidée, si la page le veut). */
  lueur: Lueur
  image(t: number, dt?: number): void
}

/** Ce qu'il faut faire des lumières communes pour la pénombre du grenier : × 0,35 au soleil, × 0,6 au reste. */
export const PENOMBRE = { directionnelle: 0.35, autre: 0.6, fond: '#2E241C' }

/** Monte la lumière et la lueur du grenier (`M` : un meuble du décor par son id). `dans` : le groupe du lieu, quand le
 *  grenier est un lieu parmi d'autres d'une page de jeu (lot J1) : ses lumières y vont, et la page assombrit elle-même les
 *  lumières communes quand on y entre (PENOMBRE) ; sans lui (page du décor), on les assombrit ici une fois pour toutes. */
export function monterGrenier(R: Rendu, M: (id: string) => Objet | undefined, dans?: Group): MondeGrenier {
  if (!dans) {
    R.monde.background = new Color(PENOMBRE.fond)
    // Les lumières du rendu commun sont celles d'une pièce éclairée : ici, la pénombre d'un grenier, plus chaude.
    R.monde.traverse((o) => {
      const l = o as Object3D & { isLight?: boolean; intensity: number; isDirectionalLight?: boolean }
      if (l.isLight) l.intensity *= l.isDirectionalLight ? PENOMBRE.directionnelle : PENOMBRE.autre
    })
  }
  const ou = dans ?? R.monde
  // Le jour entre par la lucarne (pan gauche, -x) et tombe en biais sur la table.
  const jour = new DirectionalLight('#FFE9C2', 2.2)
  jour.position.set(-3.2, 2.2, -0.6)
  jour.target.position.set(0.2, 0, -0.2)
  jour.castShadow = true
  Object.assign(jour.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.5, far: 8 })
  jour.shadow.mapSize.set(1024, 1024)
  ou.add(jour, jour.target)
  // Un peu de lumière chaude au fond, pour qu'on voie la charpente et l'œil-de-bœuf.
  const fond = new PointLight('#FFD9A0', 0.8, 4.5, 2)
  fond.position.set(0.2, 1.3, -1.6)
  ou.add(fond)
  const lueur = new Lueur('#C08CFF', 0.16, 0.9)
  const env = M('enveloppe')
  const a = env?.fiche.accroches?.find((x) => x.nom === 'lueur')
  if (env && a) { lueur.o.position.set(...a.centre); env.racine.add(lueur.o) }
  return {
    lueur,
    image(t: number, dt = 1 / 60) { lueur.battre(t, dt) },
  }
}

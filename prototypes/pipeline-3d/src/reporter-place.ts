// La gazette de Margot sur la place (jeu annexe 5, lot JA9) : ce qui se voit en 3D. Une casserole sur chaque tête, et la une
// du dernier journal au panneau. Rien ici ne connaît le moteur.
import { CanvasTexture, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, TorusGeometry, type WebGLRenderer } from 'three'
import { insecable, poser } from './etiquette'
import type { Personnage } from './personnage'
import type { Objet } from './tableau'
import { accrocher, dessusDeTete } from './trouves-objets'

/** Margot, perchée ; Plume devant elle (tournee.ts) ; les trois du lendemain, et la vue (repère de la place). */
export const VENUS: Record<string, [x: number, z: number, lacet: number]> = { rosalie: [1.3, 0.1, -0.35], hector: [2.15, 0.75, -0.55], lucie: [-1.6, 0.6, 0.5] }
export const VUE_LENDEMAIN = [0.35, 1.3, 4.7, 0.32, 0.6, 0, 40], VUE_MARGOT = [-0.1, 0.95, 2.6, 0.0, 0.5, -0.1, 40]
/** La une, de près (l'arbre la cache de la place). */
export const VUE_UNE = [-4.05, 1.32, -2.45, -5.4, 1.12, -3.65]

const COULEURS = ['#B9C0C6', '#C0603A', '#4F7F93']
/** Une casserole retournée, faite pour la tête de `p` ; rend de quoi l'ôter. */
export function coiffer(p: Personnage, rang: number): () => void {
  const { centre, rayons } = p.fiche.ancres.tete as { centre: number[]; rayons: number[] }, r = Math.max(rayons[0], rayons[2]) * 0.86, h = r * 1.2
  const m = new MeshStandardMaterial({ color: COULEURS[rang % COULEURS.length], roughness: 0.35, metalness: 0.35, side: DoubleSide }), bois = new MeshStandardMaterial({ color: '#5A3A24', roughness: 0.8 })
  const g = new Group(), corps = new Mesh(new CylinderGeometry(r * 0.94, r, h, 32, 1, true), m), fond = new Mesh(new CylinderGeometry(r * 0.94, r * 0.94, 0.006, 32), m), bord = new Mesh(new TorusGeometry(r, 0.006, 8, 36), m), manche = new Mesh(new CylinderGeometry(0.013, 0.016, r * 1.5, 12), bois)
  fond.position.y = h / 2
  bord.position.y = -h / 2
  bord.rotation.x = Math.PI / 2
  manche.rotation.z = Math.PI / 2
  manche.position.set(r * 1.7, -h * 0.2, 0)
  g.add(corps, fond, bord, manche)
  for (const o of g.children) o.castShadow = true
  g.rotation.set(-0.08, 0.5 + rang * 0.5, 0.1)
  // Elle descend jusqu'au front : son fond touche le dessus de la tête, sans cacher les yeux.
  const haut = dessusDeTete(p, centre[0], centre[2])
  accrocher(p, 'head', g, [centre[0], haut - h / 2 + 0.012, centre[2] - r * 0.12])
  g.name = 'casserole'
  return () => g.removeFromParent()
}

/** La une, peinte sur la place « affiche » du panneau : le nom du journal, l'image, le titre. */
export async function uneAuPanneau(renderer: WebGLRenderer, panneau: Objet, image: string, titre: string): Promise<Mesh> {
  const e = panneau.fiche.etiquettes!.find((x) => x.nom === 'affiche')!, c = document.createElement('canvas'), L = 768, H = Math.round((L * e.hauteur) / e.largeur)
  c.width = L
  c.height = H
  const g = c.getContext('2d')!, img = new Image()
  img.crossOrigin = 'anonymous'   // sur le lien, les images viennent d'une autre adresse : sinon la une sort noire
  img.src = image
  await Promise.all([img.decode(), document.fonts.load("60px 'Andika'")])
  g.fillStyle = '#FFFDF6'
  g.fillRect(0, 0, L, H)
  g.fillStyle = '#2B2B33'
  g.textAlign = 'center'
  g.font = "bold 66px 'Andika'"
  g.fillText('La gazette de Margot', L / 2, 88, L - 40)
  g.fillRect(28, 112, L - 56, 6)
  g.fillRect(28, 124, L - 56, 2)
  g.drawImage(img, 34, 146, L - 68, (L - 68) * 0.75)
  g.font = "62px 'Andika'"
  const lignes: string[] = []
  for (const mot of insecable(titre).split(' ')) { const avant = lignes.at(-1); if (avant !== undefined && g.measureText(`${avant} ${mot}`).width < L - 60) lignes[lignes.length - 1] = `${avant} ${mot}`; else lignes.push(mot) }
  const y0 = 146 + (L - 68) * 0.75
  lignes.forEach((l, i) => g.fillText(l, L / 2, y0 + 80 + i * 78, L - 40))
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = renderer.capabilities.getMaxAnisotropy()
  return poser(new Mesh(new PlaneGeometry(e.largeur, e.hauteur), new MeshStandardMaterial({ map: t, roughness: 0.9 })), e)
}

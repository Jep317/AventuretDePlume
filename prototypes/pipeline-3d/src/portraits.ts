// L'outil des portraits (lot TP, 21/12) : la tête de chaque personnage, de face, souriante, sur un fond clair, en une
// image carrée. Né pour les portraits-pions du quartier général (le grand plan de la nuit de tempête) ; resservira
// partout où l'on montre un personnage en petit (courrier, album). Le jeu ne charge que l'image, pas le modèle.
// outils/portraits.cjs ouvre cette page et écrit modele/portraits/<nom>.png. Rien ici ne connaît l'histoire.
import { Box3, Color, PerspectiveCamera, Vector3 } from 'three'
import { octets, rendu } from './rendu'
import { Tableau, type Ressources } from './tableau'

// Les personnages dont on fait le portrait (le nom du modèle). On en ajoute un ici quand il devient un aide.
const GLB = import.meta.glob('../modele/{ondine,perle,capitaine,rosalie,hector,augustin,lola,firmin,brindille,noisette,moka,margot,berenice,gisele,pepin,mila,milo,lucie,lucien,anatole,barnabe,chevrette,copeau,leo,lili,lino,lulu,suzette,plume,pistache,boulon,gribouille,roussette,rubis,caramel,paillette}/*.glb', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob('../modele/{ondine,perle,capitaine,rosalie,hector,augustin,lola,firmin,brindille,noisette,moka,margot,berenice,gisele,pepin,mila,milo,lucie,lucien,anatole,barnabe,chevrette,copeau,leo,lili,lino,lulu,suzette,plume,pistache,boulon,gribouille,roussette,rubis,caramel,paillette}/*.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob('../modele/{ondine,perle,capitaine,rosalie,hector,augustin,lola,firmin,brindille,noisette,moka,margot,berenice,gisele,pepin,mila,milo,lucie,lucien,anatole,barnabe,chevrette,copeau,leo,lili,lino,lulu,suzette,plume,pistache,boulon,gribouille,roussette,rubis,caramel,paillette}/*.json', { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }

const canvas = document.querySelector<HTMLCanvasElement>('#vue')!
const R = rendu(canvas, true)
R.renderer.setPixelRatio(1)
R.renderer.setSize(256, 256, false)
R.renderer.domElement.style.width = '256px'
const cam = R.camera as PerspectiveCamera
cam.aspect = 1
cam.fov = 24
cam.updateProjectionMatrix()
R.monde.background = new Color('#F3E6C8')

/** Le portrait d'un personnage, en data URL (PNG 256 x 256). */
async function portrait(nom: string): Promise<string> {
  const fiche = (await res.fiche(`${nom}/${nom}.json`)) as { tenue?: string[] }
  const T = await Tableau.monter({ nom, meubles: [], objets: [], personnages: [{ id: nom, modele: nom, porte: fiche.tenue ?? [], en: [0, 0], lacet: 0 }], jeu: 0.002 }, res)
  // Bérénice : son portrait sert la nuit de tempête, où elle ne porte pas son châle violet (outils/peau-de-nuit.py).
  await R.habiller(T, (c) => PNG['../modele/' + (c === 'berenice/berenice.png' ? 'berenice/berenice_nuit.png' : c)])
  const b = T.persos.get(nom)!
  b.mouvoir(0)
  b.poserPieds()
  b.racine.updateMatrixWorld(true)
  // La tête : du cou au sommet (oreilles comprises), lue sur la peau au repos.
  const boite = new Box3().setFromObject(b.racine)
  const tete = b.position('head')
  const haut = boite.max.y
  const bas = tete.y - (haut - tete.y) * 0.55
  const centre = new Vector3(tete.x, (haut + bas) / 2, tete.z)
  const taille = (haut - bas) * 1.18
  const d = taille / 2 / Math.tan((cam.fov * Math.PI) / 360)
  cam.position.set(centre.x, centre.y + taille * 0.08, centre.z + d)
  cam.lookAt(centre)
  b.regarder(b.duMonde(cam.position.clone()), 0.8, b.fiche.cou.lacet, b.fiche.cou.haut, b.fiche.cou.bas)
  b.exprimer({ content: 0.7 }, { paupieres: 0, machoire: 0 })
  b.yeux(b.duMonde(cam.position.clone()), 1)
  b.racine.updateMatrixWorld(true)
  R.orbit.enabled = false
  R.renderer.render(R.monde, cam)
  const url = canvas.toDataURL('image/png')
  R.monde.remove(b.racine)
  return url
}

declare global { interface Window { portrait: (nom: string) => Promise<string>; pret: boolean } }
window.portrait = portrait
window.pret = true

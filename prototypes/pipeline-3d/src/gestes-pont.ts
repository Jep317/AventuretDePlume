// Banc d'essai des gestes communs du pont (lot PE) : lire de près, porter un objet encombrant, poser sur un
// emplacement. Ce n'est pas le tableau du pont (lots PC et PF) : des objets d'essai (râtelier, planches, pont
// d'essai, poteau à notice, borne de pierre) pour régler et contrôler les gestes une fois pour toutes.
//   - « Geste contrôlé » : le geste porter-poser tel que le contrôle l'a jugé (scene/porter-planche.json) ;
//   - « Jouer » : toucher une planche du râtelier, Plume la porte ; toucher un emplacement, elle l'y pose. La
//     bonne place (règle du banc : l'ordre de la notice) la garde ; une mauvaise la fait glisser doucement et
//     revenir au râtelier (src/poser.ts) ;
//   - « Lire » : la caméra s'approche d'un écrit du décor, le texte des fiches y est écrit (papier, bois, pierre ;
//     imprimerie, attachée, gravée) et en grand à l'écran (src/lire.ts).
// Tous les textes viennent des fiches de l'histoire (src/adventure/histoire/pont.ts) ; aucun n'est écrit ici.
import { Vector3 } from 'three'
import { PorterPoser } from './porter'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import './page.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/{planche,pile_planches,pont_essai,poteau_notice,borne_pierre}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/{planche,pile_planches,pont_essai,poteau_notice,borne_pierre}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/{planche,pile_planches,pont_essai,poteau_notice,borne_pierre}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const DEF = structuredClone((await import('../scene/porter-planche.json')).default) as unknown as DefTableau
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas)
const T = await Tableau.monter(DEF, res)
await R.habiller(T, (c) => PNG['../modele/' + c])
let geste = new PorterPoser(T)

const VUES: Record<string, number[]> = {
  large: [-0.2, 1.6, 2.3, -0.25, 0.25, -0.1],
  pile: [-0.35, 0.9, 0.9, -0.75, 0.35, -0.3],
  pont: [0.6, 0.9, 1.2, 0.2, 0.15, 0.05],
  cote: [-1.9, 0.8, 0.2, -0.4, 0.3, -0.1],
}
function cadrer(nom: string): void { R.cadrer(VUES[nom] ?? VUES.large) }

let t = 0, joue = !params.has('pause')
const temps = $<HTMLInputElement>('#temps')
temps.max = String(geste.duree)
function poser(): void {
  geste.jouer(t)
  temps.value = String(t)
  $('#horloge').textContent = `${t.toFixed(2)} s`
}
$('#jouer').onclick = () => { joue = !joue; $('#jouer').textContent = joue ? 'Pause' : 'Jouer' }
temps.oninput = () => { t = Number(temps.value); joue = false; poser() }
cadrer(params.get('vue') ?? 'large')
let avant = performance.now()
R.renderer.setAnimationLoop(() => {
  const now = performance.now()
  const dt = Math.min(Math.max((now - avant) / 1000, 0), 0.2)
  avant = now
  if (joue) { t = (t + dt) % geste.duree; poser() }
  R.renderer.render(R.monde, R.camera)
})
poser()

declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, vue: string) { t = x; joue = false; if (vue) cadrer(vue); poser(); R.renderer.render(R.monde, R.camera) },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option() {},
  regler(o: { fente?: string }) { geste = new PorterPoser(T, o); poser() },
  choix: () => geste.choix,
}
void Vector3

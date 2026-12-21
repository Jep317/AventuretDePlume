// Ondine à la barre (scene/ondine-barre.json) : le tableau contrôlé du bateau en mer. Ondine tient la barre
// de la main gauche ; elle montre l'île, acquiesce, salue ; Plume, sur le pont avant, sursaute, se réjouit,
// s'incline, salue ; chacune parle à son tour (bouche à son rythme) et regarde l'autre. Le geste est `tenir`
// (src/tenir.ts), joué tel que le contrôle l'a jugé ; la page n'y ajoute que la mer et le roulis du tout.
// Aucune réplique n'est écrite ici : les mots viendront du lot C, après la relecture de Jérémie.
import { BoxGeometry, CapsuleGeometry, CircleGeometry, Color, Fog, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, Vector3 } from 'three'
import { octets, rendu } from './rendu'
import { Releve, Tableau, type DefTableau, type Ressources } from './tableau'
import { Tenir } from './tenir'
import './page.css'

const GLB = import.meta.glob(['../modele/{ondine/ondine,plume/plume}.glb', '../modele/objets/bateau_loutres.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{ondine/ondine,plume/plume}.png', '../modele/objets/bateau_loutres.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{ondine/ondine,plume/plume}.json', '../modele/objets/bateau_loutres.json'], { import: 'default', eager: true }) as Record<string, unknown>
const DEF = (await import('../scene/ondine-barre.json')).default as unknown as DefTableau
const CONTROLE = (await import('../scene/ondine-barre.controle.json')).default as { propre: boolean; images: number; points: number; traversees: number }
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

// ─── Le rendu : le ciel et la mer (le pont du bateau est au niveau du sol du tableau) ───────────
const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas, true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 7, 22)
const T = await Tableau.monter(DEF, res)
await R.habiller(T, (c) => PNG['../modele/' + c])
const mer = new Mesh(new CircleGeometry(30, 64), new MeshStandardMaterial({ color: '#4E9CC2', roughness: 0.35 }))
mer.rotation.x = -Math.PI / 2
mer.position.y = -0.22                       // l'eau du quai (-0,32), le bateau levé de 0,10
mer.receiveShadow = true
R.monde.add(mer)
const geste = new Tenir(T)
// Tout ce qui est à bord roule avec le bateau : on balance le monde du tableau, pas la mer.
const bord = new Group()
R.monde.add(bord)
for (const o of [...T.meubles.values(), ...T.persos.values()]) bord.add(o.racine)

// ─── Les volumes surveillés, pour qui veut voir dessous ──────────────────────────────────────────
const releve = new Releve(T)
const volumes = new Group()
volumes.visible = false
bord.add(volumes)
const verre = (c: string) => new MeshBasicMaterial({ color: c, transparent: true, opacity: 0.35, depthWrite: false })
const tampon = new Float32Array(releve.taille)
const _a = new Vector3(), _b = new Vector3(), _y = new Vector3(0, 1, 0)
const formes = releve.desc.map((d) => {
  const m = d.k === 'e' ? new Mesh(new SphereGeometry(1, 16, 10), verre(d.genre === 'meuble' ? '#D0462F' : '#2F6FD0')) : d.k === 'c' ? new Mesh(new CapsuleGeometry(1, 1, 4, 10), verre('#2FA36B')) : new Mesh(new BoxGeometry(2, 2, 2), verre('#8A6A3A'))
  volumes.add(m)
  return m
})
function montrerVolumes(): void {
  releve.ecrire(tampon)
  releve.desc.forEach((d, i) => {
    const o = i * 10, m = formes[i]
    if (d.k === 'c') {
      _a.set(tampon[o], tampon[o + 1], tampon[o + 2])
      _b.set(tampon[o + 3], tampon[o + 4], tampon[o + 5])
      m.geometry.dispose()
      m.geometry = new CapsuleGeometry(tampon[o + 6], _a.distanceTo(_b), 4, 10)
      m.position.copy(_a).add(_b).multiplyScalar(0.5)
      m.quaternion.setFromUnitVectors(_y, _b.sub(_a).normalize())
    } else {
      m.position.set(tampon[o], tampon[o + 1], tampon[o + 2])
      m.quaternion.set(tampon[o + 3], tampon[o + 4], tampon[o + 5], tampon[o + 6])
      m.scale.set(tampon[o + 7], tampon[o + 8], tampon[o + 9])
    }
  })
}

// ─── Les caméras ─────────────────────────────────────────────────────────────
const VUES: Record<string, [number[], string]> = {
  large: [[0.1, 1.5, 4.2, -0.1, 0.35, 0], 'En mer : Ondine à la barre, Plume sur le pont avant'],
  ondine: [[0.2, 1.0, 2.0, -0.75, 0.6, 0.2], 'Ondine : la main gauche sur la barre, la droite pour montrer et saluer'],
  plume: [[1.5, 0.8, 1.7, 0.55, 0.45, 0], 'Plume, sur le pont avant'],
  main: [[-0.1, 0.75, 0.9, -0.58, 0.35, 0.05], 'La main sur la poignée de la barre'],
}
function cadrer(nom: string): void {
  const [v] = VUES[nom] ?? VUES.large
  // Sur un écran en hauteur (téléphone tenu droit), on recule : tout le bateau doit rester dans l'image.
  const k = Math.max(1, 1.6 / R.camera.aspect)
  R.cadrer([0, 1, 2].map((i) => v[i + 3] + (v[i] - v[i + 3]) * k).concat(v.slice(3)))
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}
const NOMS: Record<string, string> = { ondine: 'Ondine', plume: 'Plume', spectateur: 'toi' }
function dire(t: number): void {
  const p = (DEF.geste!.parle ?? []).find((x) => t >= x.de && t < x.a)
  $('#quoi').textContent = p ? `${NOMS[p.qui]} parle à ${NOMS[p.vers ?? '']}` : (VUES[vueCourante]?.[1] ?? '')
}

// ─── L'animation : le geste en boucle, le bateau qui roule ──────────────────────────────────────
let vueCourante = params.get('vue') ?? 'large'
function poser_(t: number): void {
  const tg = t % geste.duree
  geste.jouer(tg)
  bord.position.y = Math.sin(t * 1.3) * 0.012
  bord.rotation.x = Math.sin(t * 0.9) * 0.015
  bord.rotation.z = Math.sin(t * 0.7 + 1) * 0.01
  dire(tg)
  if (volumes.visible) montrerVolumes()
}

let pause = false
let horloge = 0, avant = performance.now()
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => { vueCourante = b.dataset.vue!; cadrer(vueCourante) }))
$('#pause').onclick = (e) => { pause = !pause; (e.target as HTMLElement).classList.toggle('actif', pause) }
$<HTMLButtonElement>('[data-voir="volumes"]').onclick = (e) => { volumes.visible = !volumes.visible; (e.target as HTMLElement).classList.toggle('actif', volumes.visible) }
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
$('#mesures').innerHTML = `
  <p><b>${DEF.nom}</b></p>
  <p>Contrôle : ${CONTROLE.propre ? 'propre' : 'à reprendre'}, ${CONTROLE.images} images, ${CONTROLE.points} points de peau, ${CONTROLE.traversees} traversée.</p>
  <p>Main sur la barre : ${JSON.stringify(geste.choix)}</p>`

addEventListener('resize', () => cadrer(vueCourante))
cadrer(vueCourante)
R.renderer.setAnimationLoop(() => {
  const now = performance.now()
  if (!pause) horloge += Math.max(0, Math.min(0.1, (now - avant) / 1000))     // jamais négatif (Android)
  avant = now
  poser_(horloge)
  R.renderer.render(R.monde, R.camera)
})

// Pour les captures (outils/vues.cjs).
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, vue: string) { R.renderer.setAnimationLoop(null); if (vue) { vueCourante = vue; cadrer(vue) } poser_(x); R.renderer.render(R.monde, R.camera) },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option(o: string, on: boolean) { if (o === 'volumes') { volumes.visible = on; poser_(0) } },
  regler() {},
}

// Avant / après des visages à vraie bouche (fabrique/bouche.py) : un personnage du jeu à gauche, le même avec son
// nouveau visage (modèle d'essai <nom>vrai) à droite, la même émotion en même temps. Les modèles se lisent un par un.
// PAGES=comparer-visages npx vite build → dist-lien/ (la page et ses fichiers à côté).
// Les modèles d'essai sont retirés du dépôt une fois validés (rongeurs et chèvres : 22/12) : en refaire avant de rouvrir la page.
// `window.photo(...)` : une image fixe d'un seul visage, pour les planches (outils/planche-visages.cjs).
import { Box3, Color, PerspectiveCamera, Vector3 } from 'three'
import { octets, rendu } from './rendu'
import { Tableau, type Ressources } from './tableau'
import { Personnage } from './personnage'
import { Vivant, vivre } from './vie'

type Lire = Record<string, () => Promise<unknown>>
const GLB = import.meta.glob('../modele/{mila,milo,lucie,lucien,augustin,leo,lola,lili,lino,lulu,noisette,moka,berenice,pepin,anatole,gisele,chevrette,milavrai,milovrai,lucievrai,lucienvrai,augustinvrai,leovrai,lolavrai,lilivrai,linovrai,luluvrai,noisettevrai,mokavrai,berenicevrai,pepinvrai,anatolevrai,giselevrai,chevrettevrai}/*.glb', { query: '?inline', import: 'default' }) as Lire
const PNG = import.meta.glob('../modele/{mila,milo,lucie,lucien,augustin,leo,lola,lili,lino,lulu,noisette,moka,berenice,pepin,anatole,gisele,chevrette,milavrai,milovrai,lucievrai,lucienvrai,augustinvrai,leovrai,lolavrai,lilivrai,linovrai,luluvrai,noisettevrai,mokavrai,berenicevrai,pepinvrai,anatolevrai,giselevrai,chevrettevrai}/*.png', { query: '?inline', import: 'default' }) as Lire
const FICHES = import.meta.glob('../modele/{mila,milo,lucie,lucien,augustin,leo,lola,lili,lino,lulu,noisette,moka,berenice,pepin,anatole,gisele,chevrette,milavrai,milovrai,lucievrai,lucienvrai,augustinvrai,leovrai,lolavrai,lilivrai,linovrai,luluvrai,noisettevrai,mokavrai,berenicevrai,pepinvrai,anatolevrai,giselevrai,chevrettevrai}/!(*.essai).json', { import: 'default' }) as Lire
const lire = async (d: Lire, c: string) => { const f = d['../modele/' + c]; if (!f) throw new Error('absent : ' + c); return f() }
const res: Ressources = { glb: async (c) => octets((await lire(GLB, c)) as string), fiche: async (c) => structuredClone(await lire(FICHES, c)) }

const QUI: [string, string][] = [['mila', 'Mila'], ['milo', 'Milo'], ['lucie', 'Lucie'], ['lucien', 'Lucien'], ['augustin', 'Augustin'], ['leo', 'Léo'], ['lola', 'Lola'], ['lili', 'Lili'],
  ['lino', 'Lino'], ['lulu', 'Lulu'], ['noisette', 'Noisette'], ['moka', 'Moka'], ['gisele', 'Gisèle'], ['chevrette', 'Chevrette'], ['berenice', 'Mamie Bérénice'], ['pepin', 'Pépin'], ['anatole', 'Professeur Anatole']]
const EMOTIONS: Record<string, { nom: string; m: Record<string, number>; auj: Record<string, number> }> = {
  calme: { nom: 'Calme', m: { neutre: 1 }, auj: {} },
  joie: { nom: 'Joie', m: { content: 1 }, auj: { content: 1 } },
  ravi: { nom: 'Grande joie', m: { ravi: 1 }, auj: { content: 1 } },
  tristesse: { nom: 'Tristesse', m: { triste: 1 }, auj: { triste: 1 } },
  surprise: { nom: 'Surprise', m: { surpris: 1 }, auj: { surpris: 1 } },
  colere: { nom: 'Colère', m: { fache: 1 }, auj: { fache: 1 } },
  peur: { nom: 'Peur', m: { peur: 1 }, auj: { surpris: 0.8, triste: 0.5 } },
}

const boite = document.querySelector<HTMLElement>('#scene')!
const R = rendu(document.querySelector<HTMLCanvasElement>('#vue')!, true)
const cam = R.camera as PerspectiveCamera
R.monde.background = new Color('#F3E6C8')
R.orbit.enabled = false
cam.fov = 24

interface Tete { b: Personnage; vie: Vivant; tete: Vector3; rt: number }
const cache = new Map<string, Promise<Tete>>()
function monter(nom: string): Promise<Tete> {
  let p = cache.get(nom)
  if (!p) cache.set(nom, (p = (async () => {
    const T = await Tableau.monter({ nom, meubles: [], objets: [], personnages: [{ id: nom, modele: nom, en: [0, 0], lacet: 0 }], jeu: 0.002 }, res)
    const im = new Map<string, string>()
    for (const c of Object.keys(PNG)) if (c.startsWith(`../modele/${nom}/`)) im.set(c.slice(10), (await PNG[c]()) as string)
    await R.habiller(T, (c) => im.get(c)!)
    const b = T.persos.get(nom)!
    b.mouvoir(0); b.poserPieds(); b.racine.updateMatrixWorld(true)
    const tete = b.position('head')
    b.racine.visible = false
    // La taille du visage : du cou au haut de l'œuf de la tête, sans chapeau, oreilles ni cornes.
    const a = (b.fiche as unknown as { ancres: { tete: { centre: number[]; rayons: number[] } } }).ancres.tete
    return { b, vie: new Vivant(b, { graine: 3, calme: 9 }), tete: new Vector3(tete.x, a?.centre[1] ?? tete.y, tete.z), rt: a?.rayons[1] ?? (new Box3().setFromObject(b.racine).max.y - tete.y) / 2 }
  })()))
  return p
}

// ─── Une image fixe (planches) ───
let photos = false
;(window as unknown as { photo: unknown }).photo = async (d: { nom: string; m: Record<string, number>; bouche?: number; biais?: number; haut?: number; serre?: number; cote?: number }) => {
  photos = true
  const t = await monter(d.nom), c = d.cote ?? 320
  R.renderer.setPixelRatio(1); R.renderer.setSize(c, c, false)
  R.renderer.setScissorTest(false); R.renderer.setViewport(0, 0, c, c)
  cam.aspect = 1; cam.updateProjectionMatrix()
  const L = (t.rt * 1.5 * (d.serre ?? 1)) / Math.tan((cam.fov * Math.PI) / 360), a = d.biais ?? 0, h = d.haut ?? 0.05
  cam.position.set(t.tete.x + Math.sin(a) * L * Math.cos(h), t.tete.y + Math.sin(h) * L, t.tete.z + Math.cos(a) * L * Math.cos(h))
  cam.lookAt(t.tete)
  const oeil = new Vector3(t.tete.x, t.tete.y, t.tete.z + L)
  t.b.racine.visible = true
  t.b.mouvoir(0); t.b.poserPieds()
  t.b.exprimer(d.m, { paupieres: 0, machoire: d.bouche ?? 0 })
  t.b.yeux(oeil, 1)
  t.b.racine.updateMatrixWorld(true)
  R.renderer.render(R.monde, cam)
  const url = R.renderer.domElement.toDataURL('image/png')
  t.b.racine.visible = false
  return url
}

// ─── La page ───
const etat = { qui: 'mila', emotion: 'joie', parle: false, pres: true }
const barre = document.querySelector<HTMLElement>('#barre')!
barre.innerHTML = `<div class="l" id="qui">${QUI.filter(([id]) => `../modele/${id}vrai/${id}vrai.glb` in GLB).map(([id, n]) => `<button data-k="qui" data-v="${id}">${n}</button>`).join('')}</div>`
  + `<div class="l">${Object.entries(EMOTIONS).map(([id, e]) => `<button data-k="emotion" data-v="${id}">${e.nom}</button>`).join('')}</div>`
  + '<div class="l"><button data-b="parle">Fait parler</button><button data-b="pres">De près</button></div>'
let paire: [Tete, Tete] | null = null, jeton = 0
async function choisir(): Promise<void> {
  for (const el of Array.from(barre.querySelectorAll<HTMLButtonElement>('button'))) el.setAttribute('aria-pressed', String(el.dataset.k ? (etat as Record<string, unknown>)[el.dataset.k] === el.dataset.v : (etat as Record<string, unknown>)[el.dataset.b!]))
  const j = ++jeton, att = document.querySelector<HTMLElement>('#attente')!
  att.textContent = 'Chargement…'; att.hidden = false
  try {
    const p = await Promise.all([monter(etat.qui), monter(etat.qui + 'vrai')])
    if (j !== jeton) return
    paire = p; att.hidden = true
  } catch (e) { cache.delete(etat.qui); cache.delete(etat.qui + 'vrai'); att.textContent = 'Le personnage n’a pas pu être chargé. Touche un autre nom, puis reviens.'; console.error(e) }
}
barre.addEventListener('click', (ev) => {
  const t = (ev.target as HTMLElement).closest('button')
  if (!t) return
  if (t.dataset.b === 'parle') etat.parle = !etat.parle
  else if (t.dataset.b === 'pres') etat.pres = !etat.pres
  else (etat as unknown as Record<string, string>)[t.dataset.k!] = t.dataset.v!
  void choisir()
})

const humeurs: Record<string, number>[] = [{}, {}]
let avant = performance.now() / 1000, horloge = 0
R.renderer.setAnimationLoop(() => {
  if (photos) return
  const now = performance.now() / 1000, dt = Math.min(0.1, now - avant)
  avant = now; horloge += dt
  if (!paire) return
  const w = boite.clientWidth, h = boite.clientHeight, E = EMOTIONS[etat.emotion]
  const cv = R.renderer.domElement, pr = R.renderer.getPixelRatio()
  if (cv.width !== Math.floor(w * pr) || cv.height !== Math.floor(h * pr)) R.renderer.setSize(w, h, false)
  cam.aspect = w / 2 / h; cam.updateProjectionMatrix()
  R.renderer.setScissorTest(true)
  paire.forEach((t, i) => {
    const cible = i ? E.m : E.auj, hu = humeurs[i]
    for (const n of new Set([...Object.keys(hu), ...Object.keys(cible)])) hu[n] = (hu[n] ?? 0) + ((cible[n] ?? 0) - (hu[n] ?? 0)) * Math.min(1, dt * 6)
    // Le cadre : le visage entier, ou tout le corps.
    const rayon = etat.pres ? t.rt * 1.7 : (t.tete.y + t.rt * 2) * 0.56
    const vise = etat.pres ? t.tete : new Vector3(t.tete.x, (t.tete.y + t.rt * 1.6) / 2, t.tete.z)
    const L = rayon / Math.tan((cam.fov * Math.PI) / 360) / Math.min(1, cam.aspect * (etat.pres ? 1.6 : 1.05))
    cam.position.set(vise.x + L * 0.16, vise.y + L * 0.06, vise.z + L)
    cam.lookAt(vise); cam.updateMatrixWorld(true)
    paire!.forEach((o) => { o.b.racine.visible = o === t })
    vivre(t.b, t.vie, { t: horloge, plus: [], regard: cam.position.clone(), humeur: hu, bouche: etat.parle ? Personnage.parole(horloge, t.b.fiche.parole?.rythme) : 0 })
    t.b.racine.updateMatrixWorld(true)
    R.renderer.setViewport((i * w) / 2, 0, w / 2, h); R.renderer.setScissor((i * w) / 2, 0, w / 2, h)
    R.renderer.render(R.monde, cam)
    t.b.racine.visible = false
  })
})
if (location.hash !== '#photo') void choisir()

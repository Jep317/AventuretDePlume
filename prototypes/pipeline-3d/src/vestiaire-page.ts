// L'essai du vestiaire en 3D (vestiaire.html) : Plume, tous les objets déjà faits dans toutes leurs couleurs, quelques
// gestes (`#heros=pistache` : une mascotte, avec le même rayon), et l'aventure jouée avec la tenue composée ici (jouer.html#tenue=…, sans toucher à la sauvegarde du jeu).
import './vestiaire-page.css'
import { HEROS } from './heros'
import './heros-textes'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { mettreTenue, rayon, tenueDe } from './vestiaire'
import { Vivant, vivre } from './vie'
import { COLORS, SLOTS, type ColorId } from '../../../src/data/wardrobeKit'

const GLB = import.meta.glob('../modele/plume/plume.glb', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob('../modele/plume/plume.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob('../modele/plume/plume.json', { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!

const R = rendu($<HTMLCanvasElement>('#vue'))
const T = await Tableau.monter({ nom: 'vestiaire', meubles: [], objets: [], personnages: [{ id: 'plume', modele: 'plume', en: [0, 0], lacet: 0 }], jeu: 0.002 } as unknown as DefTableau, res)
await R.habiller(T, (c) => PNG['../modele/' + c])
const plume = T.persos.get('plume')!
const vie = new Vivant(plume, { graine: 3, calme: 7 })
const tout = await rayon(HEROS)
const porte = new Map(tenueDe('plume').map((k) => k.split(':') as [string, string]).filter(([id]) => tout[id]))
R.cadrer(innerWidth < 700 ? [0.5, 0.85, 3.3, 0, 0.32, 0] : [0.45, 0.75, 2.3, 0.18, 0.4, 0])

const cles = () => [...porte].map(([id, c]) => `${id}:${c}`)
async function changer(): Promise<void> { panneau(); await mettreTenue(plume, cles(), R.image) }
function panneau(): void {
  $('#rayon').innerHTML = SLOTS.map((s) => {
    const objets = Object.entries(tout).filter(([, o]) => o.emplacement === s.id)
    return objets.length ? `<h3>${s.name}</h3>` + objets.map(([id, o]) => `<div class="${porte.has(id) ? 'mis' : ''}"><button data-id="${id}">${o.nom}</button>${o.couleurs.map((c) =>
      `<button class="c ${porte.get(id) === c ? 'mis' : ''}" data-id="${id}" data-c="${c}" title="${c}" aria-label="${o.nom}, ${c}" style="background:${COLORS[c as ColorId].hex}"></button>`).join('')}</div>`).join('') : ''
  }).join('')
  $('#rayon').querySelectorAll<HTMLButtonElement>('button').forEach((x) => (x.onclick = () => {
    const id = x.dataset.id!, c = x.dataset.c
    if (!c && porte.has(id)) porte.delete(id)
    else {
      for (const autre of porte.keys()) if (autre !== id && tout[autre].emplacement === tout[id].emplacement) porte.delete(autre)
      porte.set(id, c ?? porte.get(id) ?? tout[id].couleurs[0])
    }
    void changer()
  }))
}
for (const [nom, texte] of [['saluer', 'Saluer'], ['joie', 'Sauter de joie'], ['pencher', 'Se pencher'], ['accroupir', "S'accroupir"], ['battre', 'Battre des ailes']]) {
  const b = document.createElement('button')
  b.textContent = texte
  b.onclick = () => void vie.jouer(nom)
  $('#gestes').append(b)
}
$('#rien').onclick = () => { porte.clear(); void changer() }
$('#jouer').onclick = () => location.assign(`jouer.html#heros=${HEROS}&tenue=${cles().join(',')}`)
await changer()

let avant = 0, t = 0, fige = false
function image(dt: number): void {
  t += dt
  vie.image(dt)
  vivre(plume, vie, { t, regard: R.camera.position, humeur: { content: 0.6 } })
  R.orbit.update()
  R.renderer.render(R.monde, R.camera)
}
R.renderer.setAnimationLoop((now: number) => { const dt = Math.min(0.05, (now - avant) / 1000); avant = now; if (!fige) image(dt) })

// Pour les images de contrôle (outils/planche-vestiaire.cjs) : une tenue, un mouvement figé, une vue.
declare global { interface Window { essai: unknown } }
window.essai = {
  async voir(o: { tenue: string[]; mouvement?: string; u?: number; cam?: number[] }) {
    fige = true
    porte.clear()
    for (const k of o.tenue) { const [id, c] = k.split(':'); porte.set(id, c ?? tout[id].couleurs[0]) }
    await changer()
    const m = o.mouvement ?? 'repos', f = plume.fiche.mouvements.find((x) => x.nom === m)!
    for (let i = 0; i < 40; i++) {                 // les pans souples prennent leur place
      plume.mouvoir(0, m === 'repos' ? [] : [{ nom: m, t: (o.u ?? 0.5) * f.duree }])
      plume.poserPieds()
      plume.exprimer({ content: 0.6 })
      plume.yeux(null)
      plume.pendre()
    }
    if (o.cam) R.cadrer(o.cam)
    R.renderer.render(R.monde, R.camera)
  },
}

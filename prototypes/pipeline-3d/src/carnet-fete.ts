// Le carnet de la fête, rouvert à la poste (lot JF1) : les quatre cases de la fin de journée (src/fin-journee.ts), pleines de
// ce que la partie a fait trouver ; toucher une case fait redire d'où cela vient. Rend la main au bouton « Fermer ».
import './fin-journee.css'
import type { Etat } from '../../../src/adventure/noyau/types'
import { CASES, ranger, TROUVAILLES, trouvaillesDe, type Trouvaille } from './carnet'
import { dessin } from './fin-journee.dessins'
import { POURQUOI } from './fin-journee.textes'
import { bouton, element } from './panneau'
import { CARNET_OUVERT, PEPIN_JOUERA } from './preparatifs.textes'

export function rouvrirLeCarnet(etat: Etat, dire: (qui: string, texte: string) => Promise<void>, couper: () => void): Promise<void> {
  const tout: Trouvaille[] = ranger((['tournee', 'nuit', 'la-haut'] as const).flatMap((j) => trouvaillesDe(j, etat)))
  const pepin = etat.faits['pepin.rencontre'] === true
  const ecran = element('div', 'fin-journee carnet-seul'), parole = element('p', 'fj-parole'), scene = element('div', 'fj-scene'), pied = element('div', 'fj-pied'), carnet = element('div', 'fj-carnet')
  ecran.dataset.etape = 'carnet-rempli'
  ecran.setAttribute('role', 'dialog')
  parole.setAttribute('aria-live', 'polite')
  let suite = 0
  const raconter = async (l: { qui: string; texte: string }[]) => {
    const moi = ++suite
    couper()
    for (const r of l) { if (moi !== suite) return; parole.textContent = r.texte; await dire(r.qui, r.texte) }
  }
  carnet.append(...CASES.map((c) => {
    const ici = tout.filter((t) => TROUVAILLES[t].case === c.id)
    const dits = [...ici.map((t) => (t === 'poeme' && pepin ? PEPIN_JOUERA : POURQUOI[t])), ...(c.id === 'musique' && pepin && !ici.length ? [PEPIN_JOUERA] : [])]
    const k = bouton('', () => void raconter(dits), 'fj-case')
    k.dataset.case = c.id
    k.disabled = !dits.length
    const place = element('div', 'fj-place')
    const montre = c.id === 'musique' && pepin ? ['poeme' as const] : ici
    place.innerHTML = dessin(c.id, montre)
    k.append(place, element('p', '', c.nom))
    k.classList.toggle('pleine', (c.id === 'musique' && pepin) || ici.some((t) => !('piste' in TROUVAILLES[t])))
    k.classList.toggle('piste', !k.classList.contains('pleine') && ici.length > 0)
    return k
  }))
  scene.append(carnet)
  ecran.append(parole, scene, pied)
  document.body.append(ecran)
  document.body.classList.add('annexe-ouverte')
  return new Promise((ok) => {
    pied.append(bouton('Fermer le carnet', () => { suite++; couper(); ecran.remove(); document.body.classList.remove('annexe-ouverte'); ok() }, 'fj-continuer'))
    void raconter([CARNET_OUVERT])
  })
}

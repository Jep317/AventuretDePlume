// Vérifie, sans navigateur, l'état que fabrique l'entrée « après la tempête » de la page du pont, puis joue la suite au
// moteur : avec le plan, la passe ; sans, les deux mots (une mauvaise image, puis la bonne). Usage : npx tsx outils/essai-apres-tempete.ts
import { begin, listActions, play, start, step, waiting } from '../../../src/adventure/noyau/actions'
import { newGame } from '../../../src/adventure/noyau/etat'
import { search } from '../../../src/adventure/noyau/explorer'
import { upToTranche } from '../../../src/adventure/noyau/tranche'
import type { Contexte, Etat } from '../../../src/adventure/noyau/types'
import { AVENTURE } from '../../../src/adventure/histoire'
import { PONT_TROIS_VOIES } from '../../../src/adventure/histoire/pont'
import { apresLaTempete } from '../src/apres-tempete'

const H = upToTranche(AVENTURE, 2)
const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [] }
let e0 = start(H, newGame(H, 'owl', 7), ctx)
for (const a of search(H, ctx, { depuis: e0, but: (x) => x.faits.prologue === 'fini', jourMax: 2 })!) e0 = play(H, e0, ctx, a)
if (e0.lieu !== 'village.place') e0 = play(H, e0, ctx, { type: 'aller', vers: 'village.place' })
const ouverts = (e: Etat) => listActions(H, e, ctx).map((a) => (a.type === 'jouer' ? a.moment : a.type === 'aller' ? '→' + a.vers : a.type))
const jusqua = (e: Etat) => { while (waiting(H, e, ctx) && !['geste', 'choix'].includes(waiting(H, e, ctx)!.pas.t)) e = step(H, e, ctx); return e }
for (const plan of [false, true]) {
  const t0 = Date.now()
  let e = apresLaTempete(AVENTURE, ctx, e0, plan, PONT_TROIS_VOIES.MORCEAUX)
  console.log(`\n== ${plan ? 'avec' : 'sans'} plan (${Date.now() - t0} ms) : ${e.lieu} jour ${e.jour} ${e.moment} ; voie ${e.faits['riviere.voie']} ; sait passe ${e.sait.includes('passe-a-eau')} ; bilan rivière ${e.faits['tempete.bilan.riviere']}`)
  e = jusqua(begin(H, e, ctx, { type: 'aller', vers: 'riviere.rive-ouest' }))
  console.log('joués à l’arrivée :', Object.keys(e.joues).filter((k) => /voisins|matin|scene/.test(k)), '; en cours', e.enCours?.moment)
  console.log('ouverts :', ouverts(e).join(', '))
  const m = plan ? 'proposer-la-passe' : 'les-deux-mots'
  e = jusqua(begin(H, e, ctx, listActions(H, e, ctx).find((a) => a.type === 'jouer' && a.moment === m)!))
  console.log('attend :', waiting(H, e, ctx)?.pas.t, (waiting(H, e, ctx)?.pas as { issues?: { id: string }[] }).issues?.map((x) => x.id))
  for (const issue of plan ? ['un-trou', 'une-passe'] : ['grand-barrage', 'barrage-bas-avec-passe']) {
    e = jusqua(step(H, e, ctx, issue))
    if (e.enCours && waiting(H, e, ctx)?.pas.t === 'geste') continue
  }
  console.log('après :', { voie: e.faits['riviere.voie'], barrage: e.faits.barrage, pont: e.faits['pont.etat'], reco: e.faits['voisins.reconcilies'], sansChenal: e.faits['riviere.sans-chenal'] })
  console.log('ouverts :', ouverts(e).join(', '))
}

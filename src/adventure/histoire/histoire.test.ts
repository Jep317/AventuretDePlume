import { describe, expect, it } from 'vitest'
import { COMPANIONS } from '../../data/companions'
import { ITEMS } from '../../data/wardrobe'
import { listActions, play, start } from '../noyau/actions'
import { newGame, viewValue } from '../noyau/etat'
import type { Action, Contexte, Etat, Histoire } from '../noyau/types'
import { verify, type Jeu } from '../noyau/verificateur'
import { AVENTURE } from './index'

const JEU: Jeu = { compagnons: COMPANIONS.map((c) => c.id), vestiaire: ITEMS.map((i) => i.id) }
const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [] }
const h = AVENTURE

describe('fiches du prologue et du pont : le vérificateur', () => {
  it('passe sur toutes les fiches', () => {
    expect(verify(h, JEU).erreurs).toEqual([])
  })

  it('liste ce qui reste à écrire, sans rien inventer', () => {
    const manques = verify(h, JEU).manques
    expect(manques.length).toBe(18)
    for (const m of manques) expect(m.quoi.length).toBeGreaterThan(5)
  })

  const abime = (f: (x: Histoire) => void) => {
    const x = structuredClone(h)
    f(x)
    return verify(x, JEU).erreurs.map((e) => `${e.ou} : ${e.quoi}`).join('\n')
  }
  const moment = (x: Histoire, id: string) => x.moments.find((m) => m.id === id) as Histoire['moments'][number]
  const cas: [string, (x: Histoire) => void, RegExp][] = [
    ['un autre moment écrit la traversée', (x) => { moment(x, 'pont-repare').pas.push({ t: 'effets', effets: [{ evenement: 'riviere.traversee' }] }) }, /riviere\.traversee est écrit par/],
    ['la rive est sans retour', (x) => { const l = x.lieux.find((y) => y.id === 'riviere.rive-est'); if (l) l.sorties = l.sorties.filter((s) => s.vers !== 'riviere.rive-ouest') }, /pas de sortie de retour/],
    ['une faute de frappe dans un fait', (x) => { moment(x, 'reconcilier').si = { fait: 'barage', vaut: 'ferme' } }, /fait inconnu : barage/],
    ['un pont réparé qui se défait', (x) => { moment(x, 'passerelle-des-castors').pas.push({ t: 'effets', effets: [{ mettre: 'pont.etat', a: 'emporte' }] }) }, /ne se défait jamais/],
    ['la voix qui lit la notice', (x) => { moment(x, 'lire-la-notice').pas.unshift({ t: 'dit', qui: 'augustin', texte: 'D’abord la planche de Léo. Puis celle de Lola. Ensuite Lili, puis Lino. Lulu va en dernier.' }) }, /dit à voix haute/],
    ['une version qui change les faits', (x) => { const d = x.defis.find((y) => y.id === 'notice-du-pont'); if (d) d.versions.P3 = { texte: 'D’abord la planche de Léo. Puis celle de Lola. Ensuite Lili. Lulu va en dernier.' } }, /mêmes faits/],
    ['une arrivée qui demande de réussir un défi', (x) => { moment(x, 'arrivee').pas.unshift({ t: 'defi', defi: 'indices-de-margot' }) }, /défi à réussir/],
    ['le prologue qui dépend du pont', (x) => { moment(x, 'fin-du-prologue').si = { evenement: 'castors.passerelle' } }, /tranche suivante/],
    ['la scène du moulin sans « parce que »', (x) => { const m = moment(x, 'le-moulin-ralentit'); m.pas = m.pas.map((p) => (p.t === 'dit' ? { ...p, parceQue: false } : p)) }, /parce que/],
    ['une passerelle qui ne s’ouvre pas', (x) => { const m = moment(x, 'passerelle-des-castors'); m.pas = m.pas.map((p) => (p.t === 'effets' ? { ...p, effets: p.effets.filter((e) => !('mettre' in e && e.mettre === 'passerelle')) } : p)) }, /pas tenue|ne prend jamais/],
  ]
  for (const [nom, f, attendu] of cas) it(`refuse : ${nom}`, () => expect(abime(f)).toMatch(attendu))
})

/** Joue une suite d'actions ; chaque action doit être proposée par le jeu. */
function suivre(e: Etat, actions: Action[], c = ctx): Etat {
  for (const a of actions) {
    const offertes = listActions(h, e, c)
    const ok = offertes.some((o) => JSON.stringify(o) === JSON.stringify(a))
    if (!ok) throw new Error(`Pas proposé : ${JSON.stringify(a)} à ${e.lieu} (${e.moment})\nProposé : ${offertes.map((o) => JSON.stringify(o)).join('\n')}`)
    e = play(h, e, c, a)
  }
  return e
}
const j = (moment: string, ...branches: string[]): Action => ({ type: 'jouer', moment, branches })
const va = (...lieux: string[]): Action[] => lieux.map((vers) => ({ type: 'aller', vers }))
const livrees = (e: Etat) => e.journal.flatMap((x) => x.evenements).filter((x) => x.id === 'lettre.livree').length

const PROLOGUE: Action[] = [
  ...va('village.place', 'village.poste'),
  j('la-sacoche', 'prise'),
  j('trier.l1', 'bonne-case'),
  j('trier.l2', 'bonne-case'),
  j('trier.l3', 'bonne-case'),
  j('fin-du-tri'),
  ...va('village.place'),
  j('lettre-sous-le-banc', 'dessous'),
  ...va('village.rue-de-mirabou'),
  j('livrer.l1', 'bonne-boite'),
  j('livrer.l2', 'bonne-boite'),
  j('livrer.l3', 'bonne-boite'),
  j('livrer.l4', 'bonne-boite'),
  j('lettre-du-tilleul', 'trouvee'),
  j('livrer.l5', 'bonne-boite'),
  ...va('village.place', 'village.poste'),
  j('fin-du-prologue', 'dormir'),
]

describe('parties types, jouées par le moteur', () => {
  it('le prologue se joue jusqu’au bout, avec cinq lettres livrées', () => {
    const e = suivre(start(h, newGame(h, 'owl', 1), ctx), PROLOGUE)
    expect(livrees(e)).toBe(5)
    expect(e.faits.prologue).toBe('fini')
    expect([e.jour, e.moment]).toEqual([2, 'matin'])
    expect(e.journal.flatMap((x) => x.change).filter((c) => 'recompense' in c).map((c) => ('recompense' in c ? c.recompense : ''))).toEqual(['merci.l1', 'merci.l2', 'merci.l3', 'fin-du-prologue'])
  })

  it('une lettre mise dans la mauvaise boîte n’est jamais perdue', () => {
    const avant = suivre(start(h, newGame(h, 'owl', 1), ctx), PROLOGUE.slice(0, 10))
    const apres = suivre(avant, [j('livrer.l1', 'mauvaise-boite')])
    expect(apres.sacoche).toContain('lettre.l1')
    expect(listActions(h, apres, ctx)).toContainEqual(j('livrer.l1', 'bonne-boite'))
  })

  it('solution A : le pont réparé, puis la traversée', () => {
    let e = suivre(start(h, newGame(h, 'owl', 1), ctx), [...PROLOGUE, ...va('village.place'), j('gazette-1'), ...va('riviere.rive-ouest'), j('lire-la-notice')])
    expect(e.journal.some((x) => x.source === 'le-pont-emporte')).toBe(true)
    for (let i = 0; i < 5; i++) e = suivre(e, [j('prendre-une-planche', 'prise'), j('poser-une-planche', 'bonne')])
    expect(e.faits['pont.etat']).toBe('repare')
    expect(viewValue(h, e, ctx, 'riviere.resolue')).toBe(false)
    e = suivre(e, va('riviere.rive-est'))
    expect(viewValue(h, e, ctx, 'riviere.resolue')).toBe(true)
    e = suivre(e, va('riviere.rive-ouest', 'riviere.rive-est'))
    expect(e.journal.flatMap((x) => x.evenements).filter((x) => x.id === 'riviere.traversee')).toHaveLength(1)
  })

  it('Gribouille porte deux planches à la fois, sans que ce soit nécessaire', () => {
    const dino: Contexte = { compagnon: 'dino', portes: [], outils: [] }
    let e = suivre(start(h, newGame(h, 'dino', 1), dino), [...PROLOGUE, ...va('village.place', 'riviere.rive-ouest'), j('lire-la-notice'), j('prendre-une-planche', 'prise'), j('prendre-une-planche', 'prise')], dino)
    expect(e.mains).toEqual(['planche', 'planche'])
    e = suivre(e, [j('poser-une-planche', 'bonne'), j('poser-une-planche', 'bonne')], dino)
    expect(e.faits['pont.planches']).toBe(2)
  })

  it('solution B : la passerelle, le moulin qui ralentit, puis la réconciliation', () => {
    let e = suivre(start(h, newGame(h, 'owl', 1), ctx), [...PROLOGUE, ...va('village.place', 'riviere.rive-ouest', 'riviere.hutte'), j('chez-firmin')])
    e = suivre(e, [j('poser-un-fagot', 'sureau'), j('poser-un-fagot', 'saule'), j('poser-un-fagot', 'saule'), j('poser-un-fagot', 'saule')])
    expect(e.faits.passerelle).toBe(true)
    expect(e.faits.barrage).toBe('ferme')
    expect(viewValue(h, e, ctx, 'moulin.roue')).toBe('normale')
    e = suivre(e, [...va('riviere.rive-ouest', 'riviere.rive-est'), { type: 'dormir' }, ...va('riviere.rive-ouest')])
    expect(viewValue(h, e, ctx, 'moulin.roue')).toBe('lente')
    expect(e.journal.some((x) => x.source === 'le-moulin-ralentit')).toBe(true)
    e = suivre(e, [j('augustin-montre-son-plan'), ...va('riviere.hutte'), j('reconcilier', 'montrer', 'une-passe')])
    expect(e.faits['voisins.reconcilies']).toBe(true)
    expect(viewValue(h, e, ctx, 'moulin.roue')).toBe('normale')
    expect(viewValue(h, e, ctx, 'roue-de-rechange')).toBe('libre')
    e = suivre(e, [{ type: 'dormir' }, { type: 'dormir' }, ...va('riviere.rive-ouest')])
    expect(e.faits['pont.etat']).toBe('repare')
  })

  it('solution E : le bateau à la marée haute, puis la navette dans les deux sens', () => {
    let e = suivre(start(h, newGame(h, 'owl', 1), ctx), [...PROLOGUE, ...va('village.place', 'port.quai', 'port.ponton'), j('au-ponton', 'quatre-heures')])
    expect(e.moment).toBe('apres-midi')
    e = suivre(e, [j('choisir-qui-conduit', 'perle'), j('larguer-l-amarre', 'larguee')])
    expect(e.lieu).toBe('foret.plage-est')
    expect(e.faits['perle.a-conduit-plume']).toBe(true)
    expect(viewValue(h, e, ctx, 'riviere.resolue')).toBe(true)
    e = suivre(e, [{ type: 'attendre', jusqua: 'soir' }])
    expect(listActions(h, e, ctx)).toContainEqual({ type: 'attendre', jusqua: 'maree-haute' })
    e = suivre(e, [{ type: 'attendre', jusqua: 'maree-haute' }, j('navette-retour', 'part')])
    expect([e.lieu, e.jour]).toEqual(['port.ponton', 3])
  })

  it('solution D : les grottes avec Mamie Bérénice, puis le retour sans elle ni lumière', () => {
    let e = suivre(start(h, newGame(h, 'owl', 1), ctx), [...PROLOGUE, ...va('village.place', 'riviere.rive-ouest', 'grottes.entree'), j('entree-des-grottes', 'trois')])
    expect(e.avec).toBe('mamie-berenice')
    e = suivre(e, [...va('grottes.galerie'), j('la-galerie', 'sortie')])
    expect([e.lieu, e.avec, e.faits['mamie.a-guide-plume']]).toEqual(['foret.lisiere', null, true])
    e = suivre(e, va('grottes.galerie', 'grottes.entree', 'riviere.rive-ouest', 'grottes.entree', 'grottes.galerie', 'foret.lisiere'))
    expect(e.sait).toContain('indice.tache-violette')
  })

  it('solution C : le radeau avec la corde du capitaine, puis le pont réparé quand même', () => {
    const avecCorde: Action[] = [...PROLOGUE.slice(0, -1), ...va('village.place', 'port.quai', 'port.bout-du-quai'), j('lettre-du-filet', 'trouvee'), j('remettre.l8', 'donnee'), ...va('port.quai', 'village.place', 'village.poste'), j('fin-du-prologue', 'dormir')]
    let e = suivre(start(h, newGame(h, 'owl', 1), ctx), avecCorde)
    expect(e.sacoche).toContain('corde')
    e = suivre(e, [...va('village.place', 'riviere.rive-ouest', 'riviere.berge-aux-saules'), j('berge-aux-saules')])
    for (let i = 0; i < 4; i++) e = suivre(e, [j('poser-un-tronc', 'pose')])
    expect(listActions(h, e, ctx).some((a) => a.type === 'jouer' && a.moment === 'attacher-avec-des-lianes')).toBe(false)
    e = suivre(e, [j('attacher-avec-la-corde', 'serre'), j('pousser-le-radeau', 'a-l-eau'), ...va('riviere.rive-est', 'riviere.berge-aux-saules', 'riviere.rive-ouest'), j('lire-la-notice')])
    for (let i = 0; i < 5; i++) e = suivre(e, [j('prendre-une-planche', 'prise'), j('poser-une-planche', 'bonne')])
    expect([e.faits.radeau, e.faits['pont.etat']]).toEqual(['au-ponton', 'repare'])
  })
})

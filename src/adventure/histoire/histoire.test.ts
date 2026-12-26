import { describe, expect, it } from 'vitest'
import { COMPANIONS } from '../../data/companions'
import { ITEMS } from '../../data/wardrobe'
import { listActions, play, start } from '../noyau/actions'
import { newGame, viewValue } from '../noyau/etat'
import type { Action, Contexte, Etat, Histoire } from '../noyau/types'
import { verify, type Jeu } from '../noyau/verificateur'
import { casesOf, expectedCase, issueAt, type Geste } from '../noyau/gestes'
import { sceneOf, screenProblems } from '../noyau/scene'
import { mayBeSpoken } from '../noyau/voix'
import { CHANTIER_A_TROIS } from './chantier'
import { AVENTURE } from './index'
import { LETTRES } from './monde'

const JEU: Jeu = { compagnons: COMPANIONS.map((c) => c.id), vestiaire: ITEMS.map((i) => i.id) }
const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [] }
const h = AVENTURE

describe('fiches du prologue et du pont : le vérificateur', () => {
  it('passe sur toutes les fiches', () => {
    expect(verify(h, JEU).erreurs).toEqual([])
  })

  it('liste ce qui reste à écrire, sans rien inventer', () => {
    const manques = verify(h, JEU).manques
    // 10 textes, et l'étiquette de la sixième boîte aux lettres de la rue (les fiches ne nomment que cinq habitants).
    // Les répliques des habitants, de Rosalie, du capitaine et de Barnabé (V7 à V18) sont écrites depuis le 21/12.
    // Le pont, lot PF2 (21/12) : la réplique du bouleau, la scène du pont reconstruit et le vieux plan court sont proposés.
    // La rive est, lot RM (21/12) : les textes des deux lettres de la rive est, et la nuit de tempête (deux entrées).
    // La nuit de tempête, lot TM (21/12) : les mots d'appel et des aides, les nouvelles de Margot, les étapes du nœud,
    // la gazette du matin (les deux entrées « nuit de tempête » de la rive est sont écrites).
    // Lot CR4 (22/12) : la première gazette (sa question, sa version longue) et l'accroche après « Là-haut » sont écrites.
    // Lot CR7 (22/12) : les textes des deux lettres de la rive est sont écrits.
    // Le chapitre « Là-haut », lot MM (22/12) : l'accroche du chapitre suivant (le mystère).
    // La nuit simplifiée, lot CR3 (22/12) : les quatre entrées de la nuit de tempête sont écrites (textes relus 1 à 48, 59 à 62).
    expect(manques.length).toBe(6)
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
    ['une faute de frappe dans un fait', (x) => { moment(x, 'proposer-la-passe').si = { fait: 'barage', vaut: 'ferme' } }, /fait inconnu : barage/],
    ['un pont réparé qui se défait', (x) => { moment(x, 'passerelle-des-castors').pas.push({ t: 'effets', effets: [{ mettre: 'pont.etat', a: 'emporte' }] }) }, /ne se défait jamais/],
    ['la voix qui lit la notice', (x) => { moment(x, 'lire-la-notice').pas.unshift({ t: 'dit', qui: 'augustin', texte: 'D’abord la planche de Léo. Puis celle de Lola. Ensuite Lili, puis Lino. Lulu va en dernier.' }) }, /dit à voix haute/],
    ['une version qui change les faits', (x) => { const d = x.defis.find((y) => y.id === 'notice-du-pont'); if (d) d.versions.P3 = { texte: 'D’abord la planche de Léo. Puis celle de Lola. Ensuite Lili. Lulu va en dernier.' } }, /mêmes faits/],
    ['une arrivée qui demande de réussir un défi', (x) => { moment(x, 'arrivee').pas.unshift({ t: 'defi', defi: 'indices-de-margot' }) }, /défi à réussir/],
    ['une lettre dont la bonne case n’existe pas', (x) => { const e = x.elements.find((y) => y.id === 'casier-de-tri'); if (e) e.cases = e.cases?.filter((c) => c.id !== 'hector') }, /n’est pas une case de casier-de-tri/],
    ['des cases écrites comme l’enveloppe', (x) => { const e = x.elements.find((y) => y.id === 'boites-aux-lettres'); if (e) e.ecriture = 'attachee' }, /comparer sans lire/],
    ['deux cases du même nom', (x) => { const e = x.elements.find((y) => y.id === 'casier-de-tri'); if (e) e.cases = [...(e.cases ?? []), { id: 'mila', etiquette: 'Mila' }] }, /deux cases portent le même nom/],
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
  // Celle du port aussi se trouve avant la fin (Jérémie, 23/12) ; la remettre n'est pas compté ici.
  ...va('village.place', 'port.quai'),
  j('lettre-des-caisses', 'trouvee'),
  ...va('village.place', 'village.poste'),
  j('tournee-finie', 'fini'),
  j('fin-du-prologue', 'ouvert'),
  // Le soir, l'enfant trouve l'auberge sur la place (Jérémie, 23/12).
  ...va('village.place'),
  j('a-l-auberge', 'trouvee'),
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
    let e = suivre(start(h, newGame(h, 'owl', 1), ctx), [...PROLOGUE, j('gazette-1', 'pont'), ...va('riviere.rive-ouest'), j('la-dispute'), j('lire-la-notice')])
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
    let e = suivre(start(h, newGame(h, 'dino', 1), dino), [...PROLOGUE, ...va('riviere.rive-ouest'), j('la-dispute'), j('lire-la-notice'), j('prendre-une-planche', 'prise'), j('prendre-une-planche', 'prise')], dino)
    expect(e.mains).toEqual(['planche', 'planche'])
    e = suivre(e, [j('poser-une-planche', 'bonne'), j('poser-une-planche', 'bonne')], dino)
    expect(e.faits['pont.planches']).toBe(2)
  })

  it('solution B : les fagots, le barrage d’après le plan, la passerelle, le moulin qui ralentit ; le pont est fermé', () => {
    let e = suivre(start(h, newGame(h, 'owl', 1), ctx), [...PROLOGUE, ...va('riviere.rive-ouest'), j('la-dispute'), ...va('riviere.hutte'), j('chez-firmin')])
    e = suivre(e, [j('poser-un-fagot', 'sureau'), j('poser-un-fagot', 'saule'), j('poser-un-fagot', 'saule'), j('poser-un-fagot', 'saule'), j('le-plan-du-barrage')])
    e = suivre(e, ['poutre', 'fagots', 'boue', 'pierres'].map((x) => j(`monter.${x}`, 'bien-place')))
    expect([e.faits.passerelle, e.faits.barrage, e.faits['riviere.voie']]).toEqual([true, 'ferme', 'firmin'])
    expect(viewValue(h, e, ctx, 'moulin.roue')).toBe('normale')
    e = suivre(e, [...va('riviere.rive-ouest', 'riviere.rive-est'), { type: 'dormir' }, ...va('riviere.rive-ouest')])
    expect(viewValue(h, e, ctx, 'moulin.roue')).toBe('lente')
    expect(e.journal.some((x) => x.source === 'le-moulin-ralentit')).toBe(true)
    // Les poutres sont au barrage : plus de notice, plus de passe à proposer.
    expect(listActions(h, e, ctx).some((a) => a.type === 'jouer' && ['lire-la-notice', 'proposer-la-passe'].includes(a.moment))).toBe(false)
  })

  it('la passe : le grenier d’abord, le plan recollé, puis le pont partagé', () => {
    let e = suivre(start(h, newGame(h, 'owl', 1), ctx), [...PROLOGUE, ...va('riviere.rive-ouest', 'riviere.grenier'), j('au-grenier')])
    for (const fin of ['lin', 'viere', 'se', 'rage', 'tes', 'min']) e = suivre(e, [j(`recoller.${fin}`, 'recolle')])
    expect(e.sait).toEqual(expect.arrayContaining(['passe-a-eau', 'indice.passages-sous-le-moulin']))
    e = suivre(e, [...va('riviere.rive-ouest'), j('la-dispute'), j('proposer-la-passe', 'une-passe'), ...CHANTIER_A_TROIS.flatMap((p) => [...va(p.lieu), j(p.plan), ...p.etapes.map((x) => j(`chantier.${x.bon}`, x.bon))])])
    expect([e.faits['riviere.voie'], e.faits.barrage, e.faits['voisins.reconcilies'], e.faits['pont.etat']]).toEqual(['partagee', 'avec-passe', true, 'repare'])
    expect(viewValue(h, e, ctx, 'train.roule')).toBe(false)
    e = suivre(e, [{ type: 'dormir' }])
    expect(viewValue(h, e, ctx, 'moulin.roue')).toBe('normale')
    expect(listActions(h, e, ctx).some((a) => a.type === 'jouer' && ['lire-la-notice', 'chez-firmin'].includes(a.moment))).toBe(false)
  })

  it('solution E : le bateau à la marée haute, puis la navette dans les deux sens', () => {
    let e = suivre(start(h, newGame(h, 'owl', 1), ctx), [...PROLOGUE, ...va('port.quai', 'port.ponton'), j('au-ponton', 'quatre-heures')])
    expect(e.moment).toBe('apres-midi')
    e = suivre(e, [j('choisir-qui-conduit', 'perle'), j('larguer-l-amarre', 'larguee')])
    // Lot RM : la première fois, le sentier de la crique mène à la halte ; on redescend ensuite à la crique.
    expect(e.lieu).toBe('riviere.rive-est')
    expect(e.sacoche).toContain('lettre.gisele')
    e = suivre(e, va('foret.lisiere', 'foret.plage-est'))
    expect(e.faits['perle.a-conduit-plume']).toBe(true)
    expect(viewValue(h, e, ctx, 'riviere.resolue')).toBe(true)
    // Lot TM : le soir, Margot annonce la tempête ; Plume rentre à la poste (le bateau des loutres la ramène).
    e = suivre(e, [{ type: 'attendre', jusqua: 'soir' }])
    expect([e.lieu, e.faits['tempete.commencee']]).toEqual(['village.poste', true])
    // La navette, dans les deux sens, le lendemain.
    e = suivre(e, [{ type: 'dormir' }, ...va('village.place', 'port.quai', 'port.ponton')])
    expect(e.faits['tempete.passee']).toBe(true)
    expect(listActions(h, e, ctx)).toContainEqual({ type: 'attendre', jusqua: 'maree-haute' })
    e = suivre(e, [{ type: 'attendre', jusqua: 'maree-haute' }, j('navette-aller', 'part')])
    expect(e.lieu).toBe('foret.plage-est')
    e = suivre(e, [j('navette-retour', 'part')])
    expect([e.lieu, e.jour]).toEqual(['port.ponton', 3])
  })

  it('solution D : les grottes avec Mamie Bérénice, puis le retour sans elle ni lumière', () => {
    let e = suivre(start(h, newGame(h, 'owl', 1), ctx), [...PROLOGUE, ...va('riviere.rive-ouest', 'grottes.entree'), j('entree-des-grottes', 'trois')])
    expect(e.avec).toBe('mamie-berenice')
    e = suivre(e, [...va('grottes.galerie'), j('la-galerie', 'sortie')])
    // Lot RM : la première fois, de la lisière, Plume rejoint la halte.
    expect([e.lieu, e.avec, e.faits['mamie.a-guide-plume']]).toEqual(['riviere.rive-est', null, true])
    e = suivre(e, va('foret.lisiere', 'grottes.galerie', 'grottes.entree', 'riviere.rive-ouest', 'grottes.entree', 'grottes.galerie', 'foret.lisiere'))
    expect(e.sait).toContain('indice.tache-violette')
  })

  it('solution C : le radeau avec la corde du capitaine, puis le pont réparé quand même', () => {
    const avecCorde: Action[] = [...PROLOGUE.slice(0, -4), ...va('village.place', 'port.quai', 'port.bout-du-quai'), j('lettre-du-filet', 'trouvee'), j('remettre.l8', 'donnee'), ...va('port.quai', 'village.place', 'village.poste'), j('tournee-finie', 'fini'), j('fin-du-prologue', 'ouvert'), ...va('village.place'), j('a-l-auberge', 'trouvee')]
    let e = suivre(start(h, newGame(h, 'owl', 1), ctx), avecCorde)
    expect(e.sacoche).toContain('corde')
    e = suivre(e, [...va('riviere.rive-ouest', 'riviere.berge-aux-saules'), j('berge-aux-saules')])
    const peut = (m: string) => listActions(h, e, ctx).some((a) => a.type === 'jouer' && a.moment === m)
    // Le plan demande quatre troncs : ni trois, ni cinq (on en reprend un).
    for (const n of [1, 2, 3, 4, 5]) { e = suivre(e, [j('poser-un-tronc', 'pose')]); expect(peut('attacher-avec-la-corde'), `${n} troncs`).toBe(n === 4) }
    expect(peut('poser-un-tronc')).toBe(false)
    e = suivre(e, [j('reprendre-un-tronc', 'repris')])
    expect(listActions(h, e, ctx).some((a) => a.type === 'jouer' && a.moment === 'attacher-avec-des-lianes')).toBe(false)
    e = suivre(e, [j('attacher-avec-la-corde', 'serre'), j('pousser-le-radeau', 'a-l-eau'), ...va('riviere.rive-est', 'riviere.berge-aux-saules', 'riviere.rive-ouest'), j('la-dispute'), j('lire-la-notice')])
    for (let i = 0; i < 5; i++) e = suivre(e, [j('prendre-une-planche', 'prise'), j('poser-une-planche', 'bonne')])
    expect([e.faits.radeau, e.faits['pont.etat']]).toEqual(['au-ponton', 'repare'])
  })
})

describe('le casier et les boîtes aux lettres : des cases à lire', () => {
  const casesDe = (id: string) => h.elements.find((e) => e.id === id)?.cases ?? []
  const noms = (id: string) => casesDe(id).map((c) => c.etiquette ?? '')
  /** Nombre de lettres à changer pour passer d'un mot à l'autre. */
  const ecart = (a: string, b: string): number => {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)])
    for (let k = 1; k <= b.length; k++) d[0][k] = k
    for (let i = 1; i <= a.length; i++) for (let k = 1; k <= b.length; k++) d[i][k] = Math.min(d[i - 1][k] + 1, d[i][k - 1] + 1, d[i - 1][k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1))
    return d[a.length][b.length]
  }
  const paires = (l: string[]) => l.flatMap((a, i) => l.slice(i + 1).map((b) => [a, b] as const))

  it('six cases au casier, six boîtes dans la rue', () => {
    expect(noms('casier-de-tri')).toEqual(['Mila', 'Hector', 'Lucien', 'Rosalie', 'Augustin', 'Firmin'])
    expect(noms('boites-aux-lettres')).toEqual(['Mila', 'Lucien', 'Hector', 'Milo', 'Lucie', ''])
  })

  it('au casier, les noms sont très différents ; les pièges proches n’arrivent que dans la rue', () => {
    for (const [a, b] of paires(noms('casier-de-tri'))) expect(ecart(a, b), `${a} / ${b}`).toBeGreaterThanOrEqual(4)
    const proches = paires(noms('boites-aux-lettres').filter(Boolean)).filter(([a, b]) => ecart(a, b) <= 2).map((p) => p.join('/'))
    expect(proches).toEqual(['Mila/Milo', 'Lucien/Lucie'])
  })

  it('pour chaque lettre, seule la bonne case fait avancer, et une autre case n’est jamais punie', () => {
    const gestes = h.moments.flatMap((m) => m.pas.filter((p): p is Geste => p.t === 'geste' && p.defi === 'nom-sur-enveloppe').map((p) => ({ m, p })))
    expect(gestes.map((g) => g.m.id)).toEqual(['trier.l1', 'trier.l2', 'trier.l3', 'livrer.l1', 'livrer.l2', 'livrer.l3', 'livrer.l4', 'livrer.l5'])
    for (const { p } of gestes) {
      const bonne = expectedCase(h, p)
      expect(bonne).toBe(LETTRES[p.objet as string])
      for (const c of casesOf(h, p)) {
        const issue = p.issues.find((o) => o.id === issueAt(h, p, c.id))
        expect(Boolean(issue?.aide), `${p.objet} dans ${c.id}`).toBe(c.id !== bonne)
      }
      expect(() => issueAt(h, p, 'nulle-part')).toThrow()
    }
  })
})

describe('prêt pour l’écran : les fiches du prologue et du pont', () => {
  it('chaque moment que l’enfant choisit commence par quelque chose à toucher, dans son lieu', () => {
    expect(screenProblems(h)).toEqual([])
  })

  it('à la poste, après la sacoche : Barnabé, le bureau, le casier et ses six cases', () => {
    const e = suivre(start(h, newGame(h, 'owl', 1), ctx), PROLOGUE.slice(0, 3))
    const s = sceneOf(h, e, ctx)
    expect([s.lieu, s.personnages]).toEqual(['village.poste', ['barnabe']])
    // Lot EM : ce qui sert à l'enquête et au guet (mystere.ts), pas encore là pendant la tournée.
    const ENQUETE_RANGEE = [['panneau-des-suspects', 'absent', 4], ['loupe', 'rangee', 2], ['planche', 'cachee', 0], ['cachettes', 'rien', 0], ['lampe', 'allumee', 0], ['lettre-du-guet', 'absente', 0]]
    // Lot MM : le tableau d'enquête (absent jusqu'au matin d'après la tempête), le vieux meuble, la 2e lettre violette.
    // Lot TM : le grand plan de l'île (rangé jusqu'à la nuit de tempête) et la porte, d'où l'on part pendant les veilles.
    // Lot FM : le carnet de la fête, les cartons et la carte postale, rangés ou absents jusqu'au jour de la fête.
    expect(s.elements.map((x) => [x.id, x.etat, x.cases.length])).toEqual([['casier-de-tri', 'vide', 6], ['tiroir-du-casier', 'ferme', 0], ['bureau', 'range', 0], ['plan-de-l-ile', 'range', 3], ['porte-de-la-poste', 'porte', 0], ['fenetre-de-la-poste', 'fenetre', 0], ['tableau-d-enquete', 'absent', 3], ['vieux-meuble', 'vieux-meuble', 0], ['lettre-par-terre', 'absente', 0], ...ENQUETE_RANGEE, ['carnet-ouvert', 'range', 0], ['cartons-d-invitation', 'absents', 0], ['carte-affichee', 'absente', 0]])
    expect(s.moments).toEqual([{ id: 'trier.l1', ancre: 'casier-de-tri' }, { id: 'colis-de-milo', ancre: 'barnabe' }])
    expect(s.sorties).toEqual([{ vers: 'village.place' }])
  })

  it('aucune réplique ne contient une phrase à lire, et chaque texte à lire est refusé à la voix', () => {
    const dits = h.moments.flatMap((m) => m.pas.flatMap((p) => (p.t === 'dit' ? [p.texte] : p.t === 'geste' ? p.issues.flatMap((o) => (o.dit ? [o.dit.texte] : [])) : [])))
    expect(dits.length).toBeGreaterThan(25)
    expect(dits.filter((t) => !mayBeSpoken(h, t))).toEqual([])
    const aLire = h.defis.flatMap((d) => Object.values(d.versions).flatMap((v) => (v?.texte ? [v.texte] : []))).filter((t) => t.split(' ').length >= 3)
    expect(aLire.length).toBeGreaterThan(20)
    expect(aLire.filter((t) => mayBeSpoken(h, t))).toEqual([])
  })
})

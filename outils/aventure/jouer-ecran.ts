import { mkdir, writeFile } from 'node:fs/promises'
import { chromium, type Page } from 'playwright'
import { COURRIER_D_ESSAI, trialMailOf } from '../../src/adventure/courrier/essai'
import { mailStatus } from '../../src/adventure/courrier/fiches'
import { contextOf, ESSAI_COURRIER, HISTOIRE as H } from '../../src/adventure/ecran/partie'
import { begin, listActions, play, step, waiting, waitLabel } from '../../src/adventure/noyau/actions'
import { indexOf } from '../../src/adventure/noyau/etat'
import { search } from '../../src/adventure/noyau/explorer'
import { casesOf, expectedCase } from '../../src/adventure/noyau/gestes'
import { sceneOf } from '../../src/adventure/noyau/scene'
import { dictatedWord, textToShow } from '../../src/adventure/noyau/textes'
import type { Action, Contexte, Etat } from '../../src/adventure/noyau/types'
import { AIDES } from '../../src/adventure/noyau/voix'
import { ADVENTURE_TRIAL_KEY, sanitizeAdventure } from '../../src/adventure/sauvegarde'
import { compareLetters } from '../../src/adventure/socle/aides'
import { dictableWords } from '../../src/adventure/socle/dictables'
import { SAVE_KEY, sanitize } from '../../src/state/store'

/**
 * Le robot qui joue sur l'écran d'essai, dans un vrai navigateur.
 *
 * Le moteur est déjà joué en entier par ses propres robots (sans écran). Ici,
 * c'est l'écran qui est mis à l'épreuve : chaque action du chemin est faite en
 * touchant la page, la partie que la page enregistre est relue après chaque
 * toucher et comparée à celle que le moteur prévoit, et tout ce que l'écran
 * montre encore « à écrire » ou « à construire » est relevé.
 *
 * Le chemin : la partie neuve, l'arrivée, puis le plus long tour (toutes les
 * lettres livrées) jusqu'à la fin du prologue. Avec `erreurs`, le robot se
 * trompe d'abord à chaque genre de geste, autant de fois qu'il y a d'aides.
 *
 * Avec `courrier` (la page est alors l'essai du courrier du jour) : le robot
 * reçoit le courrier d'essai, relit chaque lettre dans la sacoche, essaie
 * chaque refus qu'il croise (mauvais destinataire, mauvais endroit, mauvais
 * moment), puis fait les sept courriers, mot dicté compris.
 */

export interface Options {
  erreurs?: boolean
  /** Le jeu habituel a une dictée à deux étoiles : Barnabé peut dicter un mot. */
  etoiles?: boolean
  /** L'essai du courrier du jour au lieu du prologue. */
  courrier?: boolean
  taille?: string
  json?: string
  captures?: string
}

interface Ecran {
  n: number
  jour: number
  quand: string
  lieu: string
  genre: string
  moment?: string
  rang?: number
  /** Ce que l'enfant a devant lui. */
  texte: string
  /** Ce que l'écran dit lui-même ne pas savoir encore montrer. */
  manques: string[]
  /** Ce que le robot a touché, et si c'était visible sans faire défiler la page. */
  touche: string
  visible: boolean
}

const fini = (e: Etat) => e.faits.prologue === 'fini'
const livrees = (e: Etat) => new Set(e.journal.flatMap((x) => x.evenements).filter((x) => x.id === 'lettre.livree').map((x) => x.avec?.lettre)).size
const tri = (x: unknown): unknown => (Array.isArray(x) ? x.map(tri) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, tri(v)])) : x)
const pareil = (a: unknown, b: unknown) => JSON.stringify(tri(a)) === JSON.stringify(tri(b))
const att = (nom: string, valeur: string) => `[data-${nom}="${valeur.replace(/"/g, '\\"')}"]`

export async function jouer(adresse: string, o: Options): Promise<number> {
  const [largeur, hauteur] = (o.taille ?? '844x390').split('x').map(Number)
  const ix = indexOf(H)
  // Le navigateur du poste si Playwright n'a pas le sien (CHROMIUM=chemin).
  const navigateur = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {})
  const page = await navigateur.newPage({ viewport: { width: largeur, height: hauteur }, hasTouch: true })
  const erreursPage: string[] = []
  page.on('pageerror', (e) => erreursPage.push(String(e.message).slice(0, 300)))
  page.on('console', (m) => m.type() === 'error' && !/favicon|manifest|sw\.js|service worker/i.test(m.text()) && erreursPage.push(m.text().slice(0, 300)))

  // Le jeu habituel, lu seulement : sans étoiles (premier lancement), ou avec une dictée à deux étoiles.
  const jeu = sanitize({})
  if (o.etoiles && jeu.dictees[0]) jeu.progress = { [jeu.dictees[0].id]: { gauge: 100, challengeUnlocked: true, bestStars: 2, challengesDone: 1, words: {} } }
  if (o.etoiles) await page.addInitScript(([cle, texte]) => !localStorage.getItem(cle) && localStorage.setItem(cle, texte), [SAVE_KEY, JSON.stringify(jeu)])
  const etoiles = Object.fromEntries(Object.entries(jeu.progress).map(([id, p]) => [id, p.bestStars]))
  const graine = [...jeu.companion].reduce((n, c) => n + c.charCodeAt(0), 0)
  if (!!o.courrier !== ESSAI_COURRIER) throw new Error('L’option --courrier et la page ne vont pas ensemble.')
  const ctx: Contexte = contextOf({ compagnon: jeu.companion, etoiles, reglage: 'auto', ...(o.courrier ? trialMailOf(jeu.dictees, etoiles, {}, graine) : { dictables: dictableWords(jeu.dictees, etoiles, {}, graine) }) })
  const cle = o.courrier ? `${ADVENTURE_TRIAL_KEY}.courrier` : ADVENTURE_TRIAL_KEY

  await page.goto(adresse)
  await page.waitForSelector('.av')
  if (o.captures) await mkdir(o.captures, { recursive: true })

  const lire = async (): Promise<Etat> => {
    const brut = await page.evaluate((k) => localStorage.getItem(k), cle)
    const partie = brut ? sanitizeAdventure(JSON.parse(brut)).parties[ctx.compagnon] : undefined
    if (!partie) throw new Error('La page n’a enregistré aucune partie.')
    return partie
  }

  const ecrans: Ecran[] = []
  const ecarts: string[] = []
  const nonGlissables: string[] = []
  let touchers = 0

  /** Note ce que l'enfant a devant lui, puis touche `cible` (ou fait `geste`). Compare ensuite la page au moteur. */
  const coup = async (e: Etat, genre: string, cible: string, prevu: Etat | null, geste?: () => Promise<void>): Promise<Etat> => {
    const w = waiting(H, e, ctx)
    const vu = await page.evaluate((selecteur) => {
      const texte = (q: string) => [...document.querySelectorAll<HTMLElement>(q)].map((x) => x.innerText.trim()).filter(Boolean).join('\n')
      const el = document.querySelector(selecteur)
      const r = el?.getBoundingClientRect()
      return {
        texte: [texte('.av-gagne'), texte('.av-retour'), texte('main')].filter(Boolean).join('\n'),
        present: !!el,
        visible: !!r && r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth,
        compare: !!document.querySelector('.av-compare'),
        syllabes: !!document.querySelector('.av-lettre .av-syl-a'),
      }
    }, cible)
    if (!vu.present) throw new Error(`Rien à toucher pour « ${cible} » (${genre}, ${w?.moment.id ?? e.lieu}).\n${vu.texte}`)
    const manques: string[] = []
    for (const m of vu.texte.matchAll(/Texte à écrire : (.+)/g)) manques.push(`texte à écrire : ${m[1]}`)
    if (/enveloppe à écrire/.test(vu.texte)) manques.push('enveloppe sans texte')
    if (/sans nom/.test(vu.texte)) manques.push('case sans nom')
    for (const m of vu.texte.matchAll(/Réponse attendue \(([^)]+)\)/g)) manques.push(`défi sans réponse à l’écran (${m[1]}) : « Continuer » passe`)
    // Les aides ont une forme : deux textes côte à côte dès la deuxième, les syllabes en couleurs dès la troisième.
    if (/Aide [23] : /.test(vu.texte) && !vu.compare) manques.push('aide « comparer » sans forme')
    if (/Aide [34] : /.test(vu.texte) && !vu.syllabes) manques.push('aide « découper » sans forme')
    const n = ecrans.length + 1
    ecrans.push({ n, jour: e.jour, quand: e.moment, lieu: e.lieu, genre, ...(w ? { moment: w.moment.id, rang: w.rang } : {}), texte: vu.texte, manques, touche: cible, visible: vu.visible })
    if (o.captures) await page.screenshot({ path: `${o.captures}/${String(n).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 60 })
    if (geste) await geste()
    else {
      await page.locator(cible).first().click()
      touchers++
    }
    const apres = await lire()
    if (prevu && !pareil(apres, prevu)) ecarts.push(`écran ${n} (${genre}, ${w?.moment.id ?? e.lieu}) : la partie de la page n’est pas celle que le moteur prévoit`)
    return apres
  }

  /** Une lettre vers une case : glissée du doigt si la lettre et la case tiennent ensemble à l'écran, sinon touchée puis posée. */
  const versCase = (caseId: string, glisser: boolean, ou: string) => async () => {
    const lettre = page.locator('.av-lettre')
    const cible = page.locator(`.av-cible ${att('case', caseId)}`)
    const [a, b] = [await lettre.boundingBox(), await cible.boundingBox()]
    const dedans = (r: typeof a) => !!r && r.y >= 0 && r.y + r.height <= hauteur && r.x >= 0 && r.x + r.width <= largeur
    if (!dedans(a) || !dedans(b)) nonGlissables.push(ou)
    if (glisser && a && b && dedans(a) && dedans(b)) {
      await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
      await page.mouse.down()
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 })
      await page.mouse.up()
      touchers++
    } else {
      // Après une erreur, la lettre reste choisie : il suffit de toucher une autre case.
      const prise = (await lettre.getAttribute('aria-pressed')) === 'true'
      if (!prise) await lettre.click()
      await cible.click()
      touchers += prise ? 1 : 2
    }
  }

  const dejaTrompe = new Set<string>()
  let glisse = false

  /** Déroule à l'écran ce qui est en cours, avec `reponses` pour les gestes et les choix. */
  const derouler = async (depart: Etat, reponses: string[]): Promise<Etat> => {
    let e = depart
    const reste = [...reponses]
    for (let garde = 0; garde < 500; garde++) {
      const w = waiting(H, e, ctx)
      if (!w) return e
      const { pas } = w
      if (pas.t === 'geste' || pas.t === 'choix') {
        const issues = pas.t === 'geste' ? pas.issues : []
        const aide = issues.find((x) => x.aide && w.reponses.includes(x.id))
        const juste = reste.shift() ?? w.reponses.find((r) => !issues.find((x) => x.id === r)?.aide)
        if (!juste) throw new Error(`Aucune réponse possible : ${w.moment.id}`)
        const bonne = pas.t === 'geste' ? expectedCase(H, pas) : null
        const genreDeGeste = pas.t === 'geste' ? `${pas.geste} sur ${pas.sur}` : 'choix'
        // Se tromper d'abord, une fois par genre de geste, autant de fois qu'il y a d'aides (et une de plus : la dernière aide reste).
        if (o.erreurs && aide && !dejaTrompe.has(genreDeGeste) && w.aides === 0) {
          dejaTrompe.add(genreDeGeste)
          for (let k = 0; k <= AIDES.length; k++) {
            if (bonne === null) {
              e = await coup(e, 'erreur', `.av-geste ${att('issue', aide.id)}`, step(H, e, ctx, aide.id))
              // Un refus : le moment s'est arrêté là, l'enfant a de nouveau la main.
              if (!e.enCours) return e
            } else {
              // La case qui ressemble le plus à la bonne (Mila, Milo) : l'erreur qu'un enfant ferait.
              const toutes = casesOf(H, pas as Extract<typeof pas, { t: 'geste' }>)
              const juste = toutes.find((c) => c.id === bonne)?.etiquette ?? ''
              const proche = (c: { etiquette?: string }) => compareLetters(juste, c.etiquette ?? '').a.filter((x) => !x.autre).length
              const fausse = toutes.filter((c) => c.id !== bonne).sort((x, y) => proche(y) - proche(x))[0]
              if (!fausse) break
              e = await coup(e, 'erreur', '.av-lettre', step(H, e, ctx, aide.id), versCase(fausse.id, false, w.moment.id))
            }
          }
        }
        if (pas.t === 'choix') e = await coup(e, 'choix', `.av-choix ${att('issue', juste)}`, step(H, e, ctx, juste))
        else if (bonne === null) e = await coup(e, 'geste', `.av-geste ${att('issue', juste)}`, step(H, e, ctx, juste))
        else {
          const visee = issues.find((x) => x.id === juste)?.aide ? casesOf(H, pas as Extract<typeof pas, { t: 'geste' }>).find((c) => c.id !== bonne)?.id : bonne
          if (!visee) throw new Error(`Aucune case à viser : ${w.moment.id}`)
          e = await coup(e, 'geste', '.av-lettre', step(H, e, ctx, juste), versCase(visee, !glisse, w.moment.id))
          glisse = true
        }
        continue
      }
      const mot = pas.t === 'defi' ? dictatedWord(H, e, pas.defi) : null
      if (mot !== null) {
        // Un mot dicté : écrit au clavier, faux d'abord si l'on veut voir le conseil, puis juste.
        if (o.erreurs) {
          e = await coup(e, 'dictée', '.av-dictee', e, async () => {
            await page.keyboard.type(`${mot.slice(0, -1)}z`)
            await page.keyboard.press('Enter')
            await page.waitForSelector('.av-conseil')
            touchers += mot.length + 1
          })
          await page.getByRole('button', { name: 'Tout effacer' }).click()
          touchers++
        }
        e = await coup(e, o.erreurs ? 'dictée, après une erreur' : 'dictée', '.av-dictee', e, async () => {
          await page.keyboard.type(mot)
          await page.keyboard.press('Enter')
          touchers += mot.length + 1
        })
        e = await coup(e, 'dictée réussie', '.av-dictee .av-continuer', step(H, e, ctx))
        continue
      }
      e = await coup(e, pas.t, '.av-suite .av-continuer', step(H, e, ctx))
    }
    throw new Error('Moment sans fin à l’écran')
  }

  /** Fait une action du chemin en touchant l'écran. */
  const agir = async (e: Etat, a: Action): Promise<Etat> => {
    if (a.type === 'aller') return coup(e, 'libre', `.av-sorties ${att('vers', a.vers)}`, begin(H, e, ctx, a))
    if (a.type !== 'jouer') {
      const bouton = waitLabel(H, a)
      return coup(e, 'libre', '.av-temps', begin(H, e, ctx, a), async () => {
        await page.locator('.av-temps', { hasText: bouton }).first().click()
        touchers++
      })
    }
    const scene = sceneOf(H, e, ctx)
    const ancre = scene.moments.find((m) => m.id === a.moment)?.ancre ?? null
    const plusieurs = ancre !== null && scene.moments.filter((m) => m.ancre === ancre).length > 1
    const prevu = begin(H, e, ctx, a)
    let suivant: Etat
    if (ancre === null) suivant = await coup(e, 'libre', att('moment', a.moment), prevu)
    else if (!plusieurs) suivant = await coup(e, 'libre', att('ancre', ancre), prevu)
    else {
      await coup(e, 'libre', att('ancre', ancre), e)
      suivant = await coup(e, 'libre, plusieurs moments au même endroit', att('moment', a.moment), prevu)
    }
    return derouler(suivant, a.branches)
  }

  // ─── L'essai du courrier du jour ──────────────────────────────────
  const faits = (x: Etat) => mailStatus(COURRIER_D_ESSAI, x.journal).faits.length
  const refusEssayes = new Set<string>()
  const lettresRelues = new Set<string>()

  /** Ce que l'enfant peut essayer ici sans que rien ne change : chaque refus du courrier, une fois. */
  const essayerLesRefus = async (depart: Etat): Promise<Etat> => {
    let e = depart
    for (const a of listActions(H, e, ctx)) {
      if (a.type !== 'jouer' || refusEssayes.has(a.moment) || !/^(refuser|chercher|suivre)\./.test(a.moment) || !pareil(play(H, e, ctx, a), e)) continue
      refusEssayes.add(a.moment)
      e = await agir(e, a)
      if (!pareil(e, depart)) ecarts.push(`refus ${a.moment} : la partie a changé`)
      if (!(await page.locator('.av-retour .av-a-ecrire').count())) ecarts.push(`refus ${a.moment} : l’écran ne dit rien après le refus`)
    }
    return e
  }

  /** Chaque lettre de la sacoche se déplie d'un toucher et montre son texte, celui que la partie a gardé. */
  const relireLaSacoche = async (e: Etat) => {
    for (const objet of e.sacoche) {
      const defi = ix.objets.get(objet)?.defi
      if (!defi || lettresRelues.has(objet)) continue
      lettresRelues.add(objet)
      const attendu = textToShow(H, e, defi, ctx.version ?? 'P1')?.texte
      await coup(e, 'relire une lettre de la sacoche', `.av-sac ${att('objet', objet)}`, e)
      const montre = await page.locator(att('papier', objet)).innerText().catch(() => null)
      if (montre?.trim() !== attendu) ecarts.push(`lettre ${objet} : la sacoche montre « ${montre} » au lieu de « ${attendu} »`)
      if (e.textes[`${defi}#texte`] !== attendu) ecarts.push(`lettre ${objet} : son texte n’est pas gardé dans la partie`)
      await coup(e, 'replier la lettre', `.av-sac ${att('objet', objet)}`, e)
    }
  }

  const jouerLeCourrier = async (): Promise<number> => {
    // La page s'ouvre devant le courrier du jour.
    let e = await derouler(await lire(), [])
    const chemin = search(H, ctx, { depuis: e, but: (x) => faits(x) === COURRIER_D_ESSAI.length, jourMax: e.jour + 2, limite: 300_000 })
    if (!chemin) throw new Error('Aucun chemin pour faire tout le courrier d’essai')
    for (const a of chemin) {
      await relireLaSacoche(e)
      e = await essayerLesRefus(e)
      e = await agir(e, a)
    }
    await coup(e, 'libre, après le courrier', '.av', null, async () => {})
    const { arrives, faits: finis } = mailStatus(COURRIER_D_ESSAI, e.journal)
    console.log(`Courrier d’essai : ${arrives.length} arrivés, ${finis.length} faits sur ${COURRIER_D_ESSAI.length}, jour ${e.jour} (${e.moment}). Lettres relues dans la sacoche : ${lettresRelues.size}. Refus essayés : ${refusEssayes.size} (${[...refusEssayes].join(', ')}).`)
    return finis.length === COURRIER_D_ESSAI.length ? 0 : 1
  }

  let code = 0
  let e = await lire()
  try {
    if (o.courrier) code = await jouerLeCourrier()
    else {
    // L'arrivée (ce qui se lance tout seul), puis le tour le plus long : toutes les lettres, jusqu'à la fin du prologue.
    e = await derouler(e, [])
    const lettres = new Set([...ix.objets.keys()].filter((id) => id.startsWith('lettre'))).size
    let chemin: Action[] | null = null
    for (let n = lettres; n >= 5 && !chemin; n--) chemin = search(H, ctx, { depuis: e, but: (x) => fini(x) && livrees(x) >= n, jourMax: 2, limite: 200_000 })
    if (!chemin) throw new Error('Aucun chemin vers la fin du prologue')
    for (const a of chemin) e = await agir(e, a)
    await coup(e, 'libre, après la fin', '.av', null, async () => {})
    console.log(`Fin du prologue : ${fini(e) ? 'oui' : 'NON'}, ${livrees(e)} lettres livrées, jour ${e.jour} (${e.moment}), ${e.lieu}.`)
    if (!fini(e)) code = 1
    // Après la fin : tout ce qui reste à jouer dans ce qui est livré (le journal du lendemain), tant qu'il reste un moment jamais joué.
    const joues = (x: Etat) => new Set(x.journal.map((l) => l.source))
    const restants = (x: Etat) => H.moments.filter((m) => !m.auto && m.fois === 'une' && !joues(x).has(m.id)).map((m) => m.id)
    for (let garde = 0; garde < 20 && restants(e).length; garde++) {
      const avant = restants(e).length
      const suite = search(H, ctx, { depuis: e, but: (x) => restants(x).length < avant, jourMax: e.jour + 2, limite: 50_000 })
      if (!suite) break
      for (const a of suite) e = await agir(e, a)
    }
    const scene = sceneOf(H, e, ctx)
    console.log(`Moments jamais joués à la fin : ${restants(e).join(', ') || 'aucun'}. Jour ${e.jour} (${e.moment}), ${e.lieu}.`)
    console.log(`L’écran propose encore : ${[...scene.moments.map((m) => m.id), ...scene.sorties.map((s) => `aller ${s.vers}`), ...scene.attentes.map((x) => x.bouton)].join(' ; ') || 'rien'}.`)
    }
  } catch (x) {
    console.error(String(x instanceof Error ? x.message : x))
    code = 1
  }
  await navigateur.close()

  // ─── Le relevé ────────────────────────────────────────────────────
  const parGenre = new Map<string, number>()
  for (const x of ecrans) parGenre.set(x.genre, (parGenre.get(x.genre) ?? 0) + 1)
  const manques = new Map<string, Set<string>>()
  for (const x of ecrans) for (const m of x.manques) manques.set(m, (manques.get(m) ?? new Set()).add(x.moment ?? x.lieu))
  const caches = ecrans.filter((x) => !x.visible && x.touche !== '.av')
  console.log(`${ecrans.length} écrans, ${touchers} touchers, fenêtre ${largeur} × ${hauteur}. ${[...parGenre].map(([g, n]) => `${g} : ${n}`).join(' ; ')}.`)
  console.log(`\nÉcarts entre la page et le moteur : ${ecarts.length}`)
  for (const x of ecarts) console.log(`  ${x}`)
  console.log(`Erreurs de la page : ${erreursPage.length}`)
  for (const x of new Set(erreursPage)) console.log(`  ${x}`)
  console.log(`\nCe que l’écran ne sait pas encore montrer : ${manques.size}`)
  for (const [m, ou] of [...manques].sort(([a], [b]) => a.localeCompare(b))) console.log(`  ${m}  [${[...ou].join(', ')}]`)
  console.log(`\nÀ toucher hors de l’écran (il faut faire défiler) : ${caches.length} écrans sur ${ecrans.length}`)
  const ouCaches = new Map<string, number>()
  for (const x of caches) ouCaches.set(`${x.genre} ${x.moment ?? x.lieu}`, (ouCaches.get(`${x.genre} ${x.moment ?? x.lieu}`) ?? 0) + 1)
  for (const [k, n] of ouCaches) console.log(`  ${k} : ${n}`)
  console.log(`Lettre et case qui ne tiennent pas ensemble à l’écran (glisser impossible) : ${new Set(nonGlissables).size} moments${nonGlissables.length ? ` [${[...new Set(nonGlissables)].join(', ')}]` : ''}`)
  if (o.json) await writeFile(o.json, JSON.stringify({ taille: [largeur, hauteur], touchers, ecarts, erreursPage, nonGlissables: [...new Set(nonGlissables)], ecrans }, null, 1))
  return code || (ecarts.length || erreursPage.length ? 1 : 0)
}

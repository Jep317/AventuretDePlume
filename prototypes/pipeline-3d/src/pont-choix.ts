// Au pont, le choix annoncé (Jérémie, 21/12) : des boutons écrits, tous pareils, aucun n'est « la bonne réponse ».
import { Quaternion, Vector3 } from 'three'
import { evalCondition } from '../../../src/adventure/noyau/etat'
import type { Option } from './boutons'
import { EAU } from './riviere-relief'
import type { PagePont } from './pont-page'

export function monterChoix(page: PagePont) {

  // ─── Le choix annoncé (revu 21/12, puis 26/12) : des boutons écrits, avec le visage de chacun ; aucun n'est « la bonne réponse » ───
  /** Ce que le moteur ouvre : aider Augustin (la notice), aider Firmin (sa hutte), partager les poutres (la passe,
   *  seulement avec le vieux plan recollé), ou aucun des deux (`autreSolution`, sinon la rive reste libre). */
  function optionsDuChoix(): Option[] {
    const o: Option[] = [], V = page.VISAGES, G = page.GUIDE, a = page.ailleurs()
    if (page.propose('lire-la-notice')) o.push({ id: 'jouer:lire-la-notice', texte: 'Aider Augustin\nRéparer le pont', visages: [V.augustin], montrer: page.montrerEnDisant(G.pourAugustin) })
    const chezFirmin = page.ix.moments.get('chez-firmin')!
    if (!page.joue('chez-firmin') && evalCondition(page.H, page.etat, page.ctx, chezFirmin.si!)) o.push({ id: 'aller:riviere.hutte', texte: 'Aider Firmin\nRefaire le barrage', visages: [V.firmin], montrer: page.montrerEnDisant(G.pourFirmin) })
    if (page.propose('proposer-la-passe')) o.push({ id: 'jouer:proposer-la-passe', texte: 'Les deux\nPartager les poutres', visages: [V.augustin, V.firmin], montrer: page.montrerEnDisant(G.passe) })
    o.push(page.voie() === 'aucune' && a.t.length ? { id: 'aucun', texte: 'Aucun des deux\nChercher une autre idée' } : { id: 'pas-encore', texte: 'Pas encore' })
    return o
  }
  const P2 = (page.ix.moments.get('la-dispute')!.pas.find((x) => x.t === 'dit' && x.cle === 'P2') as { qui: string; texte: string })
  const poser = (d: { qui: string; texte: string }) => { const p = page.dire(d.qui, d.texte, true); page.voix.libre(p); return p }
  let ouvert: string[] = []
  /** Les boutons viennent avec la question, pas après elle ; à qui attend, elle se redit (Jérémie, 26/12). `dejaDit` : elle vient d'être posée. */
  async function choisirUneVoie(dejaDit: boolean): Promise<string> {
    for (let dit = dejaDit; ; dit = false) {
      void page.voir('poutres', 1.4)
      if (!dit) void poser(P2)
      const options = optionsDuChoix(), a = (id: string, objets: string[]) => (options.some((o) => o.id === id) ? [{ vers: id, objets, repere: false }] : [])
      ouvert = options.map((o) => o.id)
      const v = await page.attendreChoix([...a('jouer:lire-la-notice', ['perso:augustin']), ...a('aller:riviere.hutte', ['perso:firmin']), ...a('jouer:proposer-la-passe', ['poutres'])], options, page.relances(() => poser(page.GUIDE.lequel), () => poser(P2)))
      ouvert = []
      page.noter(`choix : ${v}`)
      if (v !== 'aucun') return v
      const w = await autreSolution()
      page.noter(`autre solution : ${w}`)
      if (w !== 'retour') return w
    }
  }
  /** Aucun des deux : le grenier, la berge, rester au pont, ou revenir au choix. */
  async function autreSolution(): Promise<string> {
    void page.voir('ou', 1.6)
    const a = page.ailleurs()
    if (a.grenier.length) {
      // Lola, à la lucarne, a entendu : elle dit où chercher.
      void page.gens.get('lola')!.vie.jouer('saluer')
      void poser(page.GUIDE.autreIdee)
    } else void poser(page.GUIDE.berge)
    const v = await page.attendreChoix(a.t, [...a.grenier, ...a.berge, { id: 'pas-encore', texte: page.BOUTONS.rester }, { id: 'retour', texte: '↩ Revenir' }], page.relances(() => poser(page.GUIDE.berge)))
    if (v.startsWith('aller:')) await page.revenirAuPont()
    return v
  }
  /** Voie B : les poutres de la dispute partent au barrage (22/12). Brindille et Copeau arrivent à la nage, font glisser
   *  chacun la sienne dans l'eau, et la remontent vers le pont ; Firmin plonge devant, Augustin les regarde partir. */
  async function emporterLesPoutres(): Promise<void> {
    page.tirage = false
    void page.voir('emporter', 1.6)
    await page.attendre(0.4)
    void page.gens.get('firmin')!.vie.jouer('joie')
    const aides = [['brindille', 'augustin'], ['copeau', 'firmin']] as const
    aides.forEach(([c], k) => page.amener(c, 'riviere.rive-ouest', new Vector3(-0.6, EAU, 6.4 + k), Math.PI, true))
    await Promise.all([page.firminALEau(), ...aides.map(([c, p]) => { const b = page.bout(p, 'bout.bas'); return page.nager(page.B(c), new Vector3(b.x + 0.55, EAU, b.z), 2.2) })])
    void page.nager(page.firmin, new Vector3(-0.25, EAU, 0.5), 4.0)
    page.tourner(page.augustin, new Vector3(-2, 0, 3))
    page.humeurs.set('augustin', { triste: 0.6 })
    page.monde.emportees = true
    await Promise.all(aides.map(async ([c, p], k) => {
      const o = page.M(`poutre.${p}`), b = page.B(c)
      const h = o.fiche.accroches!.find((x) => x.nom === 'bout.haut')!.centre, l = o.fiche.accroches!.find((x) => x.nom === 'bout.bas')!.centre
      const haut = new Vector3(...h), bas = new Vector3(...l), milieu = haut.clone().add(bas).multiplyScalar(0.5), demi = haut.distanceTo(bas) / 2
      const pose = (c0: Vector3, q: Quaternion) => { o.tour.copy(q); o.position.copy(c0).sub(milieu.clone().applyQuaternion(q)) }
      const axe = bas.clone().sub(haut).normalize(), droit = new Quaternion()
      // à plat sur l'eau, d'abord en travers, puis le long du courant
      const plat = new Quaternion().setFromUnitVectors(axe, new Vector3(1, 0, 0)), long = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2).multiply(plat)
      const c0 = o.position.clone().add(milieu), c1 = new Vector3(-2.15, EAU + 0.03, c0.z), c2 = new Vector3(k ? -0.6 : 0.55, EAU + 0.03, 1.9 + k * 0.6)
      await page.attendre(k * 0.5)
      void page.gens.get(c)!.vie.jouer('repecher')
      // Elle glisse le long de la berge (le bas d'abord), puis se couche sur l'eau.
      await page.pendant(1.8, (u) => {
        const v = page.lisse(u), glisse = c0.clone().addScaledVector(axe, 1.1 * v)
        pose(glisse.lerp(c1, v * v), droit.identity().slerp(plat, v * v))
        b.racine.position.set(o.racine.localToWorld(bas.clone()).x + 0.55, EAU, c0.z)
      })
      // L'une après l'autre : en tournant ensemble, elles se croisaient.
      await page.attendre(k * 1.3)
      page.fonds.set(c, 'pousser')
      const p0 = b.racine.position.clone(), de = c1.clone()
      page.lacets.set(b, Math.PI)
      await page.pendant(3.0, (u) => {
        const v = page.lisse(u), q = plat.clone().slerp(long, Math.min(1, v * 1.4))
        // la première part vers le milieu ; la seconde tourne d'abord sur place, puis la suit
        pose(de.clone().lerp(c2, k ? v * v * v : v), q)
        // derrière elle, à l'arrière (en aval)
        b.racine.position.lerpVectors(p0, new Vector3(c2.x, EAU, c2.z + demi + 0.35), Math.min(1, v * 1.4))
        if (v > 0.71) b.racine.position.z = o.position.clone().add(milieu.clone().applyQuaternion(q)).z + demi + 0.35
      })
      page.fonds.delete(c)
    }))
  }
  async function suivreLeChoix(v: string): Promise<void> {
    // `aLEst` : la voie finie, Plume est de l'autre côté ; le guidage dit le but suivant (auBoutDuPont).
    if (v === 'jouer:lire-la-notice') { await page.solutionA(); page.aLEst = true }
    else if (v === 'aller:riviere.hutte') {
      // Plume suit Firmin jusqu'à sa hutte (B).
      if (!page.joue('chez-firmin')) await emporterLesPoutres()
      await page.solutionB()
      page.aLEst = !!page.etat.faits.passerelle
    } else if (v === 'jouer:proposer-la-passe') { await page.proposerLaPasse(); page.aLEst = true }
  }

  return { optionsDuChoix, suivreLeChoix, choisirUneVoie, choixOuvert: () => ouvert }
}

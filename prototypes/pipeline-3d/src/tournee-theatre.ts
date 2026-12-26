// Dans la tournée, sur la place : le petit théâtre, sa porte, et la troupe qui joue la pièce de l'enfant (theatre.ts, theatre-scene.ts).
import { annexes } from './annexes'
import { cahier, jouerTheatre, JEU } from './theatre'
import { affichesDehors, type AffichesDehors } from './theatre-objets'
import { DETOUR, ENTRER, PLACE_PLUME, PRES_PORTE, Theatre, VUE_PORTE_THEATRE, VUE_SCENE } from './theatre-scene'
import { cacherBoutons } from './boutons'
import type { Piece as Histoire } from './theatre.textes'
import { Vector3, type Raycaster } from 'three'
import { enRoute } from './envolee'
import { auDoigt, jalonner } from './navigation'
import { BOULANGERIE, type Decor, PLACE, VITE, type PageTournee } from './tournee-page'

export function monterTheatre(page: PageTournee) {
  const theatreOuvert = () => page.etat.lieu === 'village.place' && !page.etat.enCours && !page.auMatin && !page.auDodo() && !!page.theatre && !!page.decor?.gens.has('hector')
  const THEATRE_DEDANS = 'village.theatre'
  let affiches: AffichesDehors | null = null
  /** En arrivant quelque part : quand la rue a eu ses lettres, la troupe vient de la rue attendre devant son théâtre (les mêmes
   *  habitants, pas des copies), ou dans sa salle si l'on y entre ; ailleurs, chacun est rentré chez soi. De la boulangerie on voit la
   *  place et son théâtre : la troupe y reste (Jérémie, 23/12 : « le héron a bougé »). */
  async function dresserTheatre(lieu: string, d: Decor): Promise<void> {
    page.theatre?.congedier()
    const place = page.decors.get('place'), rue = page.decors.get('rue'), salle = page.decors.get('theatre')
    for (const x of [place, salle]) if (x) for (const id of ['hector', 'lucien', 'mila', 'milo', 'margot']) x.gens.delete(id)
    const maison = place?.T.meubles.get('facade.theatre'), derniere = cahier().pieces.at(-1) ?? null
    if (maison) {
      if (!affiches) {
        const ou = (nom: string) => maison.fiche.accroches!.find((a) => a.nom === nom)!.centre
        affiches = affichesDehors(ou('affiche'), ou('affiche.2'))
        maison.racine.add(affiches.groupe)
      }
      affiches.afficher(derniere)
    }
    if (!place || !page.lettresDeLaRue() || ![PLACE, BOULANGERIE, THEATRE_DEDANS].includes(lieu)) return
    if (!page.theatre) place.groupe.add((page.theatre = new Theatre()).devant)
    if (lieu === THEATRE_DEDANS) page.theatre.monter(page.R.renderer, d.groupe)
    page.theatre.afficher(derniere)
    if (page.auMatin || page.auDodo() || !rue) return
    page.theatre.accueillir(new Map(['hector', 'lucien', 'mila', 'milo'].flatMap((id) => { const g = rue.gens.get(id); return g ? [[id, g] as const] : [] })), lieu === THEATRE_DEDANS)
    for (const [id, g] of page.theatre.visibles()) (lieu === BOULANGERIE ? place : d).gens.set(id, g)
  }
  /** La lumière du théâtre, posée sur l'image (l'éclair, la nuit). */
  const lumiere = document.createElement('div')
  lumiere.className = 'lumiere-theatre'
  document.body.append(lumiere)
  const passer = document.createElement('button')
  passer.className = 'theatre-passer'
  passer.textContent = 'Passer ⏭'
  passer.hidden = true
  passer.onclick = () => { page.voix.couper(); page.theatre?.abreger() }
  document.body.append(passer)

  // ─── La lettre du rebord, juste à côté de la porte ───
  // De la porte du théâtre, on voit de près la lettre posée à la fenêtre de la boulangerie. La toucher, à n'importe quel moment tant
  // qu'on est dehors, arrête là la visite, et Plume va la chercher (Jérémie, 26/12).
  let visite: { n: number; prendre: () => void } | null = null
  /** Le doigt est-il sur la lettre (ou juste à côté : elle est petite au téléphone) ? */
  function surLaLettre(rayon: Raycaster): boolean {
    const o = visite?.n === page.partie ? page.decor?.objet('lettre')?.racine : undefined
    if (!o?.visible) return false
    if (rayon.intersectObject(o, true).length) return true
    const a = o.getWorldPosition(new Vector3()).project(page.R.camera), b = rayon.ray.at(1, new Vector3()).project(page.R.camera)
    return a.z < 1 && Math.hypot(((a.x - b.x) * innerWidth) / 2, ((a.y - b.y) * innerHeight) / 2) < (auDoigt() ? 36 : 16)
  }
  /** Le doigt sur l'image pendant la visite ; vrai : c'était la lettre. */
  function toucherLaLettre(rayon: Raycaster): boolean {
    if (!surLaLettre(rayon)) return false
    visite!.prendre()
    return true
  }
  async function jouerAuTheatre(n: number): Promise<void> {
    const dejaPropose = annexes.vu(`propose.${JEU}`)
    let partie = false
    const prise = new Promise<'lettre'>((r) => { visite = page.lettreAuRebord() ? { n, prendre: () => { partie = true; visite = null; r('lettre') } } : null })
    // La lettre touchée, ce qui restait de la visite attend pour toujours : plus rien ne se dit, ne bouge, ni ne s'ouvre.
    const tantQue = <X>(p: Promise<X>): Promise<X> => p.then((x) => (partie ? new Promise<X>(() => {}) : x))
    if ((await Promise.race([visiter(n, tantQue, () => partie), prise])) !== 'lettre') { visite = null; return }
    page.encore(n)
    page.voix.couper()
    cacherBoutons()
    page.bulle(null)
    page.viePlume.retenue.delete('battre')
    page.noter('la lettre du rebord : la visite du théâtre s’arrête')
    // Il n'a pas répondu à Hector, qui pourra lui redemander plus tard.
    if (!dejaPropose) annexes.oublier(`propose.${JEU}`)
    await page.prendreAuRebord(n)
  }
  async function visiter(n: number, tantQue: <X>(p: Promise<X>) => Promise<X>, partie: () => boolean): Promise<void> {
    const reussi = await jouerTheatre({
      dire: Object.assign((qui: string, texte: string) => (partie() ? new Promise<void>(() => {}) : tantQue(page.direAnnexe(n, qui, texte))), { couper: () => page.voix.couper() }),
      taire: () => { if (!partie()) page.voix.couper() },
      approcher: () => tantQue(page.suspendre(approcherTheatre(n))),
      entrer: () => page.suspendre(entrerAuTheatre(n, tantQue)),
      lireEnsemble: (texte) => { page.voix.couper(); void page.voix.dire('plume', texte, { lireEnsemble: true }) },
      jouer: (p) => page.suspendre(representer(n, p)),
    })
    page.encore(n)
    page.noter(reussi ? 'la pièce est jouée' : 'le théâtre : une autre fois')
    if (page.ici.lieu === THEATRE_DEDANS) {
      await page.fondu(1)
      page.encore(n)
      await page.arriver(n, page.etat.lieu, null)
      page.majDecor()
      return
    }
    // Devant la porte, l'angle est ouvert ; il se referme en revenant au plan large.
    await tantQue(page.suspendre(page.cam.aller([...page.ici.vue, page.ici.fov ?? 32], 1.1).then(() => page.encore(n))))
    page.ambiance(page.decor!, page.ici)
    page.cam.poser(page.ici.vue)
    await tantQue(page.revenirEnVue(n, ...DETOUR.toReversed()))
  }
  /** Plume rejoint Hector devant le théâtre ; on voit la porte ouverte, les affiches, et Lucien qui dort. */
  async function approcherTheatre(n: number): Promise<void> {
    page.cam.ouvrir(page.R.camera.fov)
    void page.cam.aller(VUE_PORTE_THEATRE, 1.6)
    await page.sautiller(jalonner([page.plume.racine.position.clone().setY(0), ...DETOUR.map(([x, z]) => new Vector3(x, 0, z)), new Vector3(PRES_PORTE[0], 0, PRES_PORTE[1])], 0.45))
    page.encore(n)
    page.lacet = PRES_PORTE[2]
  }
  /** On entre : Plume passe la porte, le noir, puis la salle, son rideau fermé ; Hector et Lucien y sont déjà. */
  async function entrerAuTheatre(n: number, tantQue: <X>(p: Promise<X>) => Promise<X>): Promise<void> {
    // Entre Hector et Lucien, les ailes repliées (Jérémie, 24/12) : à pied, car un vol les ouvre malgré `retenue`.
    page.viePlume.retenue.set('battre', 0)
    const chemin = jalonner([page.plume.racine.position.clone().setY(0), ...ENTRER.map(([x, z]) => new Vector3(x, 0, z))], 0.4)
    page.trajet = { s: enRoute(chemin, page.plume, page.viePlume, { vole: false }), t: 0, tenir: () => {} }
    await tantQue(page.attendre(Math.min(page.trajet!.s.duree, 2)))
    page.encore(n)
    visite = null          // le noir vient : on ne voit plus la lettre
    await page.fondu(1)
    page.encore(n)
    page.trajet = null
    page.viePlume.retenue.delete('battre')
    if (page.decor) page.decor.groupe.visible = false          // dans le noir, le temps de monter la salle
    await page.arriver(n, THEATRE_DEDANS, null)
  }
  /** La représentation : le noir se fait, chacun prend sa place, la pièce se joue, le noir, et la place comme avant. */
  async function representer(n: number, p: Histoire): Promise<void> {
    const d = page.decor!, th = page.theatre!
    const pause = (s: number) => page.suspendre(page.attendre(s).then(() => page.encore(n)))
    await page.fondu(1)
    page.encore(n)
    page.margot.effacer()
    th.installer(p, page.margot)
    for (const [id, g] of th.visibles()) d.gens.set(id, g)
    page.poserPlume(new Vector3(PLACE_PLUME[0], 0, PLACE_PLUME[1]), PLACE_PLUME[2])
    // Une salle de spectacle : l'angle s'ouvre sur un écran étroit, on ne recule pas dans les bancs.
    page.cam.ouvrir(VUE_SCENE[6])
    page.cam.poser(VUE_SCENE)
    await page.fondu(0)
    page.encore(n)
    passer.hidden = false
    page.noter(`on joue : ${p.hero}, ${p.ou}, ${p.probleme}, ${p.fin}`)
    await th.jouer(p, {
      dire: (qui, texte) => page.direAnnexe(n, qui, texte),
      attendre: pause,
      lumiere: (couleur, force, duree) => { lumiere.style.transitionDuration = `${duree / VITE}s`; if (force) lumiere.style.backgroundColor = couleur; lumiere.style.opacity = String(force) },
    })
    page.encore(n)
    passer.hidden = true
    page.bulle(null)
    await page.fondu(1)
    page.encore(n)
    th.finir(p)
    for (const id of ['margot', 'mila', 'milo']) d.gens.delete(id)
    page.margot.effacer()
    page.poserPlume(new Vector3(page.ici.plume[0], 0, page.ici.plume[1]), page.ici.plume[2])
    page.cam.ouvrir(page.ici.angle ?? null)
    page.cam.poser(page.ici.vue)
    await page.fondu(0)
    page.encore(n)
  }

  return { theatreOuvert, jouerAuTheatre, dresserTheatre, passer, lumiere, THEATRE_DEDANS, representer, surLaLettre, toucherLaLettre }
}

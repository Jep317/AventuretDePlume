// Le passage de Roussette (src/passages.ts) : dans la forêt des Murmures, une piste file sous les fougères. Tout le monde
// la voit et la perd ; Roussette la suit au flair jusqu'au terrier. Le décor est dans terrier.ts, le déroulé du coin dans
// passage-coin.ts ; la page de la forêt (un lieu piloté, lieu-pilote.ts) prête ses gestes.
import { DirectionalLight, HemisphereLight, Light, Vector3, type Object3D } from 'three'
import type { LieuPilote, Place } from './lieu-pilote'
import { ecrire } from './lire'
import { DEPART_PISTE, PISTE, TRACES } from './murmures-relief'
import { jouerSon } from './farces'
import { visiterLeCoin, type Coin, type PageCoin } from './passage-coin'
import { veutOuvrir } from './passage-jeu'
import { aLeSouvenir, saitOuvrir } from './passages'
import { MOT_TERRIER, PISTE as T } from './passages.textes'
import type { Paroles } from './pilote'
import { BON_TRESOR, monterPiste, monterTerrier, OBJETS_TERRIER, solTerrier } from './terrier'

/** Ce que la forêt gagne : la piste à toucher (`piste#tout`), et son passage. */
export function brancherPiste(L: LieuPilote, muet: boolean): { image(t: number, dt: number): void; jouer(dire: Paroles, long: boolean): Promise<void> } {
  const { R, plume } = L.o, dehors = L.o.sol, piste = monterPiste(R.monde, dehors), vie = L.vies.get(plume)!
  L.enPlus.piste = piste.objet
  const h = dehors(PISTE.x, PISTE.z)
  Object.assign(L.o.vues, {
    piste: [-5.2, dehors(-5.2, -3.4) + 2.2, -1.7, -1.75, h - 1.15, -7.4],
    trou: [-2.5, h + 1.0, -5.9, -0.9, h + 0.25, -9.0],
  })
  let coin: Coin | null = null, terrier: Coin | null = null, vue = false, ouvert = 0, ouvre = saitOuvrir('piste') && aLeSouvenir() ? 1 : 0, caches: Object3D[] = [], lumieres: [Light, number][] = []
  const voile = document.createElement('div')
  voile.style.cssText = 'position:fixed;inset:0;background:#0D0906;opacity:0;pointer-events:none;transition:opacity .45s;z-index:5'
  document.body.append(voile)
  const noir = async (oui: boolean) => { voile.style.opacity = oui ? '1' : '0'; await new Promise((f) => setTimeout(f, 480)) }
  const place = ([x, z]: readonly [number, number], vers: readonly [number, number]): Place => [x, z, Math.atan2(vers[0] - x, vers[1] - z)]
  /** Le nez au ras du sol. */
  const renifler = (u: number) => { vie.tenir('incliner', 0.75 * u, 0.4); vie.tenir('accroupir', 0.45 * u, 0.4) }

  const page = (dire: Paroles): PageCoin => {
    const jeu = L.pagePassage(dire), parler = (qui: string, texte: string) => jeu.dire({ qui, texte })
    return {
      ...jeu,
      dire: async (r, geste) => { if (geste) void vie.jouer(geste); await jeu.dire(r) },
      aller: async (points, regard) => { await L.sautiller(points, 0.35); if (regard) L.tourner(regard) },
      vue: (v, duree) => L.voir(v, duree),
      attendre: L.attendre,
      lire: async (o, texte, style) => {
        await L.lire(o, 'pres', texte, style)
      },
      // Le terrier est sous la forêt, au même endroit : tout le reste se cache, le soleil baisse.
      entrer: async (c, texte) => {
        await noir(true)
        if (!c.ecrit.racine.userData.ecrit) { c.ecrit.racine.userData.ecrit = true; ecrire(R.renderer, c.ecrit, 'mots', texte, c.style, 3) }
        coin = c
        Object.assign(L.enPlus, c.objets)
        caches = R.monde.children.filter((o) => o.visible && !(o instanceof Light) && o !== L.nav.groupe && !o.getObjectById(plume.racine.id))
        // (le héros est dans le même groupe que le décor : là, on cache ses voisins)
        const chez = plume.racine.parent!
        if (chez !== R.monde) caches.push(...chez.children.filter((o) => o.visible && o !== plume.racine))
        for (const o of caches) o.visible = false
        lumieres = R.monde.children.filter((o): o is Light => o instanceof Light).map((l) => [l, l.intensity])
        for (const [l, i] of lumieres) l.intensity = i * (l instanceof DirectionalLight ? 0.12 : l instanceof HemisphereLight ? 0.5 : 0.6)
        R.monde.add(c.groupe)
        c.groupe.visible = true
        L.o.sol = solTerrier
        document.body.classList.add('en-boutique')
        L.poser([c.places.entree.x, c.places.entree.z, Math.PI])
        L.o.cam.poser(c.vues.large)
        await noir(false)
      },
      sortir: async () => {
        await noir(true)
        coin!.groupe.visible = false
        coin = null
        for (const o of caches) o.visible = true
        for (const [l, i] of lumieres) l.intensity = i
        L.o.sol = dehors
        document.body.classList.remove('en-boutique')
        L.poser(place(TRACES[TRACES.length - 1], TRACES[0]))
        L.poserVue('piste')
        await noir(false)
      },
      geste: (nom) => void vie.jouer(nom),
      son: (nom) => { if (!muet) jouerSon(nom) },
      mains: () => plume.racine.localToWorld(new Vector3(0, plume.fiche.taille * 0.45, plume.fiche.taille * 0.4)),
      direPanneau: Object.assign((qui: string, texte: string) => parler(qui, texte), {}),
    }
  }

  return {
    image(t, dt) {
      ouvert += Math.sign(ouvre - ouvert) * Math.min(Math.abs(ouvre - ouvert), dt * 1.2)
      piste.ecarter(ouvert)
      if (!coin) piste.image(t)
      coin?.image(t, dt)
    },
    async jouer(dire, long) {
      const p = page(dire), premiere = !vue, retour = L.o.lieu.plume
      vue = true
      void L.voir('piste', 1.6)
      await L.allerA(place(DEPART_PISTE, TRACES[2]))
      if (premiere) await p.dire(T.vu)
      if (!saitOuvrir('piste')) await p.dire(T.attend, 'hausser')
      else if (aLeSouvenir()) { ouvre = 1; await p.dire(T.encore, 'joie') }
      else {
        await p.dire(T.demande)
        if (!(await veutOuvrir(p, { objets: ['piste#tout'], faire: 'Suivre la piste', continuer: 'Plus tard', relance: T.relance }))) await p.dire(T.plusTard)
        else {
          renifler(1)
          await p.dire(T.pret)
          // Elle va de trace en trace, le nez dessus, et s'arrête deux fois pour sentir.
          for (const [i, [x, z]] of TRACES.slice(1).entries()) {
            if (i === 1) void L.voir('trou', 2.2)
            await L.allerA([x, z, L.lacet])
            await p.attendre(0.35)
          }
          L.tourner(new Vector3(PISTE.x, 0, PISTE.z))
          p.son('pouf')
          ouvre = 1
          renifler(0)
          await p.attendre(0.9)
          p.noter('le passage s’ouvre')
          await p.dire(T.ouverte, 'joie')
          await visiterLeCoin(p, (terrier ??= monterTerrier()), { textes: T, texte: long ? MOT_TERRIER.long : MOT_TERRIER.court, objets: OBJETS_TERRIER, bon: BON_TRESOR, bouton: '📜 Le petit mot' })
          await p.dire(T.fin)
        }
      }
      void L.voir('large', 1.6)
      await L.allerA([retour[0], retour[2], 1.2], plume.racine.position.z < -5.5 ? [[...DEPART_PISTE]] : [])
    },
  }
}

// Dans la tournée : le goûter chez Rosalie (on entre dans la boutique), le panier de gourmandises, et l'offrir à un habitant (gouter.ts, boutique.ts).
import { $ } from './page'
import { BASES, GARNIS } from './ardoise.textes'
import { garnir, ouvrirBoutique } from './boutique'
import { jouerGouter, offrir, ouvrirCarnet, panier, type Boutique } from './gouter'
import { LISTE } from './gouter.textes'
import { chargerObjets } from './objets-volants'
import { panneauOuvert } from './panneau'
import { boutonCarnet, LIRE_LE_CARNET } from './siestes'
import { Group, Vector3 } from 'three'
import { COURRIER, type Decor, type PageTournee } from './tournee-page'

export function monterGourmandises(page: PageTournee) {

  // Le goûter, l'ardoise, offrir (lot JA1) : ce que la page prête à ces jeux.
  const pngDe = (c: string) => page.PNG['../modele/' + c]
  let gourmandises: Promise<(nom: string) => Group> | null = null
  let plats: Promise<(nom: string) => Group> | null = null
  const lesGourmandises = () => (gourmandises ??= chargerObjets(page.R, page.res, pngDe, LISTE.map((q) => `gourmandise_${q}`)))
  const lesPlats = () => (plats ??= chargerObjets(page.R, page.res, pngDe, [...Object.keys(BASES), ...Object.keys(GARNIS), 'sauce'].map((x) => `plat_${x}`)))
  const boutonPanier = $<HTMLButtonElement>('#panier')
  if (!COURRIER) boutonCarnet(() => { if (!page.pret || !page.touche || page.aLu) return; const f = page.touche; page.touche = null; page.pret = false; f({ vers: LIRE_LE_CARNET }) })
  function majPanier(): void {
    const k = panier().length
    boutonPanier.hidden = !k
    boutonPanier.textContent = `🧺 Mon panier : ${k}`
  }
  boutonPanier.onclick = () => { if (!panneauOuvert()) void ouvrirCarnet() }

  async function jouerLeGouter(n: number): Promise<void> {
    const fait = await page.suspendre(jouerGouter({
      dire: Object.assign((qui: string, texte: string) => page.direAnnexe(n, qui, texte), { couper: () => page.voix.couper() }),
      taire: () => page.voix.couper(),
      approcher: () => page.suspendre(page.approcherDe(n, 'rosalie', 0.8)),
      lireEnsemble: (texte) => { page.voix.couper(); void page.voix.dire('plume', texte, { lireEnsemble: true }) },
      entrer: (clients) => page.suspendre(entrerBoutique(n, clients)),
      panierChange: majPanier,
    }))
    page.encore(n)
    page.noter(fait ? 'le goûter est servi' : 'le goûter : une autre fois')
    if (page.ici.lieu === 'village.dedans') await quitterBoutique(n)
    else await page.revenirEnVue(n)
  }
  let garnie = false
  async function entrerBoutique(n: number, clients: string[]): Promise<Boutique> {
    await page.fondu(1)
    page.encore(n)
    if (page.decor) page.decor.groupe.visible = false          // dans le noir, le temps de monter les autres
    const d = await page.decorDe('village.dedans'), rue = await page.decorDe('village.rue-de-mirabou'), dehors = await page.decorDe('village.boulangerie'), neuf = await lesGourmandises()
    page.encore(n)
    const o = d.T.meubles.get('dedans')!
    if (!garnie) { garnie = true; garnir(page.R.renderer, o.racine, o.fiche, neuf) }
    // Ceux qui attendaient sur la place, vus de la boulangerie, sont d'abord rendus à la rue : ils peuvent être clients.
    page.rentrer()
    page.theatre?.congedier()
    const placer = (id: string, de: Decor, nom: string) => { const p = o.fiche.places![nom]; return page.inviter(id, de, d, new Vector3(p.en[0], p.y ?? 0, p.en[1]), p.lacet) }
    placer('rosalie', dehors, 'rosalie')
    clients.forEach((c, i) => placer(c, rue, ['client', 'attend1', 'attend2'][i]))
    document.body.classList.add('en-boutique')
    await page.arriver(n, 'village.dedans', null)
    return ouvrirBoutique({
      fiche: o.fiche, racine: o.racine, neuf, volants: page.volants, devant: page.devantDe,
      toucher: page.toucherZones,
      marcher: (qui, points, l) => page.suspendre(page.faireMarcher(qui, points, l)),
      joie: page.seRejouir,
      partir: (qui) => { const b = page.corpsDe(qui); if (b) b.racine.visible = false },
      sortir: () => page.suspendre(quitterBoutique(n)),
    }, clients)
  }
  async function quitterBoutique(n: number): Promise<void> {
    await page.fondu(1)
    page.encore(n)
    document.body.classList.remove('en-boutique')
    await page.arriver(n, page.etat.lieu, null)
    page.majDecor()
  }

  /** Offrir une gourmandise du panier à quelqu'un du lieu. */
  async function offrirA(n: number, qui: string, autre?: string): Promise<'offert' | 'non' | 'autre'> {
    $('#longer-g').hidden = $('#longer-d').hidden = $('#large').hidden = true
    $('#fin-tournee').hidden = true          // la question de Barnabé attend ; elle revient après
    const r = await page.suspendre(offrir({
      dire: (q, texte) => page.direAnnexe(n, q, texte),
      approcher: async () => { if (page.etat.lieu === 'village.rue-de-mirabou') await page.suspendre(page.approcherDe(n, qui)); else if (page.etat.lieu === 'village.place') await page.suspendre(page.allerALaTable(n)) },
      remettre: async (g, bien) => {
        const o = (await lesGourmandises())(`gourmandise_${g}`)
        o.position.copy(page.devantDe('plume'))
        o.scale.setScalar(1.2)
        page.R.monde.add(o)
        if (bien) { page.humeurs.set(qui, { content: 1 }); page.seRejouir(qui) }
        await page.volants.voler(o, page.devantDe(qui), 0.7, 0.3)
        await page.volants.manger(o)
      },
      panierChange: majPanier,
    }, qui, autre))
    page.encore(n)
    if (r === 'offert') { page.noter(`gourmandise offerte à ${qui}`); if (page.etat.lieu === 'village.place') await page.quitterLaTable(n); else if (page.etat.lieu === 'village.rue-de-mirabou') await page.revenirEnVue(n) }
    return r
  }

  return { jouerLeGouter, offrirA, quitterBoutique, lesPlats, majPanier }
}

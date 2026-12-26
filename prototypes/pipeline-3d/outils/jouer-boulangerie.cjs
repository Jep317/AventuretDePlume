// Le robot des jeux annexes 1 et 28 (lot JA1), dans la page de la tournée construite (dist-tournee/tournee.html), EN
// TOUCHANT L'ÉCRAN. Cinq parties, à lancer à la fois (une page chacune) :
//   gouter  : Rosalie propose, on refuse (elle ne redemande pas), on la touche ; trois billets, avec toutes les aides du
//             plateau, une gourmandise reposée, la somme, la monnaie ; une gourmandise à offrir ; le timbre ;
//   offrir  : (registre préparé) le carnet, un cadeau gentil et un péché mignon dans la rue, Mila et ses deux boutons,
//             Barnabé à la poste ;
//   acheter : chez Rosalie avec ses gemmes, manger ; pas assez pour la suite ; sortir ;
//   rejouer : au village après la fin de la partie (#promenade) : la boutique se touche, un goûter, on s'en va, on revient,
//             Rosalie redemande, d'autres billets, des clients qui changent d'avis, chaque façon de compter (`RANG=8` : un
//             autre goûter) ; ni gemmes ni second timbre ;
//   ardoise : Hector a faim, Suzette demande ; la phrase dans le désordre, l'aide, le menu écrit, le plat, le timbre ; il est
//             encore là après un rechargement ; Hector et Milo sont rentrés dans la rue.
// Partout : l'histoire n'a pas bougé d'un pas, et Plume se voit à la fin.
// Usage : [CHROMIUM=…] [SONDE=dossier] node outils/jouer-boulangerie.cjs gouter|offrir|acheter|rejouer|ardoise [--captures dossier] [--taille 960x540 | --pixel7] [--vite 8]
const { jouerAnnexe } = require('./robot-annexe.cjs')
/** Dans la rue, on se rapproche avec les flèches si l'on ne voit pas quelqu'un. */
async function longerLaRue(p, k) {
  const fl = k < 5 ? '#longer-d' : '#longer-g'
  if (!(await p.$eval(fl, (x) => !x.hidden && !x.disabled))) return false
  await p.click(fl)
  await p.waitForTimeout(900)
  return true
}

jouerAnnexe({ nom: 'boulangerie', parties: ['gouter', 'offrir', 'acheter', 'rejouer', 'ardoise'], siens: ['boulangerie', 'ardoise'], patience: 60000, degage: true, approcher: longerLaRue }, async ({ p, partie, adresse, capture, etat, verif, dit, pret, choix, toucher, vueFin }) => {
  const zone = async (z) => { await toucher('dedans#' + z); await p.waitForTimeout(150) }
  const note = (x) => p.waitForFunction((x) => document.querySelector('.billet-note')?.textContent.includes(x), x)
  const payer = async (sacs, nom) => { await p.waitForSelector('.annexe.payer'); for (const s of sacs) await p.click(`.reserve [data-sac="${s}"]`); if (nom) await capture(nom); await p.click('.annexe .vert'); await p.waitForSelector('.comptoir.juste'); await p.click('.annexe .vert') }
  const billet = (x) => p.waitForFunction((x) => document.querySelector('.billet-texte')?.textContent.includes(x), x)
  // Rien de ce qu'on touche ne doit être sous le billet, et chaque chose doit être assez grosse pour le doigt.
  const dessous = async () => {
    const r = await p.evaluate(() => ({ c: [...document.querySelectorAll('.billet, .billet-haut')].map((e) => e.getBoundingClientRect().toJSON()), z: window.tournee.etat().ouverts.map((v) => [v, window.tournee.ou(v)]) }))
    const caches = r.z.filter(([, o]) => !o || r.c.some((c) => o.x > c.left && o.x < c.right && o.y > c.top && o.y < c.bottom)).map(([v]) => v)
    verif(!caches.length, 'sous le billet ou hors de l’écran : ' + caches.join(', '))
    const xs = r.z.filter(([v]) => !v.includes('place.')).map(([, o]) => o.x)
    const pas = Math.min(...xs.slice(1).map((x, i) => x - xs[i]))
    verif(pas >= 40, `les assiettes sont trop serrées pour le doigt : ${Math.round(pas)} px`)
    return pas
  }

  if (partie === 'gouter') {
    await p.goto(adresse('boulangerie', '&annexes=neuf'))
    await p.waitForSelector('[data-choix="annexe-non"]'); await capture('proposition')
    const joues = (await etat()).joues.join()
    await choix('annexe-non'); await dit('toujours ouverte'); await pret()
    await p.waitForTimeout(1200)
    verif(!(await p.locator('[data-choix="annexe-oui"]').count()), 'Rosalie redemande')
    await toucher('annexe:boulangerie'); await choix('annexe-oui')
    // Arrêter au milieu : on ressort, rien n'est perdu.
    await billet('baguettes'); await zone('tarte'); await p.click('.billet-haut >> text=Arrêter')
    await p.waitForFunction(() => window.tournee.etat().decor === 'village.boulangerie' && window.tournee.etat().pret)
    await toucher('annexe:boulangerie'); await choix('annexe-oui')
    await billet('baguettes'); await pret()
    console.log(`assiettes : ${Math.round(await dessous())} px l’une de l’autre`)
    // Toutes les aides : vide, relire, pas demandé, puis ce qui est bon reste.
    await p.click('.billet .vert'); await note('vide')
    await zone('baguette'); await zone('tarte'); await capture('plateau')
    await p.click('.billet .vert'); await note('Je relis'); await p.click('.billet .vert'); await note('ne demande pas'); await capture('aide')
    await p.click('.billet .vert'); await note('ce qui est bon'); await p.waitForTimeout(1000)   // ce qui est refusé quitte le plateau
    await zone('chou'); await zone('place.1'); await zone('baguette')
    await p.click('.billet-haut >> text=Lire avec'); await p.click('.billet .vert')
    await payer([2, 2], 'payer'); await dit('Rien ne dépasse')
    await billet('Deux brioches'); await zone('brioche'); await zone('brioche'); await capture('milo'); await p.click('.billet .vert'); await payer([5, 1])
    await billet('un sablé'); for (const z of ['brioche', 'sable', 'brioche']) await zone(z)
    await p.click('.billet .vert'); await payer([2, 1], 'monnaie')
    await dit('elle est pour toi'); await zone('croissant'); await p.waitForSelector('[data-choix="offrir"]'); await capture('choisir'); await choix('offrir')
    await p.waitForSelector('.annexe.gagne'); await p.click('.annexe .vert')
    await p.waitForFunction(() => window.tournee.etat().decor === 'village.boulangerie')
    const e = await vueFin(joues); await capture('dehors')
    // La flèche de la place est là en sortant (Jérémie, 26/12 : « on ne sait pas par où sortir »).
    await p.waitForTimeout(1500)
    const fl = await p.evaluate(() => window.chemins().ronds.map((r) => r.vers))
    verif(fl.join() === 'village.place', `les flèches en sortant : ${fl.join(', ') || 'aucune'}`)
    verif(e.annexes.timbres.join() === 'boulangerie' && e.annexes.traces.boulangerie.panier.join() === 'croissant' && e.gens.includes('rosalie'), 'registre : ' + JSON.stringify(e.annexes))
  }

  // Un registre préparé (un goûter déjà servi, 6 gemmes) ; rien n'est proposé de soi-même.
  if (partie === 'offrir' || partie === 'acheter') await p.addInitScript((panier) => { if (!/^(file|http)/.test(location.protocol)) return; const k = 'plume.aventure.annexes.essai'; if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ version: 1, reussis: { boulangerie: 1 }, timbres: ['boulangerie'], traces: { boulangerie: { panier, offerts: {}, trouves: [] } }, gemmes: 6, vus: ['album', 'propose.boulangerie', 'propose.mot-doux', 'propose.ardoise', 'propose.reves', 'propose.jardin'] })) }, partie === 'offrir' ? ['chou', 'tarte', 'sable'] : [])

  if (partie === 'offrir') {
    await p.goto(adresse('mot-doux'))
    await pret()
    const joues = (await etat()).joues.join()
    await p.click('#panier'); await p.waitForSelector('.annexe.carnet'); await capture('carnet'); await p.click('.annexe-sortie')
    await toucher('annexe:offrir:milo'); await p.waitForSelector('[data-choix="chou"]'); await capture('a-milo'); await choix('chou')
    await dit('une moustache'); await capture('milo-content'); await dit('sur ma tête')
    await toucher('annexe:reves'); await p.waitForSelector('[data-choix="autre"]'); await p.waitForSelector('[data-choix="non"]'); await capture('a-lucie'); await choix('non'); await pret()
    await toucher('annexe:mot-doux'); await p.waitForSelector('[data-choix="autre"]'); await choix('sable'); await dit('la partager avec Milo')
    if (await p.locator('#large').isVisible()) await p.click('#large')
    await toucher('village.place'); await p.waitForFunction(() => window.tournee.etat().lieu === 'village.place')
    await toucher('village.poste'); await p.waitForFunction(() => window.tournee.etat().lieu === 'village.poste')
    await toucher('annexe:offrir:barnabe'); await choix('tarte'); await dit('gentil'); await capture('barnabe')
    const e = await vueFin(joues), t = e.annexes.traces.boulangerie
    verif(!t.panier.length && t.trouves.join() === 'milo' && t.offerts.chou === 1 && t.offerts.sable === 1 && t.offerts.tarte === 1, 'offrir : ' + JSON.stringify(t))
    verif(!(await p.locator('#panier').isVisible()), 'panier vide encore montré')
  }

  if (partie === 'acheter') {
    // Avec ses 6 gemmes : un croissant (2), mangé ; puis une tarte (5) : pas assez.
    await p.goto(adresse('boulangerie'))          // elle a déjà servi : Rosalie demande d'elle-même
    await p.waitForSelector('[data-choix="acheter"]'); await capture('revenir'); await choix('acheter')
    await zone('croissant'); await payer([2], 'acheter'); await choix('manger'); await dit('tout chaud')
    await zone('tarte'); await dit('pas assez de gemmes')
    await p.waitForSelector('[data-choix="sortir"]'); await choix('sortir')
    await p.waitForFunction(() => window.tournee.etat().decor === 'village.boulangerie')
    const e = await pret()
    verif(e.annexes.gemmes === 4, `il reste ${e.annexes.gemmes} gemmes (4 attendues)`)
  }

  if (partie === 'rejouer') {
    await p.addInitScript((rang) => { if (!/^(file|http)/.test(location.protocol)) return; const k = 'plume.aventure.annexes.essai'; if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ version: 1, reussis: { boulangerie: rang }, timbres: ['boulangerie'], traces: {}, gemmes: 6, vus: ['album', 'propose.boulangerie', 'propose.mot-doux', 'propose.reves', 'propose.theatre', 'propose.ardoise', 'propose.souhaits', 'propose.marelle', 'propose.gazette', 'propose.siestes'] })) }, Number(process.env.RANG || 5))
    // Le doigt sur le rond doré : au milieu de la boulangerie, il y a le panneau MOULIN, qui mène ailleurs.
    const aller = async (vers) => { await pret(); await p.waitForTimeout(1200); const r = await p.evaluate((v) => window.chemins().ronds.find((x) => x.vers === v) ?? window.tournee.ou(v), vers); verif(r, `pas de chemin vers ${vers}`); await p.mouse.click(r.x, r.y); await p.waitForFunction((v) => window.tournee.etat().lieu === v, vers) }
    // Il LIT le billet, comme l'enfant : les commandes sont tirées au sort (src/gouter-commandes.ts).
    const PRIX = { croissant: 2, baguette: 2, brioche: 3, chou: 1, sable: 1, chausson: 4, tarte: 5 }, N = { un: 1, une: 1, deux: 2, trois: 3 }
    const nom = (mot) => mot.replace('é', 'e').replace(/[sx]$/, '')
    const billetNeuf = async (avant) => (await p.waitForFunction((a) => { const x = document.querySelector('.billet-texte')?.textContent; return x && x !== a && x }, avant)).jsonValue()
    const demandes = (t) => [...t.toLowerCase().matchAll(/(une?|deux|trois) ([a-zé]+)/g)].flatMap(([, n, mot]) => Array(N[n] * (t.includes('la même chose') ? 2 : 1)).fill(nom(mot)))
    const servir = async () => {
      let t = ''
      for (let k = 0; k < 3; k++) {
        t = await billetNeuf(t)
        console.log(t)
        const l = demandes(t)
        for (const z of l) await zone(z)
        await capture('billet'); await p.click('.billet .vert')
        // Un second billet, ou le panneau pour payer.
        await p.waitForFunction((a) => document.querySelector('.annexe.payer') || (document.querySelector('.billet-texte')?.textContent ?? a) !== a, t)
        if (!(await p.locator('.annexe.payer').count())) {
          t = await billetNeuf(t)
          console.log(`  ${t}`)
          const place = t.match(/(?:À la place (?:du|de la)|ne veux plus de) ([a-zé]+)/)?.[1], neufs = demandes(t)
          for (const g of place ? [nom(place)] : t.includes('de moins') ? neufs : []) { const r = l.lastIndexOf(g); await zone(`place.${r}`); l.splice(r, 1) }
          await capture('change')
          if (!t.includes('de moins')) for (const g of neufs) { await zone(g); l.push(g) }
          await p.click('.billet .vert')
        }
        await p.waitForSelector('.annexe.payer')
        const prix = l.reduce((s, g) => s + PRIX[g], 0), ecran = await p.$eval('.payer-prix', (e) => e.textContent), titre = await p.$eval('.annexe.payer', (e) => e.textContent)
        const donne = Number(ecran.match(/te donne : (\d+)/)?.[1] ?? 0)
        const cible = titre.includes('paie chacun') ? prix / 2 : donne ? Math.abs(donne - prix) : prix, sacs = []
        for (let reste = cible; reste > 0;) { const s = [10, 5, 2, 1].find((x) => x <= reste); sacs.push(s); reste -= s }
        console.log(`  ${ecran} -> ${cible}`)
        await payer(sacs, 'compte')
      }
      await dit('elle est pour toi'); await zone('croissant'); await choix('manger')
      await p.waitForFunction(() => window.tournee.etat().decor === 'village.boulangerie' && window.tournee.etat().pret)
    }
    await p.goto(adresse('boulangerie').replace('annexe=boulangerie', 'promenade'))
    await aller('village.place'); await aller('village.boulangerie')
    await p.waitForSelector('[data-choix="servir"]'); await capture('redemande'); await choix('non'); await pret()
    await p.waitForTimeout(1200)
    verif(!(await p.locator('[data-choix="servir"]').count()), 'Rosalie insiste')
    const joues = (await etat()).joues.join()
    await toucher('annexe:boulangerie'); await choix('servir')
    await servir()
    await capture('encore')
    await aller('village.place'); await aller('village.boulangerie')
    await choix('servir'); await billetNeuf(''); await p.click('.billet-haut >> text=Arrêter')
    await p.waitForFunction(() => window.tournee.etat().decor === 'village.boulangerie')
    const e = await vueFin(joues)
    verif(e.annexes.gemmes === 6 && e.annexes.timbres.length === 1, 'servir a rapporté : ' + JSON.stringify(e.annexes))
  }

  if (partie === 'ardoise') {
    await p.goto(adresse('ardoise', '&annexes=neuf'))
    await p.waitForSelector('[data-choix="annexe-oui"]'); await capture('proposition')
    const joues = (await etat()).joues.join()
    await choix('annexe-oui'); await p.waitForSelector('.annexe.phrase')
    const poser = async (l) => { for (const t of l) await p.click(`.phrase-tas .etiquette:text-is("${t}")`) }
    await poser(['Une soupe', 'au chocolat', 'de chaussettes']); await capture('phrase')
    await p.click('.annexe .vert'); await p.click('.annexe .vert')          // relire ; puis le début juste reste
    await poser(['de chaussettes', 'au chocolat']); await p.click('.annexe .vert'); await p.waitForSelector('.phrase-tas[hidden]', { state: 'attached' }); await p.click('.annexe .vert')
    await p.waitForTimeout(900); await capture('ecrit')
    await dit('propres'); await capture('plat'); await dit('meilleur plat')
    await p.waitForSelector('.annexe.gagne'); await p.click('.annexe .vert')
    let e = await vueFin(joues); await capture('place')
    const m = e.annexes.traces.ardoise
    verif(m.base === 'soupe' && m.garni === 'chaussettes' && m.sauce === 'chocolat' && e.annexes.timbres.join() === 'ardoise', 'registre : ' + JSON.stringify(e.annexes))
    // On passe la porte de l'auberge et on va dans la rue : Hector et Milo y sont rentrés.
    await toucher('village.rue-de-mirabou'); await p.waitForFunction(() => window.tournee.etat().lieu === 'village.rue-de-mirabou')
    await p.waitForFunction(() => window.tournee.etat().noir === 0)
    verif((await etat()).gens.join() === 'mila,lucien,hector,milo,lucie', 'dans la rue : ' + (await etat()).gens.join())
    // (Le théâtre, sur la même place, se proposerait : on l'a déjà entendu.)
    await p.evaluate((k) => { const r = JSON.parse(localStorage.getItem(k)); r.vus.push('propose.theatre'); localStorage.setItem(k, JSON.stringify(r)) }, require('./heros.cjs').cle('plume.aventure.annexes.essai'))
    // (La boîte à souhaits, sur la même place, se proposerait : on l'a déjà entendue.)
    await p.evaluate((k) => { const r = JSON.parse(localStorage.getItem(k)); r.vus.push('propose.souhaits', 'propose.gazette', 'propose.siestes'); localStorage.setItem(k, JSON.stringify(r)) }, require('./heros.cjs').cle('plume.aventure.annexes.essai'))
    await p.goto('about:blank'); await p.goto(adresse('ardoise')); e = await pret()
    verif(e.ouverts.includes('annexe:table:milo') && !e.boutons.length, 'l’ardoise ne se touche plus, ou est proposée encore')
    // (L'ardoise elle-même : Margot, posée sur la fontaine, est devant Milo.)
    await toucher('annexe:ardoise'); await p.waitForSelector('[data-choix="annexe-oui"]'); verif((await etat()).lieu === 'village.place', 'on a quitté la place'); await capture('retour'); await choix('annexe-non'); await pret()
  }
})

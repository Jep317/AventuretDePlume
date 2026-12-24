// Le robot des bouteilles à la mer (jeu annexe 10, lot JA11), dans la page de la tournée construite (dist-tournee/tournee.html), au doigt :
//   premiere : on dit « une autre fois », on touche la bouteille, on se trompe d'ordre une fois, les deux phrases, le timbre ;
//              la bouteille est au pied du banc, plus rien ne flotte ; on revient : une autre flotte, on la laisse ;
//   derniere : (registre préparé) la sixième lettre, puis on relit les lettres ; plus aucune bouteille à la visite d'après.
// Usage : [CHROMIUM=…] node outils/jouer-bouteilles.cjs premiere|derniere [--captures dossier] [--taille 915x412 | --pixel7] [--lien]
const { jouerAnnexe } = require('./robot-annexe.cjs')
const LETTRES = [[['Je te cherche', 'sur toutes', 'les mers.'], ['Mon bateau', 'est arrivé', 'sur une île', 'toute ronde.']], [['Nous partons', 'demain', 'tous les deux.'], ['Garde-moi', 'une place', 'sur ton banc.']]]

jouerAnnexe({ nom: 'bouteilles', parties: ['premiere', 'derniere'], taille: '915x412', doigt: true, patience: 60000, immobile: 3 }, async ({ p, partie, adresse, capture, etat, verif, dit, pret, toucher }) => {
  const composer = async (phrase, seTromper) => {
    const mettre = async (l) => { for (const x of l) await p.locator('.phrase-tas .etiquette:not(.prise)', { hasText: x }).first().tap() }
    await p.waitForSelector('.annexe.phrase .phrase-tas .etiquette:not([disabled])')
    const montres = await p.$$eval('.phrase-tas .etiquette', (l) => l.map((x) => x.textContent))
    verif(montres.join() !== phrase.join(), 'les morceaux sont déjà dans l’ordre')
    const taille = await p.$eval('.phrase-tas .etiquette', (x) => parseFloat(getComputedStyle(x).fontSize))
    verif(taille >= 28, `morceaux trop petits : ${taille}`)
    await capture('morceaux')
    if (seTromper) { await mettre([...phrase].reverse()); await p.click('.annexe .vert'); await p.waitForSelector('.annexe-note:not([hidden])'); await capture('relire'); for (let k = phrase.length; k--;) await p.locator('.phrase-ligne .etiquette:not(.libre)').first().tap() }
    await mettre(phrase); await p.click('.annexe .vert'); await p.waitForSelector('.phrase-tas[hidden]', { state: 'attached' }); await p.click('.annexe .vert')
  }
  const aller = async (l) => { await toucher(l); await p.waitForFunction((l) => window.tournee.etat().lieu === l && window.tournee.etat().pret, l) }
  const cle = require('./heros.cjs').cle('plume.aventure.annexes.essai')
  const vus = ['album', ...['facades', 'souhaits', 'boulangerie', 'mot-doux', 'ardoise', 'theatre', 'objets-trouves', 'carte-postale', 'jardin', 'reves', 'gazette', 'marelle', 'blagues', 'album-capitaine'].map((x) => 'propose.' + x)]
  const registre = (n) => ({ version: 1, reussis: n ? { bouteilles: n } : {}, timbres: n ? ['bouteilles'] : [], traces: n ? { bouteilles: n } : {}, gemmes: 6, vus })
  await p.addInitScript(({ k, r }) => { if (/^(file|http)/.test(location.protocol) && !localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(r)) }, { k: cle, r: registre(partie === 'premiere' ? 0 : 5) })
  await p.goto(adresse('bouteilles'))
  if (partie === 'premiere') {
    await p.waitForSelector('[data-choix="annexe-non"]'); await p.waitForTimeout(700); await capture('proposition')
    const joues = (await etat()).joues.join()
    await p.click('[data-choix="annexe-non"]'); await dit('ne partira pas'); await pret(); await p.waitForTimeout(700); await capture('elle-attend')
    await toucher('annexe:bouteilles'); await p.click('[data-choix="annexe-oui"]')
    await dit('la bouteille est repêchée'); await p.waitForTimeout(300); await capture('repechee')
    await composer(LETTRES[0][0], true); await composer(LETTRES[0][1])
    await dit('m’avait oublié'); await p.waitForTimeout(200); await capture('lue')
    await p.waitForSelector('.annexe.gagne'); await p.click('.annexe .vert')
    let e = await pret(); await p.waitForTimeout(500); await capture('au-pied-du-banc')
    verif(e.joues.join() === joues, 'le jeu a fait avancer l’histoire')
    verif(e.annexes.traces.bouteilles === 1 && !e.ouverts.includes('annexe:bouteilles') && e.ouverts.includes('annexe:lettres'), 'registre : ' + JSON.stringify([e.annexes, e.ouverts]))
    await aller('port.quai'); await aller('port.bout-du-quai'); await dit('Encore une bouteille')
    e = await pret(); await p.waitForTimeout(500); await capture('une-autre')
    verif(e.ouverts.includes('annexe:bouteilles'), 'pas de nouvelle bouteille')
  } else {
    await toucher('annexe:bouteilles')
    await composer(LETTRES[1][0]); await composer(LETTRES[1][1])
    await dit('déjà prête'); await pret(); await p.waitForTimeout(400); await capture('les-six')
    await toucher('annexe:lettres'); await p.waitForSelector('.lettre-lue'); await p.locator('[aria-label="La lettre d’après"]').tap(); await p.waitForTimeout(200); await capture('relire')
    await p.click('.annexe-sortie'); await pret()
    await aller('port.quai'); await aller('port.bout-du-quai'); const e = await pret()
    verif(!e.ouverts.includes('annexe:bouteilles') && e.annexes.traces.bouteilles === 6, 'encore une bouteille après la dernière')
  }
})

// La page de relecture (outils/relecture/) : ce que les robots voient en jouant, sans rien changer aux robots.
// Chargé avant un robot (NODE_OPTIONS="--require …/espion.cjs", RELECTURE=<dossier>, RELECTURE_VOIE=<nom du robot>),
// il regarde chaque page ouverte : dès qu'une réplique, un écrit lu de près ou des boutons de choix changent, il note le
// lieu et garde l'image de la caméra ; à chaque farce, une petite suite d'images. Une ligne JSON par relevé
// (<dossier>/<voie>.jsonl), les images dans <dossier>/images/<voie>/.
const fs = require('node:fs')
const path = require('node:path')
const Module = require('node:module')
const dossier = process.env.RELECTURE, voie = process.env.RELECTURE_VOIE || 'essai'
const FARCES = !process.env.RELECTURE_SANS_FARCES

/** Dans chaque page (et chaque cadre) : dit au robot ce qui vient de changer à l'écran. */
function guetter() {
  if (window.__guet) return
  window.__guet = true
  const API = ['arrivee', 'tri', 'tournee', 'pont', 'riveEst', 'rive', 'grottes', 'bateau', 'nuit', 'montagne', 'train', 'annexePage', 'preparatifs', 'feteSommet', 'horloge', 'guet', 'mystere', 'descente', 'essai']
  const page = () => location.pathname.split('/').pop().replace('.html', '')
  const vu = (e) => !!e && !e.closest('[hidden]') && e.getClientRects().length > 0
  const texte = (e) => (e?.textContent ?? '').replace(/\s+/g, ' ').trim()
  const api = () => API.map((a) => window[a]).find((x) => x && typeof x.etat === 'function')
  const etat = () => { try { const e = api()?.etat() ?? {}; return { lieu: e.lieu ?? e.ici ?? '', etape: String(e.etape ?? e.vue ?? ''), moment: String(e.enCours?.moment ?? e.enCours ?? e.moment ?? '') } } catch { return { lieu: '' } } }
  // La barre d'essai des pages (Quai, Recommencer…) n'est pas dans le jeu : elle reste touchable, sans se voir.
  const style = document.createElement('style'); style.textContent = '#barre { opacity: 0 !important }'
  const mettre = () => (document.head ?? document.documentElement)?.append(style); if (document.head) mettre(); else addEventListener('DOMContentLoaded', mettre)
  let avant = { dit: '', ecrit: '', boutons: '' }, farces = null
  const dire = (genre, x) => { try { window.top.__relever(JSON.stringify({ genre, page: page(), ...etat(), ...x })) } catch { /* page qui se ferme */ } }
  setInterval(() => {
    const b = document.querySelector('#bulle'), dit = vu(b) ? texte(document.querySelector('#dit') ?? b) : ''
    if (dit && dit !== avant.dit) dire('dit', { qui: texte(document.querySelector('#qui')), texte: dit })
    const l = document.querySelector('#lecture-pres'), m = document.querySelector('#mots-passage'), ecrit = vu(l) ? texte(document.querySelector('#ecrit')) : vu(m) ? texte(m.querySelector('p')) : '' // #mots-passage : les mots qui restent à l'écran dans un passage secret
    if (ecrit && ecrit !== avant.ecrit) dire('ecrit', { texte: ecrit, style: vu(l) ? l.className.replace('lecture-pres', '').trim() : '' })
    const boutons = [...document.querySelectorAll('#choix-ecrit button, #choix button, #boutons button, .choix button')].filter(vu).map(texte).filter(Boolean).join(' | ')
    if (boutons && boutons !== avant.boutons) dire('choix', { texte: boutons })
    avant = { dit, ecrit, boutons }
    const f = window.__farces && api()?.farces?.()
    if (f?.jouees) {
      const lieu = f.noms.join()
      if (farces?.lieu === lieu) for (const n of f.jouees) if (!farces.jouees.includes(n)) dire('farce', { texte: n })
      farces = { lieu, jouees: [...f.jouees] }
    }
  }, 120)
}

async function brancher(page) {
  const sortie = path.join(dossier, voie + '.jsonl'), images = path.join(dossier, 'images', voie)
  fs.mkdirSync(images, { recursive: true })
  const deja = new Set(), debut = Date.now()
  let n = 0, cdp = null, file = Promise.resolve()
  const image = async (nom, q = 60) => {
    cdp ??= await page.context().newCDPSession(page)
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'webp', quality: q, optimizeForSpeed: true })
    fs.writeFileSync(path.join(images, nom), Buffer.from(data, 'base64'))
  }
  await page.exposeFunction('__relever', (json) => {
    const r = JSON.parse(json), cle = [r.genre, r.page, r.lieu, r.texte].join('|')
    if (deja.has(cle)) return
    deja.add(cle)
    const nom = `${process.pid}-${String(++n).padStart(4, '0')}`, t = Date.now()
    file = file.then(async () => {
      const l = { voie, n, t: Math.round((t - debut) / 1000), ...r, images: [] }
      try {
        if (r.genre === 'farce') {
          for (let i = 0; i < 9; i++) { const f = `${nom}-${i}.webp`; await image(f, 45); l.images.push(f); await new Promise((o) => setTimeout(o, 180)) }
        } else {
          await new Promise((o) => setTimeout(o, 350))   // la bulle s'est posée, la caméra est arrivée
          await image(nom + '.webp'); l.images.push(nom + '.webp')
        }
      } catch { /* la page s'est fermée : la ligne reste, sans image */ }
      l.images = l.images.map((f) => voie + '/' + f)
      fs.appendFileSync(sortie, JSON.stringify(l) + '\n')
    })
  })
  await page.addInitScript((f) => { window.__farces = f }, FARCES)
  await page.addInitScript(guetter)
}

if (dossier) {
  fs.mkdirSync(dossier, { recursive: true })
  const charger = Module._load, faits = new WeakSet()
  const autour = (o) => {
    const neuve = o.newPage.bind(o)
    o.newPage = async (...a) => { const p = await neuve(...a); if (!faits.has(p)) { faits.add(p); await brancher(p) } return p }
    return o
  }
  Module._load = function (nom, ...reste) {
    const m = charger.call(this, nom, ...reste)
    if (nom === 'playwright' && !faits.has(m)) {
      faits.add(m)
      const lancer = m.chromium.launch.bind(m.chromium)
      // Les robots qui ouvrent leur page en file:// attendent une page d'un seul tenant ; apercus/prologue partage ses fichiers.
      m.chromium.launch = async (o = {}, ...a) => {
        const b = autour(await lancer({ ...o, args: [...(o.args ?? []), '--allow-file-access-from-files'] }, ...a)), contexte = b.newContext.bind(b)
        b.newContext = async (...c) => autour(await contexte(...c))
        return b
      }
    }
    return m
  }
}

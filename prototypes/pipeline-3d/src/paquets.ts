// L'aventure en paquets (outils/lien-claude.cjs) : les milliers de petits fichiers du lien ★ (programmes, modèles, images, voix)
// rangés dans quelques dizaines de gros. Un hébergeur qui limite le nombre de demandes (GitHub, le 24/12 : le jeu restait sur son
// titre) n'en voit plus que quelques-unes par tableau.
//   - Rien à faire dans les pages : ce programme est écrit en tête de chacune par l'outil. Il va chercher les paquets de la page,
//     puis lance son programme. `fetch` et les images d'une adresse rangée (voix/…, mascottes/…, vestiaire/…) y sont servis tout seuls.
//   - Les paquets sont tenus par la page du dessus (jouer.html) : un tableau, dans son cadre, se sert de ce qu'elle a déjà.
//     Le navigateur les garde aussi d'une visite à l'autre (Cache Storage) : le nom d'un paquet est l'empreinte de son contenu.
//   - Un paquet qui n'arrive pas est redemandé, de moins en moins souvent ; l'attente et la panne se voient.

const TABLE = 'paquets/table.json'          // son nom ne change jamais : les pages non plus, d'une version à l'autre
/** paquets : nom et taille ; fichiers : adresse → paquet, début, taille ; pages et suites (imports à la demande) : leurs paquets. */
interface Table { paquets: [string, number][]; fichiers: Record<string, [number, number, number]>; pages: Record<string, number[]>; suites: Record<string, number[]>; voix: Record<string, number[]>; programmes: Record<string, string[]> }
interface Reserve {
  table: Promise<Table>
  lire(paquet: number, attendu?: boolean): Promise<Blob>
  fichier(adresse: string, attendu?: boolean): Promise<Blob | null>
  /** L'adresse (blob:) d'un fichier déjà là. */
  tout: Map<string, string>
  retour: Map<string, Blob>
}
type Fenetre = Window & typeof globalThis & {
  plumeReserve?: Reserve
  plumeAdresse(f: string): string
  plumeFichier(f: string): Promise<string>
  plumeImport(f: string): Promise<unknown>
  plumeAvance(page: string, combien: number, encore: () => boolean): Promise<void>
  plumePartir(page: string): Promise<void>
}
const ici = window as unknown as Fenetre
const delai = setTimeout.bind(window) as (f: () => void, ms: number) => number   // la pause (src/pause.ts) ne retient pas une lecture
const lireVrai = window.fetch.bind(window)
const TYPES: Record<string, string> = { js: 'text/javascript', json: 'application/json', mp3: 'audio/mpeg', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml' }

function creerReserve(): Reserve {
  const lus = new Map<number, Promise<Blob>>(), tout = new Map<string, string>(), retour = new Map<string, Blob>()
  const cache = (async () => { try { return await caches.open('plume-paquets') } catch { return null } })()

  // ─── Ce qui se voit : combien est arrivé, ou que la ligne est coupée ───
  const attendus = new Map<string, { n: number; sur: number }>()
  let mot: HTMLElement | null = null, panne = false, depuis = 0, tic = 0
  const dire = (): void => {
    let n = 0, sur = 0
    for (const a of attendus.values()) { n += a.n; sur += a.sur }
    if (!attendus.size) { clearInterval(tic); tic = 0; mot?.remove(); mot = null; return }
    if (!panne && Date.now() - depuis < 1500) return
    if (!mot) {
      mot = document.createElement('div')
      mot.style.cssText = 'position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:2147483600;background:#000a;color:#fff;font:15px sans-serif;padding:6px 14px;border-radius:9px;pointer-events:none;white-space:nowrap'
      document.documentElement.append(mot)
    }
    mot.textContent = panne ? 'La connexion coupe, je réessaie…' : `Chargement : ${sur ? Math.min(99, Math.floor(100 * n / sur)) : 0} %`
  }
  const attendre = <T>(cle: string, a: { n: number; sur: number }, p: Promise<T>): Promise<T> => {
    if (!attendus.size) depuis = Date.now()
    attendus.set(cle, a)
    if (!tic) tic = setInterval(dire, 250) as unknown as number
    const fini = () => { attendus.delete(cle); dire() }
    p.then(fini, fini)
    return p
  }

  async function chercher(nom: string, a: { n: number; sur: number }): Promise<Blob> {
    const garde = await cache
    if (nom !== TABLE) try { const r = await garde?.match(nom); if (r) { const b = await r.blob(); a.n = a.sur; return b } } catch { /* pas de réserve : le réseau */ }
    for (let essai = 0; ; essai++) {
      try {
        const r = await lireVrai(nom, nom === TABLE ? { cache: 'no-cache' } : {})
        if (!r.ok) throw new Error(`${nom} : ${r.status}`)
        const morceaux: BlobPart[] = []
        a.n = 0
        if (r.body) { const l = r.body.getReader(); for (;;) { const { done, value } = await l.read(); if (done) break; morceaux.push(value as BlobPart); a.n += value.length } }
        else morceaux.push(await r.arrayBuffer())
        const b = new Blob(morceaux)
        if (a.sur && b.size !== a.sur) throw new Error(`${nom} : ${b.size} octets sur ${a.sur}`)
        panne = false
        if (nom !== TABLE) void garde?.put(nom, new Response(b)).catch(() => {})
        return b
      } catch (e) {
        console.warn(`paquet redemandé (${essai + 1})`, e)
        panne = true
        await new Promise<void>((ok) => delai(ok, Math.min(30000, 1000 * 2 ** essai)))
      }
    }
  }
  const progresTable = { n: 0, sur: 0 }
  const table = attendre('table', progresTable, chercher(TABLE, progresTable).then(async (b) => JSON.parse(await b.text()) as Table))
  // Ce que gardait une version d'avant ne sert plus.
  void Promise.all([cache, table]).then(async ([c, t]) => {
    if (!c) return
    const bons = new Set(t.paquets.map((p) => p[0]).map((n) => new URL(n, location.href).href))
    for (const q of await c.keys()) if (!bons.has(q.url)) await c.delete(q)
  }).catch(() => {})

  const progres = new Map<number, { n: number; sur: number }>()
  const lire = (i: number, attendu = true): Promise<Blob> => {
    let p = lus.get(i)
    if (!p) {
      const a = { n: 0, sur: 0 }
      progres.set(i, a)
      p = table.then(async (t) => {
        a.sur = t.paquets[i][1]
        let b = await chercher(t.paquets[i][0], a)
        // Les textes (programmes, fiches) sont compressés ensemble ; un modèle, une image ou une voix l'est déjà.
        const tete = new Uint8Array(await b.slice(0, 2).arrayBuffer())
        if (t.paquets[i][0].includes('/textes-') && tete[0] === 0x1f && tete[1] === 0x8b) b = await new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).blob()
        for (const [f, [q, debut, taille]] of Object.entries(t.fichiers)) if (q === i) {
          const m = b.slice(debut, debut + taille, TYPES[f.slice(f.lastIndexOf('.') + 1)] ?? 'application/octet-stream'), u = URL.createObjectURL(m)
          tout.set(f, u)
          retour.set(u, m)
        }
        return b
      })
      lus.set(i, p)
    }
    return attendu ? attendre('p' + i, progres.get(i)!, p) : p
  }
  return {
    table, lire, tout, retour,
    async fichier(f, attendu = false) {
      const la = (await table).fichiers[f]
      if (!la) return null
      await lire(la[0], attendu)
      // Les voix se suivent dans l'ordre des scènes : la tranche d'après sera bientôt dite.
      if (f.endsWith('.mp3') && f.startsWith('voix/') && (await table).paquets[la[0] + 1]?.[0].includes('/voix-')) void lire(la[0] + 1, false)
      return retour.get(tout.get(f)!)!
    },
  }
}

/** L'adresse d'un fichier dans le dossier du lien (sans ./ ni ce qui suit ? ou #), ou null si elle mène ailleurs. */
const DOSSIER = new URL('.', location.href).href
function chemin(u: unknown): string | null {
  if (typeof u !== 'string' && !(u instanceof URL)) return null
  const s = String(u)
  if (/^(data|blob):/.test(s)) return null
  try { const h = new URL(s, location.href).href.split(/[?#]/)[0]; return h.startsWith(DOSSIER) ? decodeURI(h.slice(DOSSIER.length)) : null } catch { return null }
}

// L'adresse claude.ai ne transmet qu'un nom simple après # (lettres, chiffres, tirets) : `#aller-<page et départ>`, où tout autre
// caractère est écrit -xx (son code). Écrit par `adresse` (outils/relecture/page.html) et par la page des liens d'essai.
let ouvert = ''
function aller(): boolean {
  const m = /^#aller-([\w-]+)$/.exec(location.hash)
  const ou = m?.[1].replace(/-([0-9a-f]{2})/g, (_, x: string) => String.fromCharCode(parseInt(x, 16)))
  if (!ou || ou === ouvert || !/^[a-z0-9-]+\.html(#.*)?$/.test(ou)) return false   // une page d'ici, rien d'autre
  ouvert = ou
  location.replace(new URL(ou, location.href).href)
  return true
}

ici.plumePartir = async (page) => {
  addEventListener('hashchange', aller)
  if (aller()) return
  let R: Reserve | undefined
  try { for (let w: Fenetre = ici; !R && w !== w.parent; ) { w = w.parent as Fenetre; R = w.plumeReserve } } catch { /* au-dessus, un autre site */ }
  R = ici.plumeReserve = R ?? creerReserve()
  const r = R

  ici.plumeAdresse = (f) => r.tout.get(f) ?? f
  ici.plumeFichier = async (f) => { await r.fichier(f); return r.tout.get(f) ?? f }
  window.fetch = async (u, o) => {
    if (typeof u === 'string' && r.retour.has(u)) return new Response(r.retour.get(u))
    const c = chemin(u), b = c ? await r.fichier(c) : null
    return b ? new Response(b, { headers: { 'content-type': b.type } }) : lireVrai(u, o)
  }
  // Une image d'une adresse rangée : son adresse vraie arrive un peu après ; `decode` l'attend.
  const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')!, decode = HTMLImageElement.prototype.decode
  const enChemin = new WeakMap<HTMLImageElement, Promise<void>>()
  Object.defineProperty(HTMLImageElement.prototype, 'src', { ...src, set(this: HTMLImageElement, v: string) {
    const c = chemin(v)
    if (!c || /\.html$/.test(c)) { enChemin.delete(this); src.set!.call(this, v); return }
    const p = ici.plumeFichier(c).then((x) => { if (enChemin.get(this) === p) src.set!.call(this, x) })
    enChemin.set(this, p)
  } })
  HTMLImageElement.prototype.decode = async function () { await enChemin.get(this); return decode.call(this) }

  const t = await r.table
  ici.plumeImport = async (f) => { await Promise.all((t.suites[f] ?? []).map((i) => r.lire(i, false))); return import(/* @vite-ignore */ 'plume/' + f) }
  // Lire d'avance (src/avance.ts) : les paquets des `combien` pages suivantes, l'un après l'autre.
  ici.plumeAvance = async (de, combien, encore) => {
    const pages = Object.keys(t.pages), i = pages.indexOf(de)
    for (const p of [...(t.voix[de] ?? []), ...pages.slice(i + 1, i + 1 + combien).flatMap((x) => t.pages[x])]) { if (!encore()) return; await r.lire(p, false) }
  }
  const programmes = t.programmes[page]
  if (!programmes) return                    // le jeu (ile.html) a son programme dans sa page
  await Promise.all([...(t.pages[page] ?? []).map((i) => r.lire(i)), document.readyState === 'loading' ? new Promise((ok) => document.addEventListener('DOMContentLoaded', ok)) : 0])
  const carte = document.createElement('script')
  carte.type = 'importmap'
  carte.textContent = JSON.stringify({ imports: Object.fromEntries([...Object.keys(t.fichiers)].filter((f) => f.startsWith('assets/') && f.endsWith('.js') && r.tout.has(f)).map((f) => ['plume/' + f.slice(7), r.tout.get(f)!])) })
  document.head.append(carte)
  for (const p of programmes) await import(/* @vite-ignore */ 'plume/' + p)
  // Les voix du début de la page, pendant que l'enfant regarde.
  const v = t.voix[page]?.[0]
  if (v !== undefined) void r.lire(v, false)
}

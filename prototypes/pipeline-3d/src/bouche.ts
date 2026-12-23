// La bouche de celui qui parle, calée sur ce qu'on ENTEND (Jérémie, 23/12 : « ça sonne faux souvent »). Commun à toutes
// les pages : la voix (src/voix.ts) s'en sert, une page ne demande que `voix.bouche(qui)`.
//   - une réplique ENREGISTRÉE : ses ouvertures ont été mesurées sur le son (outils/voix/bouches.py → bouches.json, à côté
//     de index.json) et se lisent à l'instant où en est le son lui-même, pas à l'horloge de la page ;
//   - sans mesure (son tout neuf, voix du navigateur, page muette) : les syllabes du TEXTE et ses pauses, étalées sur la
//     durée connue ou estimée, et recalées à chaque mot quand le navigateur le dit ;
//   - une page de lieu dans un cadre (src/pilote.ts) n'a pas de voix : `boucheEnCours()` lit celle de la page du moteur.

const IMAGES = 30                       // ouvertures par seconde (outils/voix/bouches.py)
/** La bouche se forme un peu avant que le son sorte. */
const AVANCE = 0.03

/** Les mesures d'un dossier de voix (clé → "taille:ouvertures"), chargées une fois ; vide si absent. */
const mesures = new Map<string, Promise<Record<string, string>>>()
export function chargerBouches(dossier: string): Promise<Record<string, string>> {
  let m = mesures.get(dossier)
  if (!m) mesures.set(dossier, m = fetch(dossier + 'bouches.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})))
  return m
}

/** L'ouverture (0 à 1) à l'instant t d'un son mesuré. */
export function lireBouche(mesure: string, t: number): number {
  const x = Math.max(0, (t + AVANCE) * IMAGES), i = Math.floor(x), debut = mesure.indexOf(':') + 1
  const a = (n: number) => (debut + n < mesure.length ? parseInt(mesure[debut + n], 36) / 35 : 0)
  return a(i) + (a(i + 1) - a(i)) * (x - i)
}

interface Temps { car: number; de: number; a: number; k: number }
/** Les syllabes d'un texte et ses pauses, en temps relatifs (une syllabe : 1) ; `car` : où elle est écrite. */
export function syllabes(texte: string): { temps: Temps[]; total: number } {
  const temps: Temps[] = []
  let u = 0
  for (const m of texte.toLowerCase().matchAll(/([aàâeéèêëiîïoôuùûüyœæ]+)|([,;:–—])|([.!?…]+)/g)) {
    if (m[2]) { u += 1.2; continue }
    if (m[3]) { u += 2.2; continue }
    // Un « e » final ne se dit pas (« lettre », « lettres », « regardent »), sauf dans « le », « de », « les »…
    const suite = texte.slice(m.index + m[1].length), mot = /[\p{L}]*$/u.exec(texte.slice(0, m.index))![0]
    if (m[1] === 'e' && mot.length > 1 && /^(s|nt)?(?!\p{L})/u.test(suite)) continue
    const k = /[aàâèêœæ]|ei|oi/.test(m[1]) ? 1 : /[oôeéë]/.test(m[1]) && m[1] !== 'ou' ? 0.75 : 0.5
    temps.push({ car: m.index, de: u, a: u + 1, k })
    u += 1
  }
  // La pause qui finit la phrase ne se compte pas.
  return { temps, total: temps.at(-1)?.a ?? 0 }
}

/** La bouche d'un texte dit sans mesure : `duree` en secondes ; `mot(car)` la recale quand le navigateur dit où il en est. */
export class BoucheTexte {
  private readonly s: ReturnType<typeof syllabes>
  private ancre = { t: 0, u: 0 }
  constructor(texte: string, private readonly duree: number) { this.s = syllabes(texte) }
  mot(car: number, t: number): void {
    const s = this.s.temps.find((x) => x.car >= car)
    if (s) this.ancre = { t, u: s.de }
  }
  a(t: number): number {
    const u = this.ancre.u + ((t - this.ancre.t) * this.s.total) / this.duree
    const s = this.s.temps.find((x) => u >= x.de && u < x.a)
    return s ? s.k * Math.sin(Math.PI * (u - s.de)) ** 2 : 0
  }
}

/** Où en est un son, en secondes : certains navigateurs ne rafraîchissent `currentTime` que de temps en temps. */
export function suivreSon(son: HTMLAudioElement): () => number {
  let vu = -1, quand = 0
  return () => {
    const t = son.currentTime, m = performance.now() / 1000
    if (t !== vu) { vu = t; quand = m }
    return son.paused ? t : t + Math.min(0.25, m - quand) * son.playbackRate
  }
}

type Fenetre = Window & { plumeBouche?: () => number }
/** La voix de cette page donne sa bouche (et celle des lieux dans son cadre). */
export function donnerBouche(f: () => number): void { if (typeof window !== 'undefined') (window as Fenetre).plumeBouche = f }
/** L'ouverture de celui qui parle en ce moment, qui que ce soit : pour un lieu dans un cadre, qui sait déjà qui parle. */
export function boucheEnCours(): number {
  const w = window as Fenetre
  if (w.plumeBouche) return w.plumeBouche()
  try { return (parent as Fenetre).plumeBouche?.() ?? 0 } catch { return 0 }
}

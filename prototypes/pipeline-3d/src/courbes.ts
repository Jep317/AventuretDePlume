// Les petites courbes et le faux hasard que tout le monde emploie. Sans dépendance : n'importe quel fichier peut l'importer.

/** De 0 à 1 en douceur : part et arrive sans à-coup ; avant 0 et après 1, il ne bouge plus. */
export const lisse = (u: number): number => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x) }
/** La même, pour un `u` déjà entre 0 et 1 (rien ne l'y ramène). */
export const lisseBrut = (u: number): number => u * u * (3 - 2 * u)

/** Un faux hasard de 0 à 1, toujours le même pour le même numéro (`i`), ou pour la même case (`i`, `k`). */
export const hasardDe = (i: number): number => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }
export const hasardEn = (i: number, k: number): number => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s) }

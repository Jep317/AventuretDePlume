// Les fichiers de l'atelier lus sur le disque (dossier modele/), pour les outils sans navigateur.
import { readFileSync } from 'node:fs'
import type { Ressources } from '../src/tableau'

export const racine = (p: string) => new URL('../' + p, import.meta.url).pathname
export const disque: Ressources = {
  async glb(chemin) {
    const b = readFileSync(racine('modele/' + chemin))
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer
  },
  async fiche(chemin) {
    return JSON.parse(readFileSync(racine('modele/' + chemin), 'utf8'))
  },
}

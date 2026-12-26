// Les écritures d'une page (Andika, l'attachée de l'école), prêtes avant qu'on peigne un texte dans une image. Chaque page donne
// les fichiers dont elle a besoin : ainsi une page sans attachée ne la lit pas.
import { octets } from './rendu'

/** Charge ces écritures l'une après l'autre (nom → fichier) ; tenu quand elles sont prêtes. */
export async function chargerPolices(polices: Record<string, string>): Promise<void> {
  for (const [nom, fichier] of Object.entries(polices)) {
    const f = new FontFace(nom, octets(fichier))
    await f.load()
    ;(document.fonts as unknown as { add(f: FontFace): void }).add(f)
  }
}

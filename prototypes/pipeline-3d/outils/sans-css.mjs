// Le contrôle sans navigateur (outils/controle.ts) lit les mêmes fichiers que les pages, et une page peut tirer une
// feuille de style (tableau.ts → objets trouvés → panneau.css) : Node ne sait pas la lire et s'arrête. Ici, une feuille
// de style est lue comme un fichier vide.
// Usage : npx tsx --import ./outils/sans-css.mjs outils/controle.ts scene/pomme.json
import { registerHooks } from 'node:module'
registerHooks({
  load(url, contexte, suite) {
    if (url.split('?')[0].endsWith('.css')) return { format: 'module', source: '', shortCircuit: true }
    return suite(url, contexte)
  },
})

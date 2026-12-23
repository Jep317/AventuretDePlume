// Les lettres de l'école (Andika) pour les pages sans dessin 3D à elles (la nuit, l'accueil du lien) : sans cela, ce que
// l'enfant y lit (la gazette, le carnet, les boutons) s'écrivait dans la police de l'appareil.
// `import './andika'` suffit : la page n'attend pas, les mots changent de lettres quand elles sont lues.
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'

const f = new FontFace('Andika', `url(${andika})`)
;(document.fonts as unknown as { add(f: FontFace): void }).add(f)
void f.load()

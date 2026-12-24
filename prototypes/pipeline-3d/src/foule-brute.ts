// Pour le banc seulement (outils/foule.cjs) : la foule en modèles entiers, pour comparer (foule-essai.ts, `#foule=brute`).
export const GLB = import.meta.glob('../modele/{anatole,gisele,suzette,rosalie,hector,capitaine,margot,mila,milo,lucie,lucien,augustin,firmin,ondine,noisette,moka,chevrette,perle,brindille,copeau,leo,lola,lili,lino,lulu}/{anatole,gisele,suzette,rosalie,hector,capitaine,margot,mila,milo,lucie,lucien,augustin,firmin,ondine,noisette,moka,chevrette,perle,brindille,copeau,leo,lola,lili,lino,lulu}.glb', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
export const PNG = import.meta.glob('../modele/{anatole,gisele,suzette,rosalie,hector,capitaine,margot,mila,milo,lucie,lucien,augustin,firmin,ondine,noisette,moka,chevrette,perle,brindille,copeau,leo,lola,lili,lino,lulu}/{anatole,gisele,suzette,rosalie,hector,capitaine,margot,mila,milo,lucie,lucien,augustin,firmin,ondine,noisette,moka,chevrette,perle,brindille,copeau,leo,lola,lili,lino,lulu}.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
/** Et l'inverse, `#foule=tout-leger` : le premier rang aussi en modèles légers. */
export const LEGERS = {
  GLB: import.meta.glob('../modele/{plume,barnabe,berenice,pepin}/{plume,barnabe,berenice,pepin}.glb', { query: '?leger', import: 'default', eager: true }) as Record<string, string>,
  PNG: import.meta.glob('../modele/{plume,barnabe,berenice,pepin}/{plume,barnabe,berenice,pepin}.png', { query: '?leger', import: 'default', eager: true }) as Record<string, string>,
}

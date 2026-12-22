/**
 * Partie du mot visée par chaque indice des dictées fournies, pour donner d'abord
 * l'indice sur ce que l'enfant n'a pas encore trouvé (demande de Jérémie, 19/12).
 *
 * Clé : « dictée/mot ». Une entrée par indice, dans l'ordre des indices du mot :
 * le mot écrit en entier avec [crochets] autour des lettres concernées.
 * Des indices voisins identiques forment une suite donnée dans l'ordre
 * (ex. lettre muette en 3 temps). Les mots à une seule suite d'indices n'ont pas besoin d'entrée.
 * Si le parent modifie les indices d'un mot, ces repères ne s'appliquent plus
 * et les indices reviennent dans leur ordre d'origine.
 */
const M3 = (at: string) => [at, at, at]

export const HINT_FOCUS: Record<string, string[]> = {
  'd2/tout-a-coup': ['tout[ ]à[ ]coup', 'tout [à] coup', ...M3('tou[t] à coup'), ...M3('tout à cou[p]')],
  'd2/ecouter': ['[é]c[ou]ter', 'écout[er]'],
  'd2/beaucoup': ['b[eau]coup', 'beau[cou]p', ...M3('beaucou[p]')],
  'd3/ballon': ['ba[ll]on', 'ball[on]'],
  'd3/fleur': ['fl[eu]r', 'fl[eu]r', 'fleu[r]'],
  'd3/arriver': ['a[rr]iver', 'arriv[er]'],
  'd3/garcon': ['gar[ç]on', 'garç[on]'],
  'd5/vacances': ['vac[an]ces', 'vacan[ces]'],
  'd5/temps': ['t[em]ps', ...M3('tem[ps]')],
  'd5/enfant': ['[en]f[an]t', ...M3('enfan[t]')],
  'd5/parents': ['par[en]ts', ...M3('paren[ts]')],
  'd6/chanter': ['[ch][an]ter', 'chant[er]'],
  'd6/chercher': ['[ch]er[ch]er', 'cherch[er]'],
  'd6/chaud': ['[ch][au]d', ...M3('chau[d]')],
  'd6/chaude': ['[ch][au]de', 'chau[de]'],
  'd7/anorak': ['anora[k]', 'a[n]o[r]ak'],
  'd7/quand': ['[qu]and', 'qu[an]d', ...M3('quan[d]')],
  'd7/quinze': ['[qu]inze', 'qu[in][ze]'],
  'd7/quarante': ['[qu]arante', 'quar[an][te]'],
  'd7-plus/tableaux': ['tabl[eau]x', ...M3('tableau[x]')],
  'd7-plus/chambre': ['[ch]ambre', 'ch[am]bre'],
  'd7-plus/beaucoup': ['b[eau]coup', 'beauc[ou]p', ...M3('beaucou[p]')],
  'd7-plus/cadeau': ['[c]adeau', 'cad[eau]'],
  'd7-plus/dessus': ['de[ss]us', ...M3('dessu[s]')],
  'd7-plus/dehors': ['de[h]or[s]', 'de[h]ors', 'dehor[s]'],
  'd7-plus/devant': ['dev[an]t', ...M3('devan[t]')],
  'd8/attraper': ['a[tt]raper', 'a[tt]raper', 'attrap[er]'],
  'd8/lunettes': ['lune[tt]es', 'lune[tt]es', ...M3('lunette[s]')],
  'd8/dent': ['d[en]t', ...M3('den[t]')],
  'd8/terre': ['te[rr]e', 'te[rr]e', 'terr[e]'],
  'd8/dehors': ['de[h]or[s]', 'de[h]ors', 'dehor[s]'],
  'd8/demander': ['dem[an]der', 'demand[er]'],
  'd9/apporter': ['a[pp]orter', 'a[pp]orter', 'apport[er]'],
  'd9/apres': ['apr[è]s', ...M3('aprè[s]')],
  'd9/pendant': ['p[en]d[an]t', 'p[en]d[an]t', ...M3('pendan[t]')],
  'd9/chambre': ['[ch]ambre', 'ch[am]bre'],
  'd9/branche': ['br[an]che', 'bran[ch]e', 'branch[e]'],
  'd10/telephone': ['t[é]l[é]phone', 'télé[ph]one', 'téléphon[e]'],
  'd10/entrer': ['[en]trer', 'entr[er]'],
  'd10/nez': ['n[ez]', 'n[ez]'],
  'd10/cahier': ['ca[h]ier', 'ca[h]ier', 'cahi[er]'],
  'd10/journee': ['j[ou]rnée', 'journ[é]e', 'journé[e]'],
  'd10/annee': ['a[nn]ée', 'a[nn]ée', 'ann[ée]'],
}

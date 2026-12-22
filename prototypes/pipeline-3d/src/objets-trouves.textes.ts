// Les objets trouvés (jeu annexe 12, lot JA4) : tout ce qui se lit et tout ce qui se dit. PROPOSÉ, à relire en jeu par
// Jérémie. Les petites annonces se lisent (la voix ne les dit que si l'enfant demande à lire avec Plume) ; les répliques
// sont enregistrées par outils/voix/repliques.ts.
import type { Emotion } from '../../../src/adventure/noyau/emotions'

export interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1, nuance?: string): Replique => ({ qui, texte, emotion: { nom, force, ...(nuance ? { nuance } : {}) } })

/** L'étagère : cinq objets perdus, et trois que personne ne réclame, qui ressemblent chacun à un autre. */
export const SUR_L_ETAGERE = ['moufles', 'montre', 'toupie', 'lunettes', 'collier', 'reveil', 'helice', 'chaussettes'] as const
export type Trouve = (typeof SUR_L_ETAGERE)[number]

/** À qui est chaque objet, et ses deux annonces (on tourne quand tout a été rendu). Il faut lire TOUTE l'annonce : une
 *  seule phrase ne suffit pas toujours (les moufles aussi sont douces, la toupie aussi tourne, le réveil aussi est rond). */
export const PERDUS: Record<string, { objet: Trouve; annonces: [string, string] }> = {
  lucien: { objet: 'chaussettes', annonces: ['Elles sont douces.\nJe les mets aux pieds pour dormir.', 'J’ai perdu mes deux amies.\nElles ont des rayures, et la nuit, elles me tiennent chaud aux pieds.'] },
  mila: { objet: 'lunettes', annonces: ['Je les pose sur mon nez.\nSans elles, les petites lettres sont floues.', 'Hier, j’ai lu mon livre à l’envers !\nIl me les faut pour bien voir.'] },
  milo: { objet: 'helice', annonces: ['Elle est rouge.\nJe la mets sur ma casquette. Elle tourne quand je cours.', 'Elle tourne avec le vent, mais ce n’est pas un jouet.\nElle va sur ma tête.'] },
  hector: { objet: 'montre', annonces: ['Elle est ronde et elle a une chaîne.\nAvec elle, je suis toujours à l’heure.', 'Elle me dit l’heure, mais elle ne sonne jamais.\nElle brille comme de l’or.'] },
  lucie: { objet: 'collier', annonces: ['On dirait des petites pommes rouges.\nJe les porte autour du cou.', 'Il est rouge et il fait un rond.\nJe le mets pour être belle, pas pour jouer.'] },
}
/** Les tours : la dernière annonce du premier est une surprise (Milo a oublié qu'elle est de lui). */
export const TOURS: string[][] = [['lucien', 'mila', 'milo'], ['hector', 'lucie']]
export const NOM: Record<string, string> = { lucien: 'Lucien', mila: 'Mila', milo: 'Milo', hector: 'Hector', lucie: 'Lucie' }

export const PROPOSER = [
  d('milo', 'Plume ! Je garde les objets trouvés. Mais je ne sais plus à qui ils sont !', 'gene', 1, 'il rit de lui-même'),
  d('milo', 'Tu m’aides à les rendre ?', 'curiosite'),
]
export const REPROPOSER = [d('milo', 'Il reste des objets perdus sur l’étagère ! Tu m’aides encore ?', 'curiosite')]
export const TOUT_REPERDU = [d('milo', 'Tu ne vas pas me croire. Ils ont encore tout perdu !', 'surprise', 2), d('milo', 'On recommence ?', 'malice')]
export const PLUS_TARD = d('milo', 'D’accord ! Je garde tout ici. Enfin… j’essaie !', 'joie')
export const CONSIGNE = d('milo', 'Lis la petite annonce, puis touche le bon objet.', 'enthousiasme')
export const SUIVANTE = d('milo', 'Voilà une autre annonce !', 'enthousiasme')
export const RELANCE = d('plume', 'Je relis l’annonce, puis je touche un objet sur l’étagère.', 'calme')
export const NOTES = {
  relire: d('plume', 'Non, pas celui-là. Je relis l’annonce.', 'calme'),
  tout: d('plume', 'Il faut que toute l’annonce soit vraie, du début à la fin.', 'curiosite'),
  ecarte: d('plume', 'Je mets de côté ce que j’ai déjà essayé.', 'calme'),
}
export const TROUVE = d('plume', 'C’est ça ! J’appelle le propriétaire.', 'joie')
export const MERCIS: Record<string, Replique> = {
  lucien: d('lucien', 'Hmm… Mes chaussettes de nuit ! Je vais mieux dormir. Enfin… encore mieux.', 'joie', 1, 'ensommeillé'),
  mila: d('mila', 'Mes lunettes ! Oh… Milo, tu as de la confiture sur le nez !', 'joie', 2),
  milo: d('milo', 'Mais… c’est mon hélice ! C’est moi qui ai écrit l’annonce !', 'surprise', 2),
  hector: d('hector', 'Ma montre ! J’avais trois minutes de retard. Trois ! Merci bien.', 'joie', 2, 'digne et ému'),
  lucie: d('lucie', 'Mes petites pommes ! Un jour, j’ai failli les croquer. Merci.', 'tendresse', 2),
}
export const FINI = d('milo', 'Tout le monde a retrouvé ses affaires ! Moi aussi, c’est rare !', 'joie', 2)
export const FINI_TOUT = d('milo', 'Il ne reste que des choses sans maître. Ou alors, elles sont à moi ?', 'malice')

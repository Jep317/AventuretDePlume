// L'onglet « Jeux et défis » de la page de relecture : tout ce qui se joue, chacun avec le départ qui l'ouvre tout de suite
// dans jouer.html. Un défi de l'histoire part de src/departs.ts (`depart=…`), un jeu du village de `annexe=…`, un courrier de
// `mots=…`. Un défi ajouté au jeu ajoute sa ligne ici.
import { COURRIER_DU_JEU } from '../../../../src/adventure/courrier/jeu'
import { JEUX } from '../../src/annexes'
import { DEPARTS } from '../../src/departs'
import { MASCOTTES } from '../../src/heros'

export interface Defi {
  titre: string
  /** Ce que l'enfant fait, en une phrase. */
  fait: string
  /** Ce qui suit `jouer.html#`. */
  essai: string
  /** La case de histoire.ts où tout se relit. */
  tableau: string
  /** Ses textes (src/<module>.textes.ts), quand le tableau réunit plusieurs jeux : ses voix manquantes se comptent là. */
  module?: string
  /** Une seule mascotte peut le jouer. */
  heros?: string
}
export interface Groupe { titre: string; si?: string; l: Defi[] }

const D = (id: string, fait: string, tableau: string): Defi => ({ titre: DEPARTS[id].titre, fait, essai: `depart=${id}&sans-annexes`, tableau })
/** Les jeux dont le fichier de textes ne porte pas leur nom. */
const TEXTES: Record<string, string> = { boulangerie: 'gouter', gazette: 'reporter', 'album-capitaine': 'photos-capitaine', echo: 'echo-farceur', 'panneaux-observatoire': 'panneaux' }
const J = (annexe: string, titre: string, fait: string, tableau: string, ou = 'tournee', plus = ''): Defi => ({ titre, fait, essai: `tableau=${ou}&seulement&annexe=${annexe}${plus}&annexes=neuf&jeu`, tableau, module: TEXTES[annexe] ?? annexe })
const E = (essai: string, titre: string, fait: string, tableau: string): Defi => ({ titre, fait, essai, tableau })
const P = (heros: string, essai: string, titre: string, fait: string): Defi => ({ titre: `${MASCOTTES[heros]} : ${titre}`, fait, essai: `${essai}&jeu&annexes=neuf`, tableau: `p-${heros}`, heros })

const HISTOIRE: Groupe[] = [
  { titre: 'Le courrier envolé', l: [
    E('tableau=arrivee&seulement&sansmer', 'La lettre violette', 'Lire la lettre et y répondre.', 'quai'),
    D('casier', 'Lire le nom sur chaque enveloppe et la ranger dans la bonne case.', 'poste'),
    E('tableau=tournee&seulement&livrer', 'La rue de Mirabou', 'Glisser les trois lettres de Barnabé dans la bonne boîte.', 'rue'),
    D('lettres-envolees', 'Chercher les cinq lettres emportées par le vent.', 'place'),
    D('lettres-a-rendre', 'Toutes les lettres sont trouvées : lire à qui et où les porter.', 'rue'),
  ] },
  { titre: 'Le pont du moulin', l: [
    D('notice', 'Lire la notice et remettre les cinq planches dans l’ordre.', 'augustin'),
    D('fagots', 'Lire la liste et choisir le bon bois, trois fois.', 'barrage'),
    D('barrage', 'Lire le plan et poser chaque chose à sa place.', 'barrage'),
    D('grenier', 'Recoller les mots coupés en deux.', 'grenier'),
    D('radeau', 'Lire le plan, poser les troncs, les attacher et pousser.', 'radeau'),
    E('tableau=pont&seulement&liane&sans-annexes', 'La liane', 'Se balancer avec Noisette et Moka.', 'radeau'),
    E('tableau=grottes-jeu&seulement&sans-annexes', 'La cloche des grottes', 'Lire l’inscription et sonner le bon nombre de fois.', 'grottes'),
    E('tableau=grottes-jeu&seulement&echo&sans-annexes', 'L’écho dans le noir', 'Suivre la clochette de Mamie Bérénice.', 'galerie'),
    E('tableau=grottes-jeu&seulement&carrefour&sans-annexes', 'Les plaques du carrefour', 'Lire les deux plaques et choisir la sortie.', 'galerie'),
    E('tableau=bateau&seulement&sans-annexes', 'La pancarte « Prochain départ »', 'Lire l’heure de la marée haute, puis régler l’heure du départ.', 'bateau'),
    D('passe', 'Toucher Augustin ou Firmin et leur montrer le vieux plan pour les réconcilier.', 'reconciliation'),
    D('chantier-a-trois', 'Lire le plan de Firmin, puis celui d’Augustin, et toucher les bons morceaux dans l’ordre.', 'passe'),
    D('deux-mots', 'Toucher Augustin ou Firmin, le lendemain de la tempête, et lire leurs deux mots.', 'reconciliation'),
    E('tableau=pont&seulement&firmin&sans-annexes', 'Le dos de Firmin', 'Traverser la rivière sur le dos du castor.', 'passe'),
  ] },
  { titre: 'La rive est et la nuit de tempête', l: [
    D('barometre', 'Toucher le baromètre de la halte, le lire et prévenir le village.', 'barometre'),
    D('plan-de-la-nuit', 'Placer chaque ami au bon endroit, puis veiller au port, à la boulangerie et à la rivière.', 'qg'),
    D('deuxieme-lettre', 'Au matin, lire la lettre et la ranger au tableau d’enquête.', 'enquete'),
  ] },
  { titre: 'Là-haut', l: [
    D('foret', 'Trouver et lire le poème bleu et ce que cache le tronc creux.', 'foret'),
    D('balancoire', 'Monter à l’alpage avec Noisette et Moka, ou par le sentier.', 'foret'),
    D('alpage', 'Remettre la lettre, lire le mot de Gisèle et donner la pomme à Chevrette.', 'alpage'),
    D('observatoire', 'Lire le mot de la porte, réveiller le professeur le soir et lui donner sa lettre.', 'observatoire'),
    D('luge', 'Regarder au télescope, puis descendre en évitant les bosses.', 'retour'),
    D('indices', 'Ranger tous les indices : qui, comment, pourquoi.', 'enquete'),
    D('poeme-de-pepin', 'Poser le poème devant le tronc, puis choisir : sans nom, ou signé avec Pépin.', 'foret'),
  ] },
  { titre: 'Les lettres violettes et l’horloge', l: [
    E('tableau=guet', 'La nuit de guet', 'Choisir une cachette, éteindre la lampe et lire la troisième lettre.', 'guet'),
    E('tableau=horloge', 'Quelle heure est-il ?', 'Comparer deux montres et régler l’heure vraie.', 'horloge-heure'),
    E('tableau=horloge&depuis=roue', 'Trouver la roue', 'Lire la notice et trouver la roue à douze dents.', 'horloge-roue'),
    E('tableau=horloge&depuis=tour', 'Remonter l’horloge', 'Faire les trois gestes de la notice dans l’ordre, puis mettre l’heure vraie.', 'horloge-sonne'),
  ] },
  { titre: 'La fête de la Grande Lanterne', l: [
    E('tableau=preparatifs&voie=A', 'Préparer la fête', 'Écrire les cartons d’invitation, charger les caisses et choisir une lumière.', 'fete-poste'),
    E('tableau=sentier-jeu', 'La montée au sommet', 'Lire la lettre de Mamie Bérénice et trouver le bon panneau, à trois carrefours.', 'montee'),
  ] },
]
const VILLAGE: Groupe = { titre: 'Les jeux du village et de l’île', l: [
  J('mot-doux', 'Le mot doux', 'Choisir un mot gentil et à qui le donner.', 'j-mila'),
  J('boulangerie', 'Le goûter de Rosalie', 'Lire le billet, servir et compter les gemmes.', 'j-boulangerie'),
  J('ardoise', 'L’ardoise de l’auberge', 'Écrire un menu.', 'j-boulangerie'),
  J('theatre', 'Le petit théâtre', 'Choisir une histoire et écrire les mots qui manquent.', 'j-theatre'),
  J('objets-trouves', 'Les objets trouvés', 'Lire les étiquettes et trouver à qui est chaque objet.', 'j-poste'),
  J('carte-postale', 'La carte postale', 'Composer une carte pour un ami.', 'j-poste'),
  J('jardin', 'Le jardin des mots', 'Écrire un mot pour faire pousser une plante.', 'j-jardin'),
  J('bateau-papier', 'Le bateau de papier', 'Écrire son nom et le lancer sur le ruisseau.', 'j-poste'),
  J('reves', 'Le rêve de Lucien', 'Écrire un mot qui devient un rêve.', 'j-jardin'),
  J('facades', 'Les couleurs de Lili', 'Lire les consignes et repeindre les façades.', 'j-couleurs'),
  J('souhaits', 'La boîte à souhaits', 'Lire les souhaits et choisir ce que le village construit.', 'j-couleurs', 'tournee', '&apres-tempete'),
  J('marelle', 'La marelle de Lulu', 'Sauter sur les mots dans l’ordre de la phrase.', 'j-enfants'),
  J('blagues', 'Barnabé doit rire', 'Lire trois fins et choisir celle qui fait rire.', 'j-enfants'),
  J('lino-lit', 'Lino lit', 'Suivre la phrase et toucher le mot que Lino a mal lu.', 'j-lino', 'pont'),
  J('gazette', 'La gazette de Margot', 'Regarder l’image et choisir le titre du journal.', 'j-gazette'),
  J('album-capitaine', 'L’album du Capitaine', 'Lire trois légendes et coller la bonne sous la photo.', 'j-album'),
  J('pelotes', 'Les pelotes de Gisèle', 'Lire la commande et remplir le panier.', 'j-poste', 'montagne'),
  J('chef-de-halte', 'Le chef de halte', 'Lire les billets, trouver les wagons, et régler l’heure du départ.', 'j-halte', 'rive-est'),
  J('vide-grenier', 'Le vide-grenier d’Augustin', 'Écrire les étiquettes et rendre la monnaie.', 'j-grenier', 'pont'),
  J('heure-du-bain', 'L’heure du bain de Perle', 'Lire l’heure de la mer et régler la pancarte.', 'j-bain', 'bateau'),
  J('echo', 'L’écho farceur', 'Lire la phrase de l’écho et trouver le mot qu’il a changé.', 'j-echo', 'grottes-jeu'),
  J('copeau', 'Que dit Copeau ?', 'Lire trois phrases et choisir celle qui dit ce que Copeau fait.', 'j-copeau', 'pont'),
  J('bouteilles', 'Les bouteilles à la mer', 'Remettre en ordre les morceaux d’une vieille lettre.', 'j-bouteilles'),
  J('siestes', 'Les siestes du chat', 'Croiser le chat endormi, au fil de l’histoire, et choisir la phrase de son carnet qui va avec l’endroit.', 'j-siestes'),
  J('panneaux', 'Les pancartes de Chevrette, à l’alpage', 'Remettre chaque pancarte au bon endroit.', 'j-lahaut', 'montagne'),
  J('panneaux-observatoire', 'Les pancartes de Chevrette, à l’observatoire', 'Remettre chaque pancarte au bon endroit.', 'j-lahaut', 'montagne'),
  J('etoiles', 'Les étoiles d’Anatole', 'Relier les lettres du ciel pour écrire un mot.', 'j-lahaut', 'montagne'),
  J('machine', 'La machine à inventions', 'Écrire une phrase avec trois rouleaux, puis lire les commandes du village.', 'j-lahaut', 'montagne'),
  J('chanson', 'La chanson de Pépin (dès qu’on l’a rencontré)', 'Choisir les mots qui riment pour finir la chanson.', 'j-lahaut', 'montagne'),
] }
const PASSAGES: Groupe = { titre: 'Les passages secrets', si: 'chacun se joue avec sa mascotte', l: [
  P('pistache', 'tableau=grottes-jeu&seulement&brasero', 'le brasero', 'Allumer le brasero et lire la salle peinte.'),
  P('boulon', 'tableau=tournee&seulement&machine', 'la vieille machine', 'Remettre la machine en marche.'),
  P('gribouille', 'tableau=pont&seulement&rocher', 'le gros rocher', 'Pousser le rocher et découvrir la cascade.'),
  P('roussette', 'tableau=montagne&seulement&piste', 'la piste', 'Suivre la piste jusqu’au terrier.'),
  P('rubis', 'tableau=tournee&seulement&horloge', 'l’horloge à oiseau', 'Rechanter l’air de l’horloge.'),
  P('caramel', 'tableau=montagne&seulement&ravin', 'le ravin', 'Sauter jusqu’au jardin caché.'),
  P('paillette', 'tableau=grottes-jeu&seulement&cristaux', 'les cristaux', 'Éveiller les cristaux et lire leurs mots.'),
] }

/** `nom` : le nom d'un personnage ; `mot` : ce qui s'écrit pour un mot des dictées. */
export function groupes(nom: (id: string) => string, mot: (dictee: string, id: string) => string): Groupe[] {
  const c = (id: string, titre: string, fait: string): Defi => ({ titre, fait, essai: `courrier&mots=${id}`, tableau: 'courrier' })
  const lettres = COURRIER_DU_JEU.flatMap((x) => (x.sorte === 'a-porter' ? [c(x.lettre.id, `Une lettre pour ${nom(x.pour)}`, `« ${x.lettre.texte} »`)] : []))
  const petits = COURRIER_DU_JEU.flatMap((x) => (x.sorte === 'petit-mot' ? [c(x.lettre.id, `Un petit mot${x.jour ? `, ${x.jour}` : ''}${x.quand ? `, ${x.quand.map((q) => ({ matin: 'le matin', soir: 'le soir', 'apres-midi': 'l’après-midi' })[q] ?? q).join(' ou ')}` : ''}`, `« ${x.lettre.texte} »`)] : []))
  const colis = COURRIER_DU_JEU.flatMap((x) => (x.sorte === 'colis' ? [c(x.colis.id, `Colis ${x.colis.dictees.map((d) => d.replace(/^d(\d+)p$/, '$1 (plus)').replace(/^d/, '')).join(', ')}`, `Écrire sous la dictée : ${x.colis.mots.map((m) => mot(m.dictee, m.mot)).join(', ')}.`)] : []))
  const tout = [...HISTOIRE, VILLAGE, PASSAGES, { titre: 'Courrier : les lettres à porter', l: lettres }, { titre: 'Courrier : les petits mots', l: petits }, { titre: 'Courrier : les colis à étiqueter', si: 'un mot de la dictée à écrire', l: colis }]
  const la = tout.flatMap((g) => g.l.map((d) => d.essai)).join(' ')
  const manque = [...Object.keys(DEPARTS).filter((id) => !la.includes(`depart=${id}&`)), ...JEUX.filter((j) => j.pret && !la.includes(`annexe=${j.id}&`)).map((j) => j.id)]
  if (manque.length) throw new Error(`Jeux et défis (outils/relecture/defis.ts) : il manque ${manque.join(', ')}`)
  return tout
}

// Écrit la liste des répliques à fabriquer (qui, texte, émotion, réglage Chatterbox) pour outils/voix.
// Lancer (racine du dépôt) : npx tsx prototypes/pipeline-3d/outils/voix/repliques.ts /tmp/lignes.json
import { writeFileSync } from 'node:fs'
import { AVENTURE } from '../../../../src/adventure/histoire'
import * as PROLOGUE from '../../../../src/adventure/histoire/prologue'
import * as PONT from '../../../../src/adventure/histoire/pont'
import * as CHANTIER from '../../../../src/adventure/histoire/chantier'
import * as RIVE from '../../../../src/adventure/histoire/rive-est'
import * as TEMPETE from '../../../../src/adventure/histoire/tempete'
import * as FETE from '../../../../src/adventure/histoire/fete'
import * as AIDES from '../../src/aides.textes'
import * as SOCLE_ANNEXES from '../../src/annexes.textes'
import * as FIN_JOURNEE from '../../src/fin-journee.textes'
import * as MOT_DOUX from '../../src/mot-doux.textes'
import * as ETOILES from '../../src/etoiles.textes'
import * as PANNEAUX from '../../src/panneaux.textes'
import * as PELOTES from '../../src/pelotes.textes'
import * as ATTENTE from '../../src/attente.textes'
import * as POTEAU from '../../src/poteau.textes'
import * as TABLEAU_ENQUETE from '../../src/tableau.textes'
import * as POMME from '../../src/pomme.textes'
import * as THEATRE from '../../src/theatre.textes'
import * as GOUTER from '../../src/gouter.textes'
import * as ARDOISE from '../../src/ardoise.textes'
import * as FACADES from '../../src/facades.textes'
import * as SOUHAITS from '../../src/souhaits.textes'
import * as LINO_LIT from '../../src/lino-lit.textes'
import * as BLAGUES from '../../src/blagues.textes'
import * as MARELLE from '../../src/marelle.textes'
import * as REPORTER from '../../src/reporter.textes'
import * as PHOTOS from '../../src/photos-capitaine.textes'
import * as TROUVES from '../../src/objets-trouves.textes'
import * as CARTE from '../../src/carte-postale.textes'
import * as DROLE from '../../src/drole.textes'
import * as COURRIER from '../../../../src/adventure/courrier/jeu.textes'
import * as COLIS from '../../../../src/adventure/courrier/colis.textes'
import * as PASSAGES from '../../src/passages.textes'
import * as JARDIN from '../../src/jardin.textes'
import * as REVES from '../../src/reves.textes'
import * as BATEAU from '../../src/bateau.textes'
import * as CHEF_DE_HALTE from '../../src/chef-de-halte.textes'
import * as VIDE_GRENIER from '../../src/vide-grenier.textes'
import * as BAIN from '../../src/heure-du-bain.textes'
import * as REGLER_HEURE from '../../src/regler-heure.textes'
import * as BATEAU_PAPIER from '../../src/bateau-papier.textes'
import * as CHEMINS_DITS from '../../src/chemins-dits.textes'
import * as MONTEE_BALANCOIRE from '../../src/balancoire-monte.textes'
import * as MATIN from '../../src/matin-place.textes'
import * as HORLOGE from '../../src/horloge.textes'
import * as SOMMET from '../../src/fete-sommet.textes'
import * as MACHINE from '../../src/machine.textes'
import * as ECHO from '../../src/echo-farceur.textes'
import * as COPEAU from '../../src/copeau.textes'
import * as BOUTEILLES from '../../src/bouteilles.textes'
import * as SIESTES from '../../src/siestes.textes'
import * as CHANSON from '../../src/chanson.textes'
import * as GUIDE from '../../src/guide.textes'
import * as PREPARATIFS from '../../src/preparatifs.textes'
import { CARACTERES } from '../../../../src/adventure/histoire/caracteres'
import { reglageVoix, type Emotion } from '../../../../src/adventure/noyau/emotions'

{
  const sortie = process.argv[2] ?? 'lignes.json'
  const car = new Map(CARACTERES.map((c) => [c.id, c]))
  const vu = new Map<string, { qui: string; texte: string; emotion?: Emotion }>()
  const fouiller = (x: unknown): void => {
    if (Array.isArray(x)) { x.forEach(fouiller); return }
    if (!x || typeof x !== 'object') return
    const o = x as Record<string, unknown>
    if (typeof o.qui === 'string' && typeof o.texte === 'string') vu.set(o.qui + '|' + o.texte, { qui: o.qui, texte: o.texte, emotion: o.emotion as Emotion | undefined })
    Object.values(o).forEach(fouiller)
  }
  fouiller(AVENTURE)
  // Les répliques dites hors des moments (arrivées dans un lieu, indices) : tout ce que les fiches exportent.
  for (const m of [PROLOGUE, PONT, CHANTIER, RIVE, TEMPETE, FETE]) fouiller(Object.values(m))
  // Les jeux annexes (hors du moteur) : le socle, puis un fichier de textes par jeu.
  for (const m of [AIDES, SOCLE_ANNEXES, FIN_JOURNEE, MOT_DOUX, ETOILES, PANNEAUX, PELOTES, THEATRE, ATTENTE, GOUTER, ARDOISE, TROUVES, CARTE, FACADES, SOUHAITS, REPORTER, PHOTOS, LINO_LIT, BLAGUES, MARELLE, POTEAU, TABLEAU_ENQUETE, POMME, DROLE, PASSAGES, COURRIER, COLIS, JARDIN, PREPARATIFS, REVES, BATEAU, BATEAU_PAPIER, CHEF_DE_HALTE, VIDE_GRENIER, BAIN, REGLER_HEURE, CHEMINS_DITS, MONTEE_BALANCOIRE, MATIN, HORLOGE, SOMMET, MACHINE, CHANSON, ECHO, COPEAU, BOUTEILLES, SIESTES, GUIDE]) fouiller(Object.values(m))
  const lignes = [...vu.values()].map((l) => ({ ...l, reglage: reglageVoix(car.get(l.qui), l.emotion), timbre: car.get(l.qui)?.voix.timbre }))
  writeFileSync(sortie, JSON.stringify({ lignes, caracteres: CARACTERES.map((c) => ({ id: c.id, nom: (c as { nom?: string }).nom, voix: c.voix })) }, null, 1))
}

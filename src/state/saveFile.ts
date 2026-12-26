import { readSaveFile, replaceAll, type SaveData } from './store'

/**
 * Le fichier de sauvegarde du parent : la sauvegarde du jeu et, dans `aventure`, les parties de l'aventure en 3D.
 * L'aventure (prototypes/pipeline-3d) range tout ce qu'elle garde dans des clés à elle, une série par mascotte :
 * où l'enfant en est, ses choix, ses jeux et ses timbres, son courrier, sa carte postale. Elles sont copiées telles
 * quelles, sans les lire : une clé nouvelle est donc prise d'office, et chaque page relit la sienne avec méfiance.
 */
const PREFIX = 'plume.aventure.'
type Adventure = Record<string, string>

export function adventureEntries(): Adventure {
  const out: Adventure = {}
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      const v = k?.startsWith(PREFIX) ? localStorage.getItem(k) : null
      if (k && v !== null) out[k] = v
    }
  } catch {
    /* le navigateur refuse sa mémoire : il n'y a pas de partie gardée */
  }
  return out
}

/** Le texte du fichier à télécharger. Sans aventure commencée, le champ manque, comme dans les anciens fichiers. */
export function writeSaveFile(save: SaveData): string {
  const adventure = adventureEntries()
  return JSON.stringify({ ...save, aventure: Object.keys(adventure).length ? adventure : undefined }, null, 2)
}

/** Lit le fichier choisi. `adventure` est null s'il n'en contient pas (fichier d'avant, ou aventure pas commencée). */
export function readFullSave(text: string): { save: SaveData; adventure: Adventure | null } {
  const { aventure: raw, ...save } = readSaveFile(text) as SaveData & { aventure?: unknown }
  const entries =
    raw && typeof raw === 'object' ? Object.entries(raw).filter((e): e is [string, string] => e[0].startsWith(PREFIX) && typeof e[1] === 'string') : []
  return { save, adventure: entries.length ? Object.fromEntries(entries) : null }
}

/** Remplace tout par le contenu du fichier. Sans aventure dans le fichier, celle de l'appareil reste. */
export function restoreSave({ save, adventure }: { save: SaveData; adventure: Adventure | null }) {
  if (adventure) {
    const before = adventureEntries()
    try {
      putAdventure(adventure)
    } catch {
      putAdventure(before)
      throw new Error('l’aventure n’a pas pu être enregistrée (mémoire du navigateur pleine ou refusée). Rien n’a été changé.')
    }
  }
  replaceAll(save)
}

/** Où chaque mascotte en est de l'histoire (prototypes/pipeline-3d/src/reprise.ts) : cette clé pour Plume, `.pistache`… pour les autres. */
const STORY = PREFIX + 'reprise.essai'

/** Les mascottes qui ont une histoire commencée, par la clé de leur partie. */
export function startedStories(): { key: string; name: string }[] {
  return Object.keys(adventureEntries())
    .filter((k) => k === STORY || k.startsWith(STORY + '.'))
    .sort()
    .map((key) => {
      const model = key.slice(STORY.length + 1) || 'plume'
      return { key, name: model[0].toUpperCase() + model.slice(1) }
    })
}

/** Remet l'histoire d'une mascotte au début. Ses choix et ses journées s'oublient au nouveau départ (jouer.ts) ; ses jeux et ses timbres restent. */
export function restartStory(key: string) {
  localStorage.removeItem(key)
}

function putAdventure(entries: Adventure) {
  for (const k of Object.keys(adventureEntries())) localStorage.removeItem(k)
  for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v)
}

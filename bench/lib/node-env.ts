// Node n'a pas le stockage du navigateur : une version en mémoire suffit au banc d'essai
// (réglages du jeu, rien n'est gardé). À importer avant le code du jeu.
const mem = new Map<string, string>()
;(globalThis as unknown as { localStorage: unknown }).localStorage ??= {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, String(v)),
  removeItem: (k: string) => void mem.delete(k),
}

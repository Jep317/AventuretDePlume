/**
 * Accès au micro sur téléphone : savoir pourquoi il est refusé, et le redemander simplement.
 * - Navigateur intégré d'une appli (WebView Android : « ; wv) » dans l'agent) : le micro y est
 *   souvent impossible. On propose d'ouvrir le jeu dans Chrome.
 * - Fenêtre d'autorisation fermée ou ignorée : un toucher suffit à la redemander.
 * - Micro bloqué pour le site : seul le réglage du site le débloque ; on affiche le chemin
 *   exact, et le jeu repart tout seul dès que l'autorisation change.
 */

export type MicPermission = 'granted' | 'denied' | 'prompt' | 'unknown'

const ua = () => (typeof navigator !== 'undefined' ? navigator.userAgent : '')

export const isAndroid = () => /Android/i.test(ua())
export const isIOS = () => /iPhone|iPad|iPod/i.test(ua()) || (/Macintosh/.test(ua()) && typeof document !== 'undefined' && 'ontouchend' in document)

/** Navigateur intégré d'une autre appli (lien ouvert depuis une messagerie, Claude…). */
export function isInAppBrowser(): boolean {
  const u = ua()
  return /; wv\)/.test(u) || /FBAN|FBAV|Instagram|Line\/|Snapchat|GSA\//.test(u)
}

/** Lien qui ouvre la page en cours dans Chrome (Android). */
export function chromeIntentUrl(href = typeof location !== 'undefined' ? location.href : ''): string {
  const u = new URL(href)
  return `intent://${u.host}${u.pathname}${u.search}${u.hash}#Intent;scheme=${u.protocol.replace(':', '')};package=com.android.chrome;end`
}

/** État de l'autorisation du micro pour ce site, si le navigateur sait le dire. */
export async function micPermission(): Promise<MicPermission> {
  try {
    const p = await navigator.permissions?.query({ name: 'microphone' as PermissionName })
    return (p?.state as MicPermission) ?? 'unknown'
  } catch {
    return 'unknown'
  }
}

/** Appelle `cb` quand l'autorisation du micro change (réglage du site modifié). */
export function onMicPermissionChange(cb: (s: MicPermission) => void): () => void {
  let status: PermissionStatus | null = null
  let off = false
  const h = () => status && cb(status.state as MicPermission)
  navigator.permissions
    ?.query({ name: 'microphone' as PermissionName })
    .then((s) => {
      if (off) return
      status = s
      s.addEventListener('change', h)
    })
    .catch(() => {})
  // Retour sur la page après être allé dans les réglages : on revérifie.
  const vis = () => {
    if (document.visibilityState === 'visible') void micPermission().then(cb)
  }
  document.addEventListener('visibilitychange', vis)
  return () => {
    off = true
    status?.removeEventListener('change', h)
    document.removeEventListener('visibilitychange', vis)
  }
}

/** Demande le micro (à appeler depuis un toucher) ; true s'il est accordé. */
export async function requestMic(): Promise<boolean> {
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: true })
    s.getTracks().forEach((t) => t.stop())
    return true
  } catch {
    return false
  }
}

/** Chemin à suivre pour débloquer le micro du site, selon l'appareil. */
export function unblockSteps(): string[] {
  if (isIOS())
    return ['Touche « aA » (ou l’icône à gauche de l’adresse).', 'Choisis « Réglages du site web ».', 'Micro : « Autoriser ».']
  if (isAndroid())
    return [
      'Touche l’icône à gauche de l’adresse du site (petits curseurs ou cadenas).',
      'Touche « Autorisations », puis « Micro ».',
      'Choisis « Autoriser ».',
    ]
  return ['Clique sur l’icône à gauche de l’adresse du site.', 'Micro : « Autoriser ».']
}

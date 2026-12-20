import { useEffect, useState } from 'react'
import { clearClips, clipSamples, exportZip, harvestOn, listClips, onHarvestChange, RATE, setHarvestOn, setLabel, type ClipLabel, type ClipMeta } from '../audio/harvest'
import { useSave } from '../state/store'

/** Espace parent › Sons de lecture : récolte sur l'appareil, réécoute, avis du parent, export pour le banc d'essai. */
export function HarvestTab() {
  const engine = useSave((s) => s.settings.engine)
  const [on, setOn] = useState(harvestOn())
  const [clips, setClips] = useState<ClipMeta[] | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [all, setAll] = useState(false)
  const reload = () => void listClips().then(setClips, () => setClips([]))
  useEffect(() => onHarvestChange(() => setOn(harvestOn())), [])
  useEffect(reload, [])

  const seconds = (clips ?? []).reduce((s, c) => s + c.seconds, 0)
  const labeled = (clips ?? []).filter((c) => c.label).length
  const shown = [...(clips ?? [])].reverse().slice(0, all ? undefined : 30)

  const doExport = async () => {
    setMsg('Préparation du fichier…')
    try {
      const { data, count } = await exportZip()
      const url = URL.createObjectURL(new Blob([data as BlobPart], { type: 'application/zip' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `plume-sons-${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')}.zip`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 5000)
      setMsg(`Fichier téléchargé : ${count} morceau(x).`)
    } catch (e) {
      setMsg(`Export impossible : ${(e as Error).message}`)
    }
  }

  const label = async (c: ClipMeta, v: ClipLabel) => {
    const next = c.label === v ? undefined : v
    await setLabel(c.id, next)
    setClips((cs) => cs?.map((x) => (x.id === c.id ? { ...x, label: next } : x)) ?? null)
  }

  return (
    <div className="ptab">
      <section className="pcard">
        <h2>Sons de lecture</h2>
        <p className="muted">
          Pour améliorer l’écoute de Plume avec une vraie voix d’enfant. Quand c’est activé, chaque mot ou phrase lu à voix haute est gardé
          <strong> uniquement sur cet appareil</strong>, avec ce qui était attendu et ce que Plume a décidé. Rien n’est envoyé sur Internet.
          Vous pouvez réécouter, dire si c’était bien lu, exporter un fichier ou tout effacer.
        </p>
        <label className="toggle">
          <input type="checkbox" checked={on} onChange={(e) => setHarvestOn(e.target.checked)} />
          <span>Garder les sons de lecture sur cet appareil</span>
        </label>
        {on && engine !== 'pronunciada' && (
          <p className="error-text">
            Seul le moteur « Pronunciada » (réglages du micro) enregistre le son : avec le moteur actuel, rien n’est gardé.
          </p>
        )}
        <p className="muted">
          {clips === null
            ? 'Lecture…'
            : `${clips.length} morceau(x), ${seconds < 60 ? `${Math.round(seconds)} s` : `${fr(seconds / 60)} min`} de voix, ${fr((seconds * RATE * 2) / 1e6)} Mo · ${labeled} avec votre avis. Au-delà de 200 Mo, les plus anciens sont effacés.`}
        </p>
        <div className="row">
          <button type="button" className="pbtn primary" disabled={!clips?.length} onClick={doExport}>
            Exporter (.zip)
          </button>
          <button type="button" className="pbtn" onClick={reload}>
            Actualiser
          </button>
          <button
            type="button"
            className="pbtn danger"
            disabled={!clips?.length}
            onClick={() => confirm('Effacer tous les sons gardés sur cet appareil ?') && void clearClips().then(reload)}
          >
            Tout effacer
          </button>
        </div>
        {msg && <p className="ok-text">{msg}</p>}
      </section>
      {!!clips?.length && (
        <section className="pcard">
          <h2>Réécouter</h2>
          <p className="muted">
            Votre avis rend les sons bien plus utiles : « Bien lu » si l’enfant a lu correctement, « Erreur » s’il s’est trompé, « Ignorer » pour
            un bruit ou une autre voix.
          </p>
          <ul className="harvest-list">
            {shown.map((c) => (
              <li key={c.id}>
                <button type="button" className="pbtn" aria-label="Écouter" onClick={() => void play(c.id)}>
                  ▶
                </button>
                <div className="harvest-text">
                  <strong>{c.item}</strong>
                  <span className="muted">
                    {' '}
                    · {new Date(c.at).toLocaleString('fr-FR', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })} ·{' '}
                    {c.ignored ? 'ignoré (bruit)' : c.ok ? 'accepté par Plume' : 'refusé par Plume'}
                  </span>
                  <div className="muted harvest-detail">{c.summary}</div>
                </div>
                <div className="harvest-labels">
                  {(
                    [
                      ['bien', 'Bien lu'],
                      ['erreur', 'Erreur'],
                      ['ignorer', 'Ignorer'],
                    ] as [ClipLabel, string][]
                  ).map(([v, t]) => (
                    <button key={v} type="button" className={`pbtn${c.label === v ? ' primary' : ''}`} onClick={() => void label(c, v)}>
                      {t}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          {!all && clips.length > shown.length && (
            <button type="button" className="pbtn" onClick={() => setAll(true)}>
              Tout afficher ({clips.length})
            </button>
          )}
        </section>
      )}
    </div>
  )
}

const fr = (x: number) => (Math.round(x * 10) / 10).toString().replace('.', ',')

let ctx: AudioContext | null = null
let playing: AudioBufferSourceNode | null = null
async function play(id: string) {
  const pcm = await clipSamples(id)
  if (!pcm) return
  ctx ??= new AudioContext()
  void ctx.resume()
  playing?.stop()
  const b = ctx.createBuffer(1, pcm.length, RATE)
  const ch = b.getChannelData(0)
  for (let i = 0; i < pcm.length; i++) ch[i] = pcm[i] / 32768
  const src = ctx.createBufferSource()
  src.buffer = b
  src.connect(ctx.destination)
  src.start()
  playing = src
}

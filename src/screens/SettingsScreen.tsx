import { useState, type ChangeEvent } from 'react'
import { Dialog } from '../components/Dialog'
import { allGames } from '../domain/kinds'
import { plural } from '../domain/format'
import type { AppData, Theme } from '../domain/types'
import { useApp } from '../state/context'
import { browserStorage, RECOVERY_KEY } from '../storage/store'
import {
  exportBereCsv,
  exportCsv,
  exportGaudiCsv,
  exportRiversCsv,
  exportHotCsv,
  exportJson,
  exportPointsCsv,
  exportWinnerCsv,
  mergeData,
  readBackup,
} from '../storage/transfer'

const THEMES: [Theme, string][] = [
  ['system', 'Match device'],
  ['light', 'Light'],
  ['dark', 'Dark'],
]

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

const today = () => new Date().toISOString().slice(0, 10)

function readRecovery(): string | null {
  try {
    return browserStorage()?.getItem(RECOVERY_KEY) ?? null
  } catch {
    return null
  }
}

export function SettingsScreen() {
  const { data, dispatch, confirm, notify, reset, replaceData } = useApp()
  const [incoming, setIncoming] = useState<AppData | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const recovery = readRecovery()

  const chooseFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return
    setImportError(null)
    try {
      const result = readBackup(await file.text())
      if (result.ok) setIncoming(result.data)
      else setImportError(`${result.error} Nothing was changed.`)
    } catch {
      setImportError('The file could not be read. Nothing was changed.')
    }
    // Lets the same file be chosen again.
    input.value = ''
  }

  const merge = (backup: AppData) => {
    const result = mergeData(data, backup)
    replaceData(result.data)
    setIncoming(null)
    const changes = result.addedPlayers + result.addedGames + result.updated
    notify(
      changes === 0
        ? 'Everything in this backup is already here'
        : `Added ${plural(result.addedPlayers, 'player')} and ${plural(result.addedGames, 'game')}, updated ${result.updated}`,
    )
  }

  const eraseAll = async () => {
    const yes = await confirm({
      title: 'Delete all data?',
      body: `This permanently deletes ${plural(data.players.length, 'player')}, ${plural(allGames(data).length, 'game')} and any unfinished game from this browser. Export a backup first if you might want them back.`,
      action: 'Delete everything',
      danger: true,
    })
    if (!yes) return
    reset()
    notify('All data deleted')
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1>Settings</h1>
      <section>
        <h2 className="mb-2">Theme</h2>
        <div className="flex" role="group" aria-label="Theme">
          {THEMES.map(([theme, label]) => (
            <button
              key={theme}
              aria-pressed={data.preferences.theme === theme}
              className={`-ml-px min-h-12 flex-1 border border-field-line first:ml-0 first:rounded-l-md last:rounded-r-md ${
                data.preferences.theme === theme ? 'bg-action font-bold text-on-action' : 'bg-slab'
              }`}
              onClick={() => dispatch({ type: 'setPreferences', patch: { theme } })}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2>Your data</h2>
        <p>
          Players and games are stored only in this browser on this device. They are not synchronized
          with your other devices, and clearing the browser's site data deletes them. Export a backup
          to keep a copy or to move to another device.
        </p>
        <div className="grid gap-2">
          <button
            className="btn"
            onClick={() =>
              download(
                `scorecards-backup-${today()}.json`,
                exportJson(data, new Date().toISOString()),
                'application/json',
              )
            }
          >
            Export backup (JSON)
          </button>
          <label className="btn focus-within:outline-3 focus-within:outline-ink">
            Import backup
            <input type="file" accept=".json,application/json" className="sr-only" onChange={chooseFile} />
          </label>
          {importError && (
            <p role="alert" className="text-danger">
              {importError}
            </p>
          )}
          <button
            className="btn"
            disabled={data.games.length === 0}
            onClick={() =>
              // The byte order mark makes Excel read accented names correctly.
              download(`akropolis-games-${today()}.csv`, `\uFEFF${exportCsv(data.games, data.players)}`, 'text/csv')
            }
          >
            Export Akropolis results (CSV)
          </button>
          <button
            className="btn"
            disabled={data.bereGames.length === 0}
            onClick={() =>
              download(`6-bere-games-${today()}.csv`, `\uFEFF${exportBereCsv(data.bereGames, data.players)}`, 'text/csv')
            }
          >
            Export 6 bere results (CSV)
          </button>
          <button
            className="btn"
            disabled={data.hotGames.length === 0}
            onClick={() =>
              download(`hot-streak-games-${today()}.csv`, `\uFEFF${exportHotCsv(data.hotGames, data.players)}`, 'text/csv')
            }
          >
            Export Hot Streak results (CSV)
          </button>
          <button
            className="btn"
            disabled={data.gaudiGames.length === 0}
            onClick={() =>
              download(`gaudi-games-${today()}.csv`, `\uFEFF${exportGaudiCsv(data.gaudiGames, data.players)}`, 'text/csv')
            }
          >
            Export Gaudi results (CSV)
          </button>
          <button
            className="btn"
            disabled={data.riversGames.length === 0}
            onClick={() =>
              download(`12-rivers-games-${today()}.csv`, `\uFEFF${exportRiversCsv(data.riversGames, data.players)}`, 'text/csv')
            }
          >
            Export 12 Rivers results (CSV)
          </button>
          <button
            className="btn"
            disabled={data.pointsGames.length === 0}
            onClick={() =>
              download(`points-games-${today()}.csv`, `\uFEFF${exportPointsCsv(data.pointsGames, data.players)}`, 'text/csv')
            }
          >
            Export Points results (CSV)
          </button>
          <button
            className="btn"
            disabled={data.winnerGames.length === 0}
            onClick={() =>
              download(`winner-games-${today()}.csv`, `\uFEFF${exportWinnerCsv(data.winnerGames, data.players)}`, 'text/csv')
            }
          >
            Export Winner results (CSV)
          </button>
          {recovery && (
            <button className="btn" onClick={() => download('scorecards-damaged-data.txt', recovery, 'text/plain')}>
              Download damaged data
            </button>
          )}
          <button className="btn btn-danger" onClick={eraseAll}>
            Delete all data
          </button>
        </div>
      </section>

      <section className="space-y-2">
        <h2>Install</h2>
        <p>
          The app works offline after the first visit. To add it to your home screen, use Install app
          or Add to Home Screen in the browser menu.
        </p>
      </section>

      <section className="space-y-2 text-sm text-ink-soft">
        <h2 className="text-ink">About</h2>
        <p>
          Game Scorecards is an unofficial fan-made utility. It is not affiliated with or
          endorsed by Gigamic. Akropolis was designed by Jules Messaud and is published by Gigamic.
          6 bere (6 nimmt!) was designed by Wolfgang Kramer and is published by AMIGO. Hot
          Streak was designed by Jon Perry and is published by CMYK. Gaudi was designed by Dani Garcia and
          is published by Devir. 12 Rivers is published by Good Games Publishing. None of these publishers
          is affiliated with this app.
        </p>
      </section>

      {incoming && (
        <Dialog title="Import this backup?" onClose={() => setIncoming(null)}>
          <p>
            It contains {plural(incoming.players.length, 'player')} and{' '}
            {plural(allGames(incoming).length, 'game')}
            {incoming.draft ||
            incoming.bereDraft ||
            incoming.hotDraft ||
            incoming.gaudiDraft ||
            incoming.riversDraft ||
            incoming.pointsDraft ||
            incoming.winnerDraft
              ? ', plus an unfinished game'
              : ''}.
          </p>
          <p className="mt-2">
            Merging adds what is missing and keeps the most recently edited version of each record.
            Replacing deletes everything that is here now.
          </p>
          <div className="mt-5 grid gap-2">
            <button className="btn btn-primary" onClick={() => merge(incoming)}>
              Merge
            </button>
            <button
              className="btn btn-danger"
              onClick={() => {
                replaceData(incoming)
                setIncoming(null)
                notify('Data replaced')
              }}
            >
              Replace everything
            </button>
            <button className="btn" onClick={() => setIncoming(null)}>
              Cancel
            </button>
          </div>
        </Dialog>
      )}
    </div>
  )
}

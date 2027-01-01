import { useRef, useState, type ChangeEvent } from 'react'
import { Dialog } from '../components/Dialog'
import { Row, RowGroup } from '../components/Rows'
import { Segments } from '../components/Segments'
import { allGames } from '../domain/kinds'
import { contactUrl, OPERATOR } from '../domain/operator'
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
  const [exporting, setExporting] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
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
        : `Added ${plural(result.addedPlayers, 'player')} and ${plural(result.addedGames, 'result')}, updated ${result.updated}`,
    )
  }

  const eraseAll = async () => {
    const yes = await confirm({
      title: 'Delete all data?',
      body: `This permanently deletes ${plural(data.players.length, 'player')}, ${plural(allGames(data).length, 'game')}, your library and any unfinished game from this browser. Save a backup first if you might want them back.`,
      action: 'Delete everything',
      danger: true,
    })
    if (!yes) return
    reset()
    notify('All data deleted')
  }

  const { top } = data.preferences
  const tables = [
    { name: 'Akropolis', file: 'akropolis', games: data.games.length, csv: () => exportCsv(data.games, data.players) },
    { name: '6 bere', file: '6-bere', games: data.bereGames.length, csv: () => exportBereCsv(data.bereGames, data.players) },
    { name: 'Hot Streak', file: 'hot-streak', games: data.hotGames.length, csv: () => exportHotCsv(data.hotGames, data.players) },
    { name: 'Gaudi', file: 'gaudi', games: data.gaudiGames.length, csv: () => exportGaudiCsv(data.gaudiGames, data.players) },
    { name: '12 Rivers', file: '12-rivers', games: data.riversGames.length, csv: () => exportRiversCsv(data.riversGames, data.players) },
    { name: 'Games with points', file: 'points', games: data.pointsGames.length, csv: () => exportPointsCsv(data.pointsGames, data.players) },
    { name: 'Games with a winner', file: 'winner', games: data.winnerGames.length, csv: () => exportWinnerCsv(data.winnerGames, data.players) },
  ].filter(({ games }) => games > 0)

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1>Settings</h1>
      <RowGroup title="Library">
        <Row
          label="Top of the library"
          hint={`${{ favorites: 'Favorites', recent: 'Recent', both: 'Favorites and recent' }[top.show]}, ${top.count} games`}
          href="#/settings/top"
        />
        <Row label="Add games" hint="One game, or your whole collection" href="#/add" />
      </RowGroup>
      <section className="space-y-2">
        <h2>Theme</h2>
        <Segments
          label="Theme"
          options={THEMES}
          value={data.preferences.theme}
          onChange={(theme) => dispatch({ type: 'setPreferences', patch: { theme } })}
        />
      </section>
      <section className="space-y-2">
        <RowGroup title="Your data">
          <Row
            label="Save a backup"
            hint="Everything, in one file"
            onClick={() =>
              download(`scorecards-backup-${today()}.json`, exportJson(data, new Date().toISOString()), 'application/json')
            }
          />
          <Row label="Restore a backup" hint="You can merge it or replace everything" onClick={() => fileInput.current?.click()} />
          {tables.length > 0 && (
            <Row label="Export results as a table" hint="CSV, one file for each game" onClick={() => setExporting(true)} />
          )}
          {recovery && (
            <Row label="Download damaged data" onClick={() => download('scorecards-damaged-data.txt', recovery, 'text/plain')} />
          )}
          <Row label="Delete all data" danger onClick={() => void eraseAll()} />
        </RowGroup>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          tabIndex={-1}
          aria-label="Backup file"
          onChange={chooseFile}
        />
        {importError && (
          <p role="alert" className="text-danger">
            {importError}
          </p>
        )}
        <p className="text-sm text-ink-soft">
          Everything is stored only in this browser on this device. Clearing the browser’s site data deletes it, so save a
          backup now and then, or to move to another device.
        </p>
      </section>
      <RowGroup title="About and legal">
        <Row label="Privacy" href="#/privacy" />
        <Row label="Terms of use" href="#/terms" />
        <Row label="About, credits and licenses" href="#/about" />
        <Row label="Report a problem" hint={OPERATOR.email ? 'Opens an email' : 'Opens the public issue list on GitHub'} href={contactUrl} />
      </RowGroup>
      <p className="text-sm text-ink-soft">
        The app works offline after the first visit. To add it to your home screen, use Install app or Add to Home Screen in
        the browser menu.
      </p>
      <p className="text-center text-sm text-ink-soft">Game Scorecards {__APP_VERSION__}</p>

      {exporting && (
        <Dialog title="Export results as a table" onClose={() => setExporting(false)}>
          <div className="mt-4 grid gap-2">
            {tables.map(({ name, file, games, csv }) => (
              <button
                key={file}
                className="btn"
                // The byte order mark makes Excel read accented names correctly.
                onClick={() => download(`${file}-games-${today()}.csv`, `\uFEFF${csv()}`, 'text/csv')}
              >
                {name}, {plural(games, 'game')}
              </button>
            ))}
            <button className="btn btn-quiet" onClick={() => setExporting(false)}>
              Close
            </button>
          </div>
        </Dialog>
      )}
      {incoming && (
        <Dialog title="Restore this backup?" onClose={() => setIncoming(null)}>
          <p>
            It contains {plural(incoming.players.length, 'player')} and{' '}
            {plural(allGames(incoming).length, 'result')}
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

import { useRef, useState, type ChangeEvent } from 'react'
import { AccountSection } from '../components/AccountSection'
import { Dialog } from '../components/Dialog'
import { Row, RowGroup } from '../components/Rows'
import { Segments } from '../components/Segments'
import { allGames, GAME_NAMES } from '../domain/kinds'
import { contactUrl, OPERATOR } from '../domain/operator'
import { plural } from '../domain/format'
import type { AppData } from '../domain/types'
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
import { choices, language, LANGUAGES, t } from '../i18n'

const THEMES = choices([
  ['system', 'Match device'],
  ['light', 'Light'],
  ['dark', 'Dark'],
])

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

export function SettingsScreen({ signInProblem }: { signInProblem?: string }) {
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
      else setImportError(t('{error} Nothing was changed.', { error: result.error }))
    } catch {
      setImportError(t('The file could not be read. Nothing was changed.'))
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
        ? t('Everything in this backup is already here')
        : t('Added {n:player} and {m:result}, updated {updated}', { n: result.addedPlayers, m: result.addedGames, updated: result.updated }),
    )
  }

  const eraseAll = async () => {
    const yes = await confirm({
      title: t('Delete all data?'),
      body: t('This permanently deletes {n:player}, {m:game}, your library and any unfinished game from this browser. Save a backup first if you might want them back.', { n: data.players.length, m: allGames(data).length }),
      action: t('Delete everything'),
      danger: true,
    })
    if (!yes) return
    reset()
    notify(t('All data deleted'))
  }

  const { top } = data.preferences
  const tables = [
    { name: GAME_NAMES.akropolis, file: 'akropolis', games: data.games.length, csv: () => exportCsv(data.games, data.players) },
    { name: GAME_NAMES.bere, file: '6-bere', games: data.bereGames.length, csv: () => exportBereCsv(data.bereGames, data.players) },
    { name: GAME_NAMES.hot, file: 'hot-streak', games: data.hotGames.length, csv: () => exportHotCsv(data.hotGames, data.players) },
    { name: GAME_NAMES.gaudi, file: 'gaudi', games: data.gaudiGames.length, csv: () => exportGaudiCsv(data.gaudiGames, data.players) },
    { name: GAME_NAMES.rivers, file: '12-rivers', games: data.riversGames.length, csv: () => exportRiversCsv(data.riversGames, data.players) },
    { name: t('Games with points'), file: 'points', games: data.pointsGames.length, csv: () => exportPointsCsv(data.pointsGames, data.players) },
    { name: t('Games with a winner'), file: 'winner', games: data.winnerGames.length, csv: () => exportWinnerCsv(data.winnerGames, data.players) },
  ].filter(({ games }) => games > 0)

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1>{t('Settings')}</h1>
      <AccountSection problem={signInProblem} />
      <section className="space-y-2">
        <h2>{t('Language')}</h2>
        <Segments
          label={t('Language')}
          options={LANGUAGES}
          value={language()}
          onChange={(chosen) => dispatch({ type: 'setPreferences', patch: { language: chosen } })}
        />
        <p className="text-sm text-ink-soft">{t('Follows your device until you choose.')}</p>
      </section>
      <RowGroup title={t('Library')}>
        <Row
          label={t('Top of the library')}
          hint={`${{ favorites: t('Favorites'), recent: t('Recent'), both: t('Favorites and recent') }[top.show]}, ${plural(top.count, 'game')}`}
          href="#/settings/top"
        />
        <Row label={t('Add games')} hint={t('One game, or your whole collection')} href="#/add" />
      </RowGroup>
      <section className="space-y-2">
        <h2>{t('Theme')}</h2>
        <Segments
          label={t('Theme')}
          options={THEMES}
          value={data.preferences.theme}
          onChange={(theme) => dispatch({ type: 'setPreferences', patch: { theme } })}
        />
      </section>
      <section className="space-y-2">
        <RowGroup title={t('Your data')}>
          <Row
            label={t('Save a backup')}
            hint={t('Everything, in one file')}
            onClick={() =>
              download(`scorecards-backup-${today()}.json`, exportJson(data, new Date().toISOString()), 'application/json')
            }
          />
          <Row label={t('Restore a backup')} hint={t('You can merge it or replace everything')} onClick={() => fileInput.current?.click()} />
          {tables.length > 0 && (
            <Row label={t('Export results as a table')} hint={t('CSV, one file for each game')} onClick={() => setExporting(true)} />
          )}
          {recovery && (
            <Row label={t('Download damaged data')} onClick={() => download('scorecards-damaged-data.txt', recovery, 'text/plain')} />
          )}
          <Row label={t('Delete all data')} danger onClick={() => void eraseAll()} />
        </RowGroup>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          tabIndex={-1}
          aria-label={t('Backup file')}
          onChange={chooseFile}
        />
        {importError && (
          <p role="alert" className="text-danger">
            {importError}
          </p>
        )}
        <p className="text-sm text-ink-soft">{t('Everything is stored only in this browser on this device. Clearing the browser’s site data deletes it, so save a backup now and then, or to move to another device.')}</p>
      </section>
      <RowGroup title={t('About and legal')}>
        <Row label={t('Privacy')} href="#/privacy" />
        <Row label={t('Terms of use')} href="#/terms" />
        <Row label={t('About, credits and licenses')} href="#/about" />
        <Row label={t('Report a problem')} hint={OPERATOR.email ? t('Opens an email') : t('Opens the public issue list on GitHub')} href={contactUrl} />
      </RowGroup>
      <p className="text-sm text-ink-soft">{t('The app works offline after the first visit. To add it to your home screen, use Install app or Add to Home Screen in the browser menu.')}</p>
      <p className="text-center text-sm text-ink-soft">Game Scorecards {__APP_VERSION__}</p>

      {exporting && (
        <Dialog title={t('Export results as a table')} onClose={() => setExporting(false)}>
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
            <button className="btn btn-quiet" onClick={() => setExporting(false)}>{t('Close')}</button>
          </div>
        </Dialog>
      )}
      {incoming && (
        <Dialog title={t('Restore this backup?')} onClose={() => setIncoming(null)}>
          <p>
            {t(
              incoming.draft ||
                incoming.bereDraft ||
                incoming.hotDraft ||
                incoming.gaudiDraft ||
                incoming.riversDraft ||
                incoming.pointsDraft ||
                incoming.winnerDraft
                ? 'It contains {n:player} and {m:result}, plus an unfinished game.'
                : 'It contains {n:player} and {m:result}.',
              { n: incoming.players.length, m: allGames(incoming).length },
            )}
          </p>
          <p className="mt-2">{t('Merging adds what is missing and keeps the most recently edited version of each record. Replacing deletes everything that is here now.')}</p>
          <div className="mt-5 grid gap-2">
            <button className="btn btn-primary" onClick={() => merge(incoming)}>{t('Merge')}</button>
            <button
              className="btn btn-danger"
              onClick={() => {
                replaceData(incoming)
                setIncoming(null)
                notify(t('Data replaced'))
              }}
            >{t('Replace everything')}</button>
            <button className="btn" onClick={() => setIncoming(null)}>{t('Cancel')}</button>
          </div>
        </Dialog>
      )}
    </div>
  )
}

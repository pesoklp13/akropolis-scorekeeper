import { useState, type ChangeEvent } from 'react'
import { Segments } from '../components/Segments'
import { plural } from '../domain/format'
import { newTitles, ownKindOf, titleKey, titlesInCsv, titlesInText } from '../domain/library'
import { MAX_TITLE_LENGTH, type LibraryEntry } from '../domain/types'
import { useApp } from '../state/context'
import { gamePath, navigate } from '../state/router'

const AMOUNTS = [
  ['one', 'One game'],
  ['many', 'Many games'],
] as const

export const HOW = [
  ['points', 'Points'],
  ['winner', 'Only who won'],
] as const satisfies readonly (readonly [LibraryEntry['how'], string])[]

/** Adds games to the library. `title` is what someone searched for. */
export function AddGamesScreen({ title: searched }: { title: string }) {
  const { data, dispatch, notify } = useApp()
  const [amount, setAmount] = useState<'one' | 'many'>('one')
  const [title, setTitle] = useState(searched.slice(0, MAX_TITLE_LENGTH))
  const [list, setList] = useState('')
  const [how, setHow] = useState<LibraryEntry['how']>('points')
  const [error, setError] = useState<string | null>(null)
  const known = new Set(data.library.map((entry) => entry.id))
  const titles = amount === 'one' ? [title] : titlesInText(list)
  const added = newTitles(titles, known)
  const skipped = titles.length - added.length
  // One game that is there already opens its page instead.
  const there = amount === 'one' && title.trim() && added.length === 0 ? (ownKindOf(title) ?? titleKey(title)) : null

  const chooseFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return
    try {
      const found = titlesInCsv(await file.text())
      setList(found.join('\n'))
      setError(found.length === 0 ? 'There are no games in this file.' : null)
    } catch {
      setError('The file could not be read.')
    }
    input.value = ''
  }
  const add = () => {
    dispatch({ type: 'addToLibrary', titles: added, how, now: new Date().toISOString() })
    notify(added.length === 1 ? `${added[0]} added` : `${added.length} games added`)
    navigate(amount === 'one' ? gamePath(titleKey(added[0])) : '/games', { replace: true })
  }

  return (
    <form
      className="mx-auto max-w-xl space-y-5"
      onSubmit={(event) => {
        event.preventDefault()
        if (added.length > 0) add()
      }}
    >
      <h1>Add games</h1>
      <Segments label="How many" options={AMOUNTS} value={amount} onChange={setAmount} />
      {amount === 'one' ? (
        <label className="block">
          <span className="text-lg font-semibold">Name of the game</span>
          <input
            type="text"
            className="field mt-2"
            autoComplete="off"
            maxLength={MAX_TITLE_LENGTH}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
      ) : (
        <div className="space-y-3">
          <label className="block">
            <span className="text-lg font-semibold">Paste your list, one game per line</span>
            <textarea
              className="field mt-2 py-2 leading-relaxed"
              rows={9}
              placeholder={'Azul\nCarcassonne\nWingspan'}
              value={list}
              onChange={(event) => setList(event.target.value)}
            />
          </label>
          <label className="btn w-full focus-within:outline-3 focus-within:outline-ink">
            Choose a CSV file
            <input type="file" accept=".csv,.txt,text/csv,text/plain" className="sr-only" onChange={chooseFile} />
          </label>
          <p className="text-sm text-ink-soft">
            From a spreadsheet, or your collection exported from BoardGameGeek. The file is read on this device only.
          </p>
          {error && (
            <p role="alert" className="text-danger">
              {error}
            </p>
          )}
        </div>
      )}
      <section className="space-y-2">
        <h2>{amount === 'one' ? 'Score it by' : 'Score them by'}</h2>
        <Segments label="Score by" options={HOW} value={how} onChange={setHow} />
        <p className="text-sm text-ink-soft">You can change this for each game later.</p>
      </section>
      {there ? (
        <a href={`#${gamePath(there)}`} className="btn btn-primary min-h-14 w-full text-lg">
          Already in your library, open it
        </a>
      ) : (
        <button className="btn btn-primary min-h-14 w-full text-lg" disabled={added.length === 0}>
          {added.length > 0 ? `Add ${plural(added.length, 'game')}` : 'Add games'}
        </button>
      )}
      {amount === 'many' && skipped > 0 && (
        <p className="text-center text-sm text-ink-soft">
          {plural(skipped, 'line')} skipped, because {skipped === 1 ? 'that game is' : 'those games are'} already in the library or in the list twice.
        </p>
      )}
    </form>
  )
}

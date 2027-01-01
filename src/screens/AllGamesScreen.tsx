import { useEffect, useState } from 'react'
import { GameRows } from '../components/LibraryGames'
import { isOwnKind, letterOf, LETTERS, libraryOf, type LibraryItem } from '../domain/library'
import { useApp } from '../state/context'
import { t, type Key } from '../i18n'

const FILTERS: [name: Key, test: (item: LibraryItem) => boolean][] = [
  ['All', () => true],
  ['Own scorecard', (item) => isOwnKind(item.key)],
  ['Played', (item) => item.games.length > 0],
  ['Not played yet', (item) => item.games.length === 0],
]

/** Where the list was left, so that coming back from a game doesn't start over. */
let left: { filter: number; y: number } | null = null
export const forgetPlace = () => {
  left = null
}

const jumpTo = (letter: string) => document.getElementById(`letter-${letter}`)?.scrollIntoView()

/** Every game from A to Z. With `letter`, the list opens there. */
export function AllGamesScreen({ letter }: { letter?: string }) {
  const { data } = useApp()
  const [filter, setFilter] = useState(left?.filter ?? 0)
  const shown = libraryOf(data).filter(FILTERS[filter][1])
  const groups = LETTERS.map((l) => ({ letter: l, items: shown.filter((item) => letterOf(item.title) === l) })).filter(
    ({ items }) => items.length > 0,
  )
  useEffect(() => {
    // After the page has moved to the top, as it does for every new page.
    const frame = requestAnimationFrame(() => {
      if (left) window.scrollTo(0, left.y)
      else if (letter) jumpTo(letter)
    })
    return () => cancelAnimationFrame(frame)
  }, [letter])

  return (
    <div>
      <h1>{t('All games')}</h1>
      <div className="shelf -mx-4 flex gap-2 overflow-x-auto px-4 py-3" role="group" aria-label={t('Show')}>
        {FILTERS.map(([name], index) => (
          <button
            key={name}
            aria-pressed={index === filter}
            className={`min-h-11 shrink-0 rounded-full px-4 font-semibold ${index === filter ? 'bg-action text-on-action' : 'bg-slab'}`}
            onClick={() => {
              setFilter(index)
              window.scrollTo(0, 0)
            }}
          >
            {index === 0 ? t('All {n}', { n: libraryOf(data).length }) : t(name)}
          </button>
        ))}
      </div>
      {groups.length === 0 && <p className="text-ink-soft">{t('No games here.')}</p>}
      <div
        className="space-y-5 pr-7"
        onClickCapture={(event) => {
          if ((event.target as Element).closest('a')) left = { filter, y: window.scrollY }
        }}
      >
        {groups.map(({ letter: l, items }) => (
          <section key={l} id={`letter-${l}`} className="scroll-mt-4">
            <h2 className="mb-2 text-action">{l}</h2>
            <GameRows items={items} columns />
          </section>
        ))}
      </div>
      {groups.length > 3 && (
        <nav
          aria-label={t('Jump to a letter')}
          className="fixed top-38 right-0 bottom-24 z-10 flex w-9 flex-col justify-between py-1 text-center text-sm leading-none font-semibold md:right-[max(0px,calc(50vw-33rem))]"
        >
          {groups.map(({ letter: l }) => (
            <button key={l} aria-label={l} className="max-h-8 min-h-0 flex-1 text-ink-soft" onClick={() => jumpTo(l)}>
              {l === LETTERS[0] ? '#' : l}
            </button>
          ))}
        </nav>
      )}
    </div>
  )
}

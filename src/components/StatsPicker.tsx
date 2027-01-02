import { useState, type ReactNode } from 'react'
import { plural } from '../domain/format'
import { allGames } from '../domain/kinds'
import { letterOf, LETTERS, normalize, playedItems, recentOf, searchLibrary, type LibraryItem } from '../domain/library'
import type { ScoredGame } from '../domain/types'
import { useApp } from '../state/context'
import { colorOf, Cover } from './Cover'
import { Dialog } from './Dialog'
import { Icon } from './icons'
import { t } from '../i18n'

/** Up to this many games are quicker to look through than to search. */
const SHORT_LIST = 8
const MOSAIC = ['akropolis', 'bere', 'gaudi', 'hot']

const isUntitled = (key: string): key is 'points' | 'winner' => key === 'points' || key === 'winner'
/** White text reads well on all of these. */
const backgroundOf = (key: string) => (key === '' ? 'var(--set)' : isUntitled(key) ? `var(--${key})` : colorOf(key))

/** The cover of a game, of all games together, or of a scorecard for any game. */
function Picture({ game, className }: { game: { key: string; title: string }; className: string }) {
  if (game.key === '') {
    return (
      <span aria-hidden="true" className={`grid shrink-0 grid-cols-2 grid-rows-2 overflow-hidden ${className}`}>
        {MOSAIC.map((key) => (
          <Cover key={key} game={{ key, title: '' }} className="size-full" />
        ))}
      </span>
    )
  }
  if (isUntitled(game.key)) {
    return (
      <span className={`grid shrink-0 place-items-center text-white ${className}`} style={{ backgroundColor: backgroundOf(game.key) }}>
        <Icon name={game.key} className="size-3/5" />
      </span>
    )
  }
  return <Cover game={game} className={className} />
}

interface Props {
  /** Library key. Empty means all games. */
  value: string
  onChange: (key: string) => void
  /** Counts only the games that this player was in. */
  playerId?: string
  playerCount: number | null
  onPlayerCount: (count: number | null) => void
  /** The games that the number of players narrows down. */
  games: ScoredGame[]
}

/** The game that the statistics are about, with its cover, and how many played it. Each opens a panel to choose from. */
export function StatsPicker({ value, onChange, playerId, playerCount, onPlayerCount, games }: Props) {
  const { data } = useApp()
  const [open, setOpen] = useState<'game' | 'players' | null>(null)
  const close = () => setOpen(null)
  const played = allGames(data).filter((game) => !playerId || game.playerIds.includes(playerId)).length
  const items = playedItems(data, { keep: value, playerId })
  const chosen = items.find((item) => item.key === value)
  const title = chosen?.title ?? t('All games')
  return (
    <div className="max-w-xl overflow-hidden rounded-2xl text-white" style={{ backgroundColor: backgroundOf(value) }}>
      <button
        aria-haspopup="dialog"
        aria-label={`${t('Game')}: ${title}`}
        className="flex w-full items-center gap-3.5 p-3 text-left -outline-offset-4! outline-white!"
        onClick={() => setOpen('game')}
      >
        <Picture game={{ key: value, title }} className="size-20 rounded-xl" />
        <span className="min-w-0 flex-1">
          <span className="block text-xl leading-tight font-bold">{title}</span>
          <span className="mt-1 block text-sm">{plural(chosen ? chosen.games.length : played, 'game')}</span>
        </span>
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-[#231731]">
          <Icon name="down" className="size-5" />
        </span>
      </button>
      {value !== '' && games.length > 0 && (
        <button
          aria-haspopup="dialog"
          className="flex min-h-14 w-full items-center gap-3.5 pr-3 text-left -outline-offset-4! outline-white!"
          onClick={() => setOpen('players')}
        >
          <span className="ml-3 flex min-h-14 flex-1 items-center gap-3.5 border-t border-white/35 py-1 pl-1.5 max-[22rem]:gap-2">
            <Icon name="players" />
            <span className="min-w-0 flex-1 leading-tight max-[22rem]:text-sm">{t('Players in the game')}</span>{' '}
            <span className="text-lg font-bold">{playerCount ?? t('All')}</span>
            <span className="grid w-10 place-items-center max-[22rem]:w-7">
              <Icon name="down" className="size-5" />
            </span>
          </span>
        </button>
      )}
      {open === 'game' && (
        <GamePanel
          value={value}
          items={items}
          played={played}
          onClose={close}
          onChoose={(key) => {
            close()
            if (key !== value) onChange(key)
          }}
        />
      )}
      {open === 'players' && (
        <PlayersPanel
          value={playerCount}
          games={games}
          onClose={close}
          onChoose={(count) => {
            close()
            onPlayerCount(count)
          }}
        />
      )}
    </div>
  )
}

/** One choice in a panel. */
function Option({ on, onChoose, children }: { on: boolean; onChoose: () => void; children: ReactNode }) {
  return (
    <li>
      <button
        aria-pressed={on}
        className={`flex min-h-15 w-full items-center gap-3 rounded-xl px-2.5 py-1.5 text-left -outline-offset-2! ${on ? 'bg-button' : ''}`}
        onClick={onChoose}
      >
        {children}
        <span className="w-6 shrink-0 text-action">{on && <Icon name="check" />}</span>
      </button>
    </li>
  )
}

function GamePanel({
  value,
  items,
  played,
  onChoose,
  onClose,
}: {
  value: string
  items: LibraryItem[]
  played: number
  onChoose: (key: string) => void
  onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const long = items.length > SHORT_LIST
  const searching = normalize(query) !== ''
  const row = ({ key, title, games }: Pick<LibraryItem, 'key' | 'title'> & { games: number }) => (
    <Option key={key} on={key === value} onChoose={() => onChoose(key)}>
      <Picture game={{ key, title }} className="size-12 rounded-lg" />
      <span className="min-w-0 flex-1">
        <span className="block leading-snug font-semibold">{title}</span>{' '}
        <span className="block text-sm text-ink-soft">{plural(games, 'game')}</span>
      </span>
    </Option>
  )
  const rows = (list: LibraryItem[]) => <ul>{list.map((item) => row({ ...item, games: item.games.length }))}</ul>
  const named = items.filter((item) => !isUntitled(item.key))
  const groups = LETTERS.map((letter) => ({ letter, list: named.filter((item) => letterOf(item.title) === letter) })).filter(
    ({ list }) => list.length > 0,
  )
  const found = searching ? searchLibrary(items, query) : []
  return (
    <Dialog title={t('Choose a game')} dismissible onClose={onClose}>
      {/* A long list keeps its height, so that the search field stays in place while typing. */}
      <div className={`-mx-2.5 flex flex-col ${long ? 'h-[min(40rem,76dvh)]' : 'max-h-[76dvh]'}`}>
        {long && (
          <div className="relative mx-2.5 mb-2">
            <Icon name="search" className="pointer-events-none absolute top-3 left-3.5 size-6" />
            <input
              type="search"
              className="field pl-12"
              aria-label={t('Search your games')}
              placeholder={t('Search {n:game}', { n: items.length })}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto">
          {searching ? (
            found.length > 0 ? rows(found) : <p className="p-2.5 text-ink-soft">{t('No played game has this name.')}</p>
          ) : (
            <>
              <ul>{row({ key: '', title: t('All games'), games: played })}</ul>
              {long ? (
                <>
                  <section>
                    <h3 className="mx-2.5 mt-4 mb-2 text-sm text-ink-soft">{t('Last played')}</h3>
                    <ul className="grid grid-cols-4 gap-2 px-2.5">
                      {recentOf(named).slice(0, 4).map(({ key, title }) => (
                        <li key={key}>
                          <button className="w-full -outline-offset-2!" onClick={() => onChoose(key)}>
                            <Picture game={{ key, title }} className="mx-auto aspect-square w-full max-w-18 rounded-xl" />
                            <span className="mt-1.5 line-clamp-2 text-xs leading-tight">{title}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                  {groups.map(({ letter, list }) => (
                    <section key={letter}>
                      <h3 className="mx-2.5 mt-4 mb-1 text-sm text-ink-soft">{letter}</h3>
                      {rows(list)}
                    </section>
                  ))}
                  <div className="mt-4">{rows(items.filter((item) => isUntitled(item.key)))}</div>
                </>
              ) : (
                rows(items)
              )}
            </>
          )}
        </div>
      </div>
    </Dialog>
  )
}

function PlayersPanel({
  value,
  games,
  onChoose,
  onClose,
}: {
  value: number | null
  games: ScoredGame[]
  onChoose: (count: number | null) => void
  onClose: () => void
}) {
  const times = new Map<number, number>()
  for (const { playerIds } of games) times.set(playerIds.length, (times.get(playerIds.length) ?? 0) + 1)
  // Another game name can leave none with the chosen number.
  if (value !== null && !times.has(value)) times.set(value, 0)
  const options: [number | null, number][] = [[null, games.length], ...[...times].sort(([a], [b]) => a - b)]
  return (
    <Dialog title={t('Players in the game')} dismissible onClose={onClose}>
      <ul className="-mx-2.5 max-h-[76dvh] overflow-y-auto">
        {options.map(([count, n]) => (
          <Option key={count} on={count === value} onChoose={() => onChoose(count)}>
            <span className="w-22 shrink-0 font-semibold">{count === null ? t('All') : plural(count, 'player')}</span>{' '}
            <span aria-hidden="true" className="h-2.5 flex-1 overflow-hidden rounded-full bg-line">
              <span className="block h-full rounded-full bg-action" style={{ width: `${(n / games.length) * 100}%` }} />
            </span>
            <span className="w-17 shrink-0 text-right text-sm text-ink-soft">{plural(n, 'game')}</span>
          </Option>
        ))}
      </ul>
    </Dialog>
  )
}

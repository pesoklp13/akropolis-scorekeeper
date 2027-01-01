import { useState } from 'react'
import { Avatar } from '../components/Avatar'
import { Cover } from '../components/Cover'
import { Dialog } from '../components/Dialog'
import { GameList } from '../components/GameList'
import { Icon } from '../components/icons'
import { StarButton } from '../components/LibraryGames'
import { Segments } from '../components/Segments'
import { UnfinishedGames } from '../components/UnfinishedGames'
import { unfinishedGames } from '../domain/drafts'
import { plural } from '../domain/format'
import { MOST_PLAYERS } from '../domain/kinds'
import { findItem, isOwnKind, ownKindOf, titleKey, type LibraryItem } from '../domain/library'
import { textOn } from '../domain/players'
import { MAX_TITLE_LENGTH, MIN_PLAYERS, type LibraryEntry, type ScoredGame } from '../domain/types'
import { useApp } from '../state/context'
import { gamePath, navigate } from '../state/router'
import { useRematch } from '../state/useStartGame'
import { HOW } from './AddGamesScreen'
import { NotFound } from './NotFound'

/** Everything about one game of the library. */
export function GamePage({ id }: { id: string }) {
  const { data, playerById, notify } = useApp()
  const rematch = useRematch()
  const [all, setAll] = useState(false)
  const [editing, setEditing] = useState(false)
  const item = findItem(data, id)
  if (!item) return <NotFound title="Game not found" back="/" label="All games" />
  const { key, title, kind, games } = item
  const own = isOwnKind(key)
  const last = games[0]
  const canRepeat = last && !last.playerIds.some((player) => playerById(player).archived)
  const unfinished = unfinishedGames(data).some((game) => game.key === key)

  const share = async () => {
    const url = window.location.href
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: `${title} scorecard`, url })
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      notify('Link copied')
    } catch {
      notify('Copy the address of this page to share it')
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-[20rem_minmax(0,1fr)] md:gap-x-10">
      <div className="space-y-5">
        <div className="flex items-center gap-4">
          <Cover game={item} className="size-28 rounded-2xl" />
          <div className="min-w-0 space-y-2">
            <h1 className={title.length > 24 ? '' : 'text-3xl'}>{title}</h1>
            <p className="text-ink-soft">
              {own ? `${MIN_PLAYERS} to ${MOST_PLAYERS[kind]} players` : kind === 'winner' ? 'Only the winner is recorded' : 'Scored with points'}
            </p>
            <StarButton item={item} className="flex min-h-11 items-center gap-2 rounded-full bg-slab pr-4 pl-3 font-semibold">
              Favorite
            </StarButton>
          </div>
        </div>
        {unfinished && <UnfinishedGames only={key} />}
        <div className="grid gap-2.5">
          <a href={`#/new/${encodeURIComponent(key)}`} className={`btn min-h-14 text-lg ${unfinished ? '' : 'btn-primary'}`}>
            New game
          </a>
          {canRepeat && (
            <button className="btn" onClick={() => rematch(last)}>
              Again with the same {plural(last.playerIds.length, 'player')}
            </button>
          )}
          {own ? (
            <button className="btn" onClick={share}>
              <Icon name="share" className="size-5" /> Share this scorecard
            </button>
          ) : (
            <button className="btn" onClick={() => setEditing(true)}>
              Edit this game
            </button>
          )}
        </div>
      </div>
      <div className="space-y-6">
        {last ? (
          <>
            <Wins item={item} />
            <section>
              <div className="mb-1 flex min-h-11 items-center justify-between gap-3">
                <h2>History</h2>
                {games.length > 3 && (
                  <button className="link text-ink-soft" onClick={() => setAll(!all)}>
                    {all ? 'Show fewer' : `All ${games.length}`}
                  </button>
                )}
              </div>
              <GameList games={all ? games : games.slice(0, 3)} named={false} />
            </section>
          </>
        ) : (
          <p className="text-ink-soft">Finished games show up here, and stay on this device.</p>
        )}
      </div>
      {editing && <EditGame item={item} onClose={() => setEditing(false)} />}
    </div>
  )
}

/** Who won how often, on steps. */
function Wins({ item: { key, games } }: { item: LibraryItem }) {
  const { playerById } = useApp()
  const top = winCounts(games).slice(0, 4)
  const most = top[0].wins
  return (
    <section className="slab px-4 pt-2">
      <div className="mb-2 flex min-h-11 items-center justify-between gap-3">
        <h2>Wins in {plural(games.length, 'game')}</h2>
        <a href={`#/stats/game/${encodeURIComponent(key)}`} className="link text-ink-soft">
          Statistics
        </a>
      </div>
      <ul className="flex items-end gap-2" aria-label="Wins">
        {top.map(({ playerId, wins }) => {
          const player = playerById(playerId)
          return (
            <li key={playerId} className="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center">
              <Avatar player={player} />
              <span className="w-full truncate text-sm">{player.name}</span>
              <span
                className="w-full rounded-t-xl pt-1 text-lg font-bold"
                style={{ height: `${2.25 + (wins / most) * 4}rem`, backgroundColor: player.color, color: textOn(player.color) }}
              >
                {wins}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function winCounts(games: readonly ScoredGame[]): { playerId: string; wins: number }[] {
  const counts = new Map<string, number>()
  for (const game of games) {
    for (const id of game.playerIds) counts.set(id, (counts.get(id) ?? 0) + Number(game.winnerIds.includes(id)))
  }
  return [...counts].map(([playerId, wins]) => ({ playerId, wins })).sort((a, b) => b.wins - a.wins)
}

function EditGame({ item, onClose }: { item: LibraryItem; onClose: () => void }) {
  const { data, dispatch, notify } = useApp()
  const [title, setTitle] = useState(item.title)
  const [how, setHow] = useState<LibraryEntry['how']>(item.kind === 'winner' ? 'winner' : 'points')
  const [error, setError] = useState<string | null>(null)

  const save = () => {
    const name = title.trim().replace(/\s+/g, ' ')
    const key = titleKey(name)
    if (!key) return setError('Enter a name.')
    if (ownKindOf(name) || (key !== item.key && findItem(data, key))) return setError('There is already a game with this name.')
    dispatch({ type: 'updateLibrary', key: item.key, title: name, how, now: new Date().toISOString() })
    onClose()
    navigate(gamePath(key), { replace: true })
  }
  const remove = () => {
    navigate('/', { replace: true })
    dispatch({ type: 'removeFromLibrary', key: item.key })
    notify(`${item.title} removed`)
  }

  return (
    <Dialog title="Edit game" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          save()
        }}
      >
        <label className="block font-semibold">
          Name of the game
          <input
            type="text"
            className="field mt-1 font-normal"
            autoComplete="off"
            maxLength={MAX_TITLE_LENGTH}
            value={title}
            aria-invalid={error !== null}
            onChange={(event) => {
              setTitle(event.target.value)
              setError(null)
            }}
          />
        </label>
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
        {item.games.length > 0 && <p className="text-sm text-ink-soft">Its results in the history are renamed too.</p>}
        <div className="space-y-2">
          <h3>Score it by</h3>
          <Segments label="Score by" options={HOW} value={how} onChange={setHow} />
        </div>
        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <button className="btn btn-primary">Save</button>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
        </div>
        {item.games.length === 0 && (
          <button type="button" className="btn btn-danger w-full" onClick={remove}>
            Remove from the library
          </button>
        )}
      </form>
    </Dialog>
  )
}

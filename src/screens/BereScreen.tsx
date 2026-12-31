import { useState } from 'react'
import { BereResults } from '../components/BereResults'
import { RoundEntry, RoundTable } from '../components/BereRounds'
import { Icon } from '../components/icons'
import { LimitField } from '../components/LimitField'
import { PlayerPicker } from '../components/PlayerPicker'
import { ShareButton } from '../components/ShareButton'
import { isBereOver, isBlankRound, rankBere } from '../domain/bere'
import { shareTotalsText } from '../domain/format'
import { newId } from '../domain/players'
import { MAX_BERE_PLAYERS, MIN_PLAYERS, type BereDraft } from '../domain/types'
import { useApp } from '../state/context'
import { navigate } from '../state/router'
import { Footer } from './GameScreen'

/** `view` is what follows /bere: nothing, "results", or "round" with the round's number. */
export function BereScreen({ view, round }: { view?: string; round?: string }) {
  const draft = useApp().data.bereDraft
  if (!draft) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <h1>No game in progress</h1>
        <a href="#/new" className="btn btn-primary w-full">
          New game
        </a>
      </div>
    )
  }
  const index = Number(round) - 1
  if (view === 'round' && draft.rounds[index]) return <EditRound key={index} draft={draft} index={index} />
  if (view === 'results' && draft.rounds.length > 0) return <DraftResults draft={draft} />
  return <CurrentRound draft={draft} />
}

const editRound = (index: number) => navigate(`/bere/round/${index + 1}`)

function Banner({ draft, title }: { draft: BereDraft; title: string }) {
  const { dispatch, notify } = useApp()
  const [changing, setChanging] = useState(false)
  return (
    <>
      <header className="cat-bere flex items-center gap-3 rounded-md bg-(--cat) p-3 text-(--on-cat)">
        <Icon name="bere" className="size-10" />
        <div className="min-w-0 flex-1">
          <h1 className="leading-none">{title}</h1>
          <p className="mt-1 leading-snug">Ends at {draft.limit}. Lowest wins.</p>
        </div>
        <button
          className="min-h-11 px-1 text-sm font-semibold underline underline-offset-4"
          aria-label={changing ? 'Done changing the game' : 'Change the limit or players'}
          aria-expanded={changing}
          onClick={() => setChanging(!changing)}
        >
          {changing ? 'Done' : 'Change'}
        </button>
      </header>
      {changing && (
        <section className="slab p-3">
          <h2 className="mb-2">Game ends at</h2>
          <LimitField value={draft.limit} onChange={(limit) => dispatch({ type: 'setBereLimit', limit })} />
          <h2 className="mt-4">Players</h2>
          <p className="mb-2 text-ink-soft">
            Tap a player to take them out of this game. Their points come back if you add them again.
          </p>
          <PlayerPicker
            max={MAX_BERE_PLAYERS}
            selected={draft.playerIds}
            onChange={(playerIds) => {
              if (playerIds.length < MIN_PLAYERS) notify(`A game needs at least ${MIN_PLAYERS} players`)
              else dispatch({ type: 'setBerePlayers', playerIds })
            }}
          />
        </section>
      )}
    </>
  )
}

function CurrentRound({ draft }: { draft: BereDraft }) {
  const { dispatch } = useApp()
  const { playerIds, rounds, entry, limit } = draft
  const number = rounds.length + 1
  const over = isBereOver(draft)
  const blank = isBlankRound(playerIds, entry)

  const saveRound = () => {
    dispatch({ type: 'addBereRound' })
    if (isBereOver({ ...draft, rounds: [...rounds, entry] })) navigate('/bere/results')
    else window.scrollTo(0, 0)
  }
  const endNow = () => {
    // Points that were already typed in belong to the game.
    dispatch({ type: 'addBereRound' })
    navigate('/bere/results')
  }

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <Banner draft={draft} title={over ? 'Game over' : `Round ${number}`} />
      {over ? (
        <p className="slab p-3">
          Someone has reached {limit} points. Raise the limit if you want to keep playing.
        </p>
      ) : (
        <RoundEntry
          playerIds={playerIds}
          otherRounds={rounds}
          round={entry}
          number={number}
          limit={limit}
          onChange={(playerId, points) => dispatch({ type: 'setBereEntry', playerId, points })}
        />
      )}
      {rounds.length > 0 && (
        <>
          <RoundTable title="Rounds so far" playerIds={playerIds} rounds={rounds} onSelect={editRound} />
          <p className="text-sm text-ink-soft">Tap a round to correct it.</p>
        </>
      )}
      <Footer>
        {over ? (
          <button className="btn btn-primary flex-1" onClick={() => navigate('/bere/results')}>
            Results
          </button>
        ) : (
          <>
            <button className="btn flex-1" disabled={blank && rounds.length === 0} onClick={endNow}>
              End game now
            </button>
            <button className="btn btn-primary flex-1" disabled={blank} onClick={saveRound}>
              Save round {number}
            </button>
          </>
        )}
      </Footer>
    </div>
  )
}

function EditRound({ draft, index }: { draft: BereDraft; index: number }) {
  const { dispatch } = useApp()
  const { playerIds, rounds, limit } = draft
  const [round, setRound] = useState(rounds[index])
  const number = index + 1

  const update = () => {
    dispatch({ type: 'updateBereRound', index, round })
    const over = isBereOver({ ...draft, rounds: rounds.with(index, round) })
    navigate(over ? '/bere/results' : '/bere', { replace: true })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <Banner draft={draft} title={`Edit round ${number}`} />
      <RoundEntry
        playerIds={playerIds}
        otherRounds={rounds.toSpliced(index, 1)}
        round={round}
        number={number}
        limit={limit}
        onChange={(playerId, points) => setRound((current) => ({ ...current, [playerId]: points }))}
      />
      <RoundTable
        title="Rounds so far"
        playerIds={playerIds}
        rounds={rounds}
        selected={index}
        onSelect={editRound}
      />
      <Footer>
        <button className="btn flex-1" onClick={() => navigate('/bere', { replace: true })}>
          Cancel
        </button>
        <button className="btn btn-primary flex-1" onClick={update}>
          Update round {number}
        </button>
      </Footer>
    </div>
  )
}

function DraftResults({ draft }: { draft: BereDraft }) {
  const { dispatch, playerById, confirm, notify } = useApp()
  const { id, playerIds, rounds, limit } = draft
  const results = rankBere(playerIds, rounds)

  const save = () => {
    dispatch({ type: 'saveBere', now: new Date().toISOString() })
    navigate(`/history/${id}`, { replace: true })
    notify('Game saved')
  }
  const saveAndReplay = () => {
    const now = new Date().toISOString()
    dispatch({ type: 'saveBere', now })
    dispatch({ type: 'startBere', id: newId(), playerIds, limit, now })
    navigate('/bere', { replace: true })
    notify('Game saved. New game started.')
  }
  const discard = async () => {
    const yes = await confirm({
      title: 'Discard this game?',
      body: 'Its scores are deleted and nothing is added to the history.',
      action: 'Discard game',
      danger: true,
    })
    if (!yes) return
    navigate('/', { replace: true })
    dispatch({ type: 'discardBere' })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="sr-only">Results</h1>
      <BereResults results={results} limit={limit} />
      <RoundTable title="Rounds" playerIds={playerIds} rounds={rounds} onSelect={editRound} />
      <div className="grid gap-2 sm:grid-cols-2">
        <button className="btn" onClick={saveAndReplay}>
          Save and play again
        </button>
        <ShareButton
          text={shareTotalsText('bere', results, (pid) => playerById(pid).name, new Date().toISOString())}
        />
        <button className="btn btn-danger sm:col-span-2" onClick={discard}>
          Discard game
        </button>
      </div>
      <Footer>
        <button className="btn flex-1" onClick={() => navigate('/bere')}>
          Edit rounds
        </button>
        <button className="btn btn-primary flex-1" onClick={save}>
          Save game
        </button>
      </Footer>
    </div>
  )
}

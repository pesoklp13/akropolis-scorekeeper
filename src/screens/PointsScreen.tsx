import { useState } from 'react'
import { RoundTable } from '../components/BereRounds'
import { Icon } from '../components/icons'
import { PlayerPicker } from '../components/PlayerPicker'
import { PointsEntry } from '../components/PointsEntry'
import { PointsResults } from '../components/PointsResults'
import { PointsRulesField } from '../components/PointsRulesField'
import { SetLink } from '../components/SetLink'
import { ShareButton } from '../components/ShareButton'
import { finalizeRound, isBlankRound } from '../domain/bere'
import { shareTotalsText } from '../domain/format'
import { newId } from '../domain/players'
import { isPointsOver, rankPoints, rulesOf } from '../domain/points'
import { MAX_ANY_PLAYERS, MIN_PLAYERS, type PointsDraft } from '../domain/types'
import { useApp } from '../state/context'
import { navigate } from '../state/router'
import { Footer } from './GameScreen'
import { NoGame } from './NotFound'

/** `view` is what follows /points: nothing, "results", or "round" with the round's number. */
export function PointsScreen({ view, round }: { view?: string; round?: string }) {
  const draft = useApp().data.pointsDraft
  if (!draft) return <NoGame />
  const index = Number(round) - 1
  if (view === 'round' && draft.rounds[index]) return <EditRound key={index} draft={draft} index={index} />
  if (view === 'results' && draft.rounds.length > 0) return <DraftResults draft={draft} />
  return <CurrentRound draft={draft} />
}

const editRound = (index: number) => navigate(`/points/round/${index + 1}`)

function Banner({ draft, title }: { draft: PointsDraft; title: string }) {
  const { dispatch, notify } = useApp()
  const [changing, setChanging] = useState(false)
  const { best, limit, playerIds } = draft
  const name = draft.title.trim()
  return (
    <>
      <header className="cat-points flex items-center gap-3 rounded-md bg-(--cat) p-3 text-(--on-cat)">
        <Icon name="points" className="size-10" />
        <div className="min-w-0 flex-1">
          <h1 className="leading-none">{title}</h1>
          <p className="mt-1 leading-snug">
            {name && `${name}. `}
            {best === 'high' ? 'Highest' : 'Lowest'} wins.{limit !== null && ` Ends at ${limit}.`}
          </p>
        </div>
        <button
          className="min-h-11 px-1 text-sm font-semibold underline underline-offset-4"
          aria-label={changing ? 'Done changing the game' : 'Change the rules or players'}
          aria-expanded={changing}
          onClick={() => setChanging(!changing)}
        >
          {changing ? 'Done' : 'Change'}
        </button>
      </header>
      {changing && (
        <section className="slab space-y-5 p-3">
          <PointsRulesField
            rules={rulesOf(draft)}
            onChange={(rules) => dispatch({ type: 'setPointsDraft', draft: { ...draft, ...rules } })}
          />
          <div>
            <h2>Players</h2>
            <p className="mb-2 text-ink-soft">
              Tap a player to take them out of this game. Their points come back if you add them again.
            </p>
            <PlayerPicker
              max={MAX_ANY_PLAYERS}
              selected={playerIds}
              onChange={(ids) => {
                if (ids.length < MIN_PLAYERS) notify(`A game needs at least ${MIN_PLAYERS} players`)
                else dispatch({ type: 'setPointsDraft', draft: { ...draft, playerIds: ids } })
              }}
            />
          </div>
        </section>
      )}
    </>
  )
}

function CurrentRound({ draft }: { draft: PointsDraft }) {
  const { dispatch } = useApp()
  const { playerIds, rounds, entry, limit } = draft
  const number = rounds.length + 1
  const over = isPointsOver(draft)
  const blank = isBlankRound(playerIds, entry)

  const saveRound = () => {
    dispatch({ type: 'addPointsRound' })
    if (isPointsOver({ ...draft, rounds: [...rounds, entry] })) navigate('/points/results')
    else window.scrollTo(0, 0)
  }
  const end = () => {
    // Points that were already typed in belong to the game.
    dispatch({ type: 'addPointsRound' })
    navigate('/points/results')
  }

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <Banner draft={draft} title={over ? 'Game over' : `Round ${number}`} />
      {draft.setId && <SetLink id={draft.setId} />}
      {over ? (
        <p className="slab p-3">
          Someone has reached {limit} points. Raise or remove the limit if you want to keep playing.
        </p>
      ) : (
        <PointsEntry
          key={number}
          playerIds={playerIds}
          otherRounds={rounds}
          round={entry}
          number={number}
          onChange={(playerId, points) =>
            dispatch({ type: 'setPointsDraft', draft: { ...draft, entry: { ...entry, [playerId]: points } } })
          }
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
          <button className="btn btn-primary flex-1" onClick={() => navigate('/points/results')}>
            Results
          </button>
        ) : (
          <>
            <button className="btn flex-1" disabled={blank && rounds.length === 0} onClick={end}>
              End game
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

function EditRound({ draft, index }: { draft: PointsDraft; index: number }) {
  const { dispatch } = useApp()
  const { playerIds, rounds } = draft
  const [round, setRound] = useState(rounds[index])
  const number = index + 1

  const update = () => {
    const changed = { ...draft, rounds: rounds.with(index, { ...round, ...finalizeRound(playerIds, round) }) }
    dispatch({ type: 'setPointsDraft', draft: changed })
    navigate(isPointsOver(changed) ? '/points/results' : '/points', { replace: true })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <Banner draft={draft} title={`Edit round ${number}`} />
      <PointsEntry
        playerIds={playerIds}
        otherRounds={rounds.toSpliced(index, 1)}
        round={round}
        number={number}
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
        <button className="btn flex-1" onClick={() => navigate('/points', { replace: true })}>
          Cancel
        </button>
        <button className="btn btn-primary flex-1" onClick={update}>
          Update round {number}
        </button>
      </Footer>
    </div>
  )
}

function DraftResults({ draft }: { draft: PointsDraft }) {
  const { dispatch, playerById, confirm, notify } = useApp()
  const { id, playerIds, rounds, best, setId } = draft
  const title = draft.title.trim()
  const results = rankPoints(playerIds, best, rounds)

  const save = () => {
    dispatch({ type: 'savePoints', now: new Date().toISOString() })
    navigate(setId ? `/set/${setId}` : `/history/${id}`, { replace: true })
    notify('Game saved')
  }
  const saveAndReplay = () => {
    const now = new Date().toISOString()
    dispatch({ type: 'savePoints', now })
    dispatch({ type: 'startPoints', id: newId(), playerIds, rules: { ...rulesOf(draft), title }, setId, now })
    navigate('/points', { replace: true })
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
    navigate(setId ? `/set/${setId}` : '/', { replace: true })
    dispatch({ type: 'discardPoints' })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className={title ? '' : 'sr-only'}>{title || 'Results'}</h1>
      {setId && <SetLink id={setId} />}
      <PointsResults results={results} best={best} rounds={rounds} />
      <RoundTable title="Rounds" playerIds={playerIds} rounds={rounds} onSelect={editRound} />
      <div className="grid gap-2 sm:grid-cols-2">
        <button className="btn" onClick={saveAndReplay}>
          {setId ? 'Save and play the next game' : 'Save and play again'}
        </button>
        <ShareButton
          text={shareTotalsText('points', results, (pid) => playerById(pid).name, new Date().toISOString(), title)}
        />
        <button className="btn btn-danger sm:col-span-2" onClick={discard}>
          Discard game
        </button>
      </div>
      <Footer>
        <button className="btn flex-1" onClick={() => navigate('/points')}>
          Back to rounds
        </button>
        <button className="btn btn-primary flex-1" onClick={save}>
          Save game
        </button>
      </Footer>
    </div>
  )
}

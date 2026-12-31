import { useState, type MouseEvent } from 'react'
import { RoundTable } from '../components/BereRounds'
import { Icon } from '../components/icons'
import { LineupPicker } from '../components/LineupPicker'
import { PointsEntry } from '../components/PointsEntry'
import { PointsResults } from '../components/PointsResults'
import { PointsRulesField } from '../components/PointsRulesField'
import { SetLink } from '../components/SetLink'
import { ShareButton } from '../components/ShareButton'
import { finalizeRound, isBlankRound } from '../domain/bere'
import { shareTotalsText } from '../domain/format'
import { newId } from '../domain/players'
import { isPointsOver, partScores, rankPoints, roundName, rulesOf } from '../domain/points'
import { sidesOf } from '../domain/teams'
import { type PointsDraft } from '../domain/types'
import { useApp } from '../state/context'
import { shareNamer, TeamScope } from '../state/TeamScope'
import { navigate } from '../state/router'
import { Footer } from './GameScreen'
import { NoGame } from './NotFound'

/** `view` is what follows /points: nothing, "results", or "round" with the round's number. */
export function PointsScreen({ view, round }: { view?: string; round?: string }) {
  const draft = useApp().data.pointsDraft
  if (!draft) return <NoGame />
  const index = Number(round) - 1
  return (
    <TeamScope teams={draft.teams}>
      {view === 'round' && draft.rounds[index] ? (
        <EditRound key={index} draft={draft} index={index} />
      ) : view === 'results' && draft.rounds.length > 0 ? (
        <DraftResults draft={draft} />
      ) : (
        <CurrentRound draft={draft} />
      )}
    </TeamScope>
  )
}

const editRound = (index: number) => navigate(`/points/round/${index + 1}`)

function Banner({ draft, title }: { draft: PointsDraft; title: string }) {
  const { dispatch } = useApp()
  const [changing, setChanging] = useState(false)
  const { best, limit, parts, rounds } = draft
  const name = draft.title.trim()
  return (
    <>
      <header className="cat-points flex items-center gap-3 rounded-md bg-(--cat) p-3 text-(--on-cat)">
        <Icon name="points" className="size-10" />
        <div className="min-w-0 flex-1">
          <h1 className="leading-none">{title}</h1>
          <p className="mt-1 leading-snug">
            {name && `${name}. `}
            {parts && rounds.length < parts.length && `Part ${rounds.length + 1} of ${parts.length}. `}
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
            // The part being entered may have points already.
            started={rounds.length + 1}
            onChange={(rules) => dispatch({ type: 'setPointsDraft', draft: { ...draft, ...rules } })}
          />
          <div>
            <h2>Players</h2>
            <p className="mb-2 text-ink-soft">
              Tap a player to take them out of this game.
              {draft.teams ? ' Their team keeps its points.' : ' Their points come back if you add them again.'}
            </p>
            <LineupPicker
              lineup={draft}
              onChange={(lineup) => dispatch({ type: 'setPointsDraft', draft: { ...draft, ...lineup } })}
            />
          </div>
        </section>
      )}
    </>
  )
}

function CurrentRound({ draft }: { draft: PointsDraft }) {
  const { dispatch } = useApp()
  const { rounds, entry, limit, parts } = draft
  const playerIds = sidesOf(draft)
  const number = rounds.length + 1
  const over = isPointsOver(draft)
  const blank = isBlankRound(playerIds, entry)

  const saveRound = (event: MouseEvent) => {
    // A part can be left blank, so a double tap would skip the next one.
    if (parts && event.detail > 1) return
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
      <Banner draft={draft} title={over ? (parts ? 'All parts counted' : 'Game over') : roundName(parts, rounds.length)} />
      {draft.setId && <SetLink id={draft.setId} />}
      {over ? (
        <p className="slab p-3">
          {parts
            ? 'See the results, or tap Change to add another part.'
            : `Someone has reached ${limit} points. Raise or remove the limit if you want to keep playing.`}
        </p>
      ) : (
        <PointsEntry
          key={number}
          playerIds={playerIds}
          otherRounds={rounds}
          round={entry}
          number={number}
          part={parts ? roundName(parts, rounds.length) : undefined}
          onChange={(playerId, points) =>
            dispatch({ type: 'setPointsDraft', draft: { ...draft, entry: { ...entry, [playerId]: points } } })
          }
        />
      )}
      {rounds.length > 0 && (
        <>
          <RoundTable
            title={parts ? 'Parts so far' : 'Rounds so far'}
            playerIds={playerIds}
            rounds={rounds}
            parts={parts}
            onSelect={editRound}
          />
          <p className="text-sm text-ink-soft">Tap a {parts ? 'part' : 'round'} to correct it.</p>
        </>
      )}
      <Footer>
        {over ? (
          <button className="btn btn-primary flex-1" onClick={() => navigate('/points/results')}>
            Results
          </button>
        ) : parts ? (
          <button className="btn btn-primary min-w-0 flex-1" onClick={saveRound}>
            <span className="truncate">{number < parts.length ? `Next: ${roundName(parts, number)}` : 'Results'}</span>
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
  const { rounds, parts } = draft
  const playerIds = sidesOf(draft)
  const [round, setRound] = useState(rounds[index])
  const number = index + 1

  const update = () => {
    const changed = { ...draft, rounds: rounds.with(index, { ...round, ...finalizeRound(playerIds, round) }) }
    dispatch({ type: 'setPointsDraft', draft: changed })
    navigate(isPointsOver(changed) ? '/points/results' : '/points', { replace: true })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <Banner draft={draft} title={`Edit ${parts ? roundName(parts, index) : `round ${number}`}`} />
      <PointsEntry
        playerIds={playerIds}
        otherRounds={rounds.toSpliced(index, 1)}
        round={round}
        number={number}
        part={parts ? roundName(parts, index) : undefined}
        onChange={(playerId, points) => setRound((current) => ({ ...current, [playerId]: points }))}
      />
      <RoundTable
        title={parts ? 'Parts so far' : 'Rounds so far'}
        playerIds={playerIds}
        rounds={rounds}
        parts={parts}
        selected={index}
        onSelect={editRound}
      />
      <Footer>
        <button className="btn flex-1" onClick={() => navigate('/points', { replace: true })}>
          Cancel
        </button>
        <button className="btn btn-primary flex-1" onClick={update}>
          {parts ? 'Update' : `Update round ${number}`}
        </button>
      </Footer>
    </div>
  )
}

function DraftResults({ draft }: { draft: PointsDraft }) {
  const { dispatch, playerById, confirm, notify } = useApp()
  const { id, rounds, parts, best, setId, teams } = draft
  const playerIds = sidesOf(draft)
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
    dispatch({ type: 'startPoints', id: newId(), playerIds: draft.playerIds, teams, rules: { ...rulesOf(draft), title }, setId, now })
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
      <PointsResults results={results} best={best} rounds={rounds} parts={parts} />
      <RoundTable
        title={parts ? 'Parts' : 'Rounds'}
        playerIds={playerIds}
        rounds={rounds}
        parts={parts}
        onSelect={editRound}
      />
      <div className="grid gap-2 sm:grid-cols-2">
        <button className="btn" onClick={saveAndReplay}>
          {setId ? 'Save and play the next game' : 'Save and play again'}
        </button>
        <ShareButton
          text={shareTotalsText(
            'points',
            results,
            shareNamer(playerById, teams),
            new Date().toISOString(),
            title,
            partScores(draft),
          )}
        />
        <button className="btn btn-danger sm:col-span-2" onClick={discard}>
          Discard game
        </button>
      </div>
      <Footer>
        <button className="btn flex-1" onClick={() => navigate('/points')}>
          Back to {parts ? 'parts' : 'rounds'}
        </button>
        <button className="btn btn-primary flex-1" onClick={save}>
          Save game
        </button>
      </Footer>
    </div>
  )
}

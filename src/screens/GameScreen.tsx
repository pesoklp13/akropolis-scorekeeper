import { CategoryEntry } from '../components/CategoryEntry'
import { Colonnade } from '../components/Colonnade'
import { CountingPicture } from '../components/CountingPicture'
import { Icon } from '../components/icons'
import { PlayerPicker } from '../components/PlayerPicker'
import { Results } from '../components/Results'
import { ScoreSheet } from '../components/ScoreSheet'
import { ShareButton } from '../components/ShareButton'
import { StonesEntry } from '../components/StonesEntry'
import { CATEGORIES, STEPS, STONES } from '../domain/categories'
import { plural, shareText } from '../domain/format'
import { missingEntries, rankPlayers } from '../domain/scoring'
import { MAX_NOTES_LENGTH, MAX_PLAYERS, MIN_PLAYERS, type GameDraft } from '../domain/types'
import { newId } from '../domain/players'
import { useApp } from '../state/context'
import { navigate } from '../state/router'
import { useScrollToTop } from '../state/useScrollToTop'

const RESULTS_STEP = STEPS.length - 1

export function GameScreen({ overview }: { overview: boolean }) {
  const { draft } = useApp().data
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
  return overview ? <Overview draft={draft} /> : <Wizard draft={draft} />
}

function Overview({ draft }: { draft: GameDraft }) {
  const { dispatch } = useApp()
  const goTo = (step: number) => {
    dispatch({ type: 'setStep', step })
    navigate('/game')
  }
  return (
    <div>
      <h1 className="mb-3">All scores</h1>
      <ScoreSheet
        playerIds={draft.playerIds}
        inputs={draft.inputs}
        onCategory={(playerId, category, input) =>
          dispatch({ type: 'setCategory', playerId, category, input })
        }
        onStones={(playerId, stones) => dispatch({ type: 'setStones', playerId, stones })}
      />
      <Footer>
        <button className="btn flex-1" onClick={() => navigate('/game')}>
          Step by step
        </button>
        <button className="btn btn-primary flex-1" onClick={() => goTo(RESULTS_STEP)}>
          Results
        </button>
      </Footer>
    </div>
  )
}

function Wizard({ draft }: { draft: GameDraft }) {
  const { dispatch, playerById } = useApp()
  const { step, playerIds, inputs } = draft
  const { id, name } = STEPS[step]
  const goTo = (next: number) => dispatch({ type: 'setStep', step: next })

  useScrollToTop(step)

  return (
    <div className="mx-auto max-w-3xl">
      <Colonnade current={step} onSelect={goTo} />
      <header className={`cat-${id} mt-3 mb-3 flex items-center gap-3 rounded-md bg-(--cat) p-3 text-(--on-cat)`}>
        {id === 'players' || id === 'results' ? <Icon name={id} className="size-10" /> : <CountingPicture id={id} />}
        <div className="min-w-0 flex-1">
          <h1 className="leading-none">{name}</h1>
          <p className="mt-1 leading-snug">
            {id === 'players' && `Choose ${MIN_PLAYERS} to ${MAX_PLAYERS} players. Scores are kept.`}
            {id === 'stones' && STONES.rule}
            {id === 'results' && 'Check the scores, then save the game.'}
            {id in CATEGORIES && CATEGORIES[id as keyof typeof CATEGORIES].rule}
          </p>
        </div>
        <p className="self-start text-sm whitespace-nowrap">
          {step + 1} of {STEPS.length}
        </p>
      </header>

      {id === 'players' ? (
        <DraftPlayers draft={draft} />
      ) : id === 'results' ? (
        <DraftResults draft={draft} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {playerIds.map((playerId) => {
            const player = playerById(playerId)
            return id === 'stones' ? (
              <StonesEntry
                key={playerId}
                player={player}
                stones={inputs[playerId].stones}
                onChange={(stones) => dispatch({ type: 'setStones', playerId, stones })}
              />
            ) : (
              <CategoryEntry
                key={`${id}-${playerId}`}
                player={player}
                category={id}
                input={inputs[playerId].categories[id]}
                onChange={(input) => dispatch({ type: 'setCategory', playerId, category: id, input })}
              />
            )
          })}
        </div>
      )}
      {id in CATEGORIES && (
        <p className="mt-3 text-sm text-ink-soft">
          District value: a district on level 1 counts 1, on level 2 counts 2, and so on. Plazas do
          not gain from height. {CATEGORIES[id as keyof typeof CATEGORIES].hint}
        </p>
      )}

      <Footer>
        <button className="btn flex-1" disabled={step === 0} onClick={() => goTo(step - 1)}>
          Back
        </button>
        <button className="btn flex-1" onClick={() => navigate('/game/overview')}>
          All scores
        </button>
        {step < RESULTS_STEP ? (
          <button className="btn btn-primary flex-1" onClick={() => goTo(step + 1)}>
            Next
          </button>
        ) : (
          <SaveButton />
        )}
      </Footer>
    </div>
  )
}

function DraftPlayers({ draft }: { draft: GameDraft }) {
  const { dispatch, notify } = useApp()
  return (
    <PlayerPicker
      selected={draft.playerIds}
      onChange={(playerIds) => {
        if (playerIds.length < MIN_PLAYERS) notify(`A game needs at least ${MIN_PLAYERS} players`)
        else dispatch({ type: 'setDraftPlayers', playerIds })
      }}
    />
  )
}

function SaveButton() {
  const { data, dispatch, notify } = useApp()
  return (
    <button
      className="btn btn-primary flex-1"
      onClick={() => {
        if (!data.draft) return
        dispatch({ type: 'saveDraft', now: new Date().toISOString() })
        navigate(`/history/${data.draft.id}`, { replace: true })
        notify('Game saved')
      }}
    >
      Save game
    </button>
  )
}

function DraftResults({ draft }: { draft: GameDraft }) {
  const { dispatch, playerById, confirm, notify } = useApp()
  const { playerIds, inputs, notes } = draft
  const results = rankPlayers(playerIds, inputs)
  const missing = missingEntries(playerIds, inputs)
  const text = shareText(results, (id) => playerById(id).name, new Date().toISOString(), notes)

  const saveAndReplay = () => {
    const now = new Date().toISOString()
    dispatch({ type: 'saveDraft', now })
    dispatch({ type: 'startDraft', id: newId(), playerIds, now })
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
    dispatch({ type: 'discardDraft' })
  }

  return (
    <div className="space-y-4">
      {missing > 0 && (
        <p className="slab p-3">
          {plural(missing, 'field')} left blank and counted as 0.{' '}
          <a href="#/game/overview" className="font-semibold underline underline-offset-4">
            Fill in
          </a>
        </p>
      )}
      <Results playerIds={playerIds} inputs={inputs} results={results} />
      <label className="block">
        <span className="font-semibold">Notes</span>
        <textarea
          className="field mt-1 py-2"
          rows={2}
          maxLength={MAX_NOTES_LENGTH}
          value={notes}
          onChange={(event) => dispatch({ type: 'setDraftNotes', notes: event.target.value })}
        />
      </label>
      <div className="grid gap-2 sm:grid-cols-2">
        <button className="btn" onClick={() => navigate('/game/overview')}>
          Edit scores
        </button>
        <ShareButton text={text} />
        <button className="btn" onClick={saveAndReplay}>
          Save and play again
        </button>
        <a className="btn" href="#/">
          Home
        </a>
        <button className="btn btn-danger sm:col-span-2" onClick={discard}>
          Discard game
        </button>
      </div>
    </div>
  )
}

export function Footer({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-20 -mx-4 mt-4 border-t border-line bg-marble px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-3xl gap-2">{children}</div>
    </div>
  )
}

import { useState } from 'react'
import { GaudiEntry, GaudiRules } from '../components/GaudiEntry'
import { GaudiResults } from '../components/GaudiResults'
import { Icon } from '../components/icons'
import { PlayerPicker } from '../components/PlayerPicker'
import { ShareButton } from '../components/ShareButton'
import { plural, shareTotalsText } from '../domain/format'
import { buildGaudiGame, gaudiDetail, missingGaudi } from '../domain/gaudi'
import { newId } from '../domain/players'
import { MAX_PLAYERS, MIN_PLAYERS, type GaudiDraft } from '../domain/types'
import { useApp } from '../state/context'
import { navigate } from '../state/router'
import { Footer } from './GameScreen'
import { NoGame } from './NotFound'

/** `view` is what follows /gaudi: nothing or "results". */
export function GaudiScreen({ view }: { view?: string }) {
  const draft = useApp().data.gaudiDraft
  if (!draft) return <NoGame />
  return view === 'results' ? <DraftResults draft={draft} /> : <Entry draft={draft} />
}

function Entry({ draft }: { draft: GaudiDraft }) {
  const { dispatch, notify } = useApp()
  const [changing, setChanging] = useState(false)
  const { playerIds, inputs, expert } = draft
  const change = (patch: Partial<GaudiDraft>) => dispatch({ type: 'setGaudiDraft', draft: { ...draft, ...patch } })
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <header className="cat-gaudi flex items-center gap-3 rounded-md bg-(--cat) p-3 text-(--on-cat)">
        <Icon name="gaudi" className="size-10" />
        <div className="min-w-0 flex-1">
          <h1 className="leading-none">Final scoring</h1>
          <p className="mt-1 leading-snug">Gaudi, {expert ? 'expert' : 'casual'} rules. Fill in after the last round.</p>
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
          <GaudiRules expert={expert} onChange={(next) => change({ expert: next })} />
          <div>
            <h2>Players</h2>
            <p className="mb-2 text-ink-soft">
              Tap a player to take them out of this game. Their numbers come back if you add them again.
            </p>
            <PlayerPicker
              max={MAX_PLAYERS}
              selected={playerIds}
              onChange={(ids) => {
                if (ids.length < MIN_PLAYERS) notify(`A game needs at least ${MIN_PLAYERS} players`)
                else change({ playerIds: ids })
              }}
            />
          </div>
        </section>
      )}
      <GaudiEntry
        playerIds={playerIds}
        inputs={inputs}
        expert={expert}
        onChange={(playerId, input) => change({ inputs: { ...inputs, [playerId]: input } })}
      />
      <Footer>
        <button
          className="btn btn-primary flex-1"
          disabled={missingGaudi(playerIds, inputs) === playerIds.length * 6}
          onClick={() => navigate('/gaudi/results')}
        >
          Results
        </button>
      </Footer>
    </div>
  )
}

function DraftResults({ draft }: { draft: GaudiDraft }) {
  const { dispatch, playerById, confirm, notify } = useApp()
  const { id, playerIds, expert } = draft
  const now = new Date().toISOString()
  const game = buildGaudiGame({ id, playerIds, expert, completedAt: now, updatedAt: now }, draft.inputs)
  const missing = missingGaudi(playerIds, draft.inputs)

  const save = () => {
    dispatch({ type: 'saveGaudi', now: new Date().toISOString() })
    navigate(`/history/${id}`, { replace: true })
    notify('Game saved')
  }
  const saveAndReplay = () => {
    const time = new Date().toISOString()
    dispatch({ type: 'saveGaudi', now: time })
    dispatch({ type: 'startGaudi', id: newId(), playerIds, expert, now: time })
    navigate('/gaudi', { replace: true })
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
    dispatch({ type: 'discardGaudi' })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="sr-only">Results</h1>
      {missing > 0 && <p className="slab p-3">{plural(missing, 'empty field')} {missing === 1 ? 'counts' : 'count'} as 0.</p>}
      <GaudiResults {...game} />
      <div className="grid gap-2 sm:grid-cols-2">
        <button className="btn" onClick={saveAndReplay}>
          Save and play again
        </button>
        <ShareButton
          text={shareTotalsText('gaudi', game.results, (pid) => playerById(pid).name, now, '', gaudiDetail(game))}
        />
        <button className="btn btn-danger sm:col-span-2" onClick={discard}>
          Discard game
        </button>
      </div>
      <Footer>
        <button className="btn flex-1" onClick={() => navigate('/gaudi')}>
          Back to scores
        </button>
        <button className="btn btn-primary flex-1" onClick={save}>
          Save game
        </button>
      </Footer>
    </div>
  )
}

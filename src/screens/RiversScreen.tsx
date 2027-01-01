import { useState } from 'react'
import { RiversEntry } from '../components/RiversEntry'
import { RiversGoals } from '../components/RiversGoals'
import { RiversResults } from '../components/RiversResults'
import { Icon } from '../components/icons'
import { PlayerPicker } from '../components/PlayerPicker'
import { ShareButton } from '../components/ShareButton'
import { joinNames, shareTotalsText } from '../domain/format'
import { buildRiversGame, hasPearls, missingRivers, riversDetail, withoutDoubles } from '../domain/rivers'
import { newId } from '../domain/players'
import { MAX_PLAYERS, MIN_PLAYERS, type RiversDraft } from '../domain/types'
import { useApp } from '../state/context'
import { navigate } from '../state/router'
import { Footer } from './GameScreen'
import { NoGame } from './NotFound'

/** `view` is what follows /rivers: nothing, "goals" or "results". */
export function RiversScreen({ view }: { view?: string }) {
  const draft = useApp().data.riversDraft
  if (!draft) return <NoGame />
  if (view === 'goals') return <Goals draft={draft} />
  return view === 'results' ? <DraftResults draft={draft} /> : <Entry draft={draft} />
}

function Entry({ draft }: { draft: RiversDraft }) {
  const { dispatch, notify } = useApp()
  const [changing, setChanging] = useState(false)
  const { playerIds, tribes } = draft
  const change = (patch: Partial<RiversDraft>) => dispatch({ type: 'setRiversDraft', draft: { ...draft, ...patch } })
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <header className="cat-rivers flex items-center gap-3 rounded-md bg-(--cat) p-3 text-(--on-cat)">
        <Icon name="rivers" className="size-10" />
        <div className="min-w-0 flex-1">
          <h1 className="leading-none">Final scoring</h1>
          <p className="mt-1 leading-snug">12 Rivers, after the fifth round. Add each villager and its pearls.</p>
        </div>
        <button
          className="min-h-11 px-1 text-sm font-semibold underline underline-offset-4"
          aria-label={changing ? 'Done changing the game' : 'Change the players'}
          aria-expanded={changing}
          onClick={() => setChanging(!changing)}
        >
          {changing ? 'Done' : 'Change'}
        </button>
      </header>
      {changing && (
        <section className="slab space-y-5 p-3">
          <div>
            <h2>Players</h2>
            <p className="mb-2 text-ink-soft">
              Tap a player to take them out of this game. Their villagers come back if you add them again.
            </p>
            <PlayerPicker
              max={MAX_PLAYERS}
              selected={playerIds}
              onChange={(ids) => {
                if (ids.length < MIN_PLAYERS) notify(`A game needs at least ${MIN_PLAYERS} players`)
                else change({ playerIds: ids, tribes: withoutDoubles(ids, tribes) })
              }}
            />
          </div>
        </section>
      )}
      <RiversEntry
        state={draft}
        onChange={(playerId, input) => change({ tribes: { ...tribes, [playerId]: input } })}
      />
      <Footer>
        <button
          className="btn btn-primary flex-1"
          disabled={!hasPearls(playerIds, tribes)}
          onClick={() => navigate('/rivers/goals')}
        >
          Next: goal cards
        </button>
      </Footer>
    </div>
  )
}

function Goals({ draft }: { draft: RiversDraft }) {
  const { dispatch } = useApp()
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <h1>Who won the goal cards?</h1>
      <RiversGoals state={draft} onChange={(goals) => dispatch({ type: 'setRiversDraft', draft: { ...draft, goals } })} />
      <Footer>
        <button className="btn flex-1" onClick={() => navigate('/rivers')}>
          Back to villagers
        </button>
        <button className="btn btn-primary flex-1" onClick={() => navigate('/rivers/results')}>
          Results
        </button>
      </Footer>
    </div>
  )
}

function DraftResults({ draft }: { draft: RiversDraft }) {
  const { dispatch, playerById, confirm, notify } = useApp()
  const { id, playerIds, tribes, goals } = draft
  const now = new Date().toISOString()
  const game = buildRiversGame({ id, playerIds, goals, completedAt: now, updatedAt: now }, tribes)
  const missing = missingRivers(draft)
  const whose = (what: 'fairies' | 'camps') =>
    joinNames(missing.filter((m) => m.what === what).map((m) => playerById(m.playerId).name))

  const save = () => {
    dispatch({ type: 'saveRivers', now: new Date().toISOString() })
    navigate(`/history/${id}`, { replace: true })
    notify('Game saved')
  }
  const saveAndReplay = () => {
    const time = new Date().toISOString()
    dispatch({ type: 'saveRivers', now: time })
    dispatch({ type: 'startRivers', id: newId(), playerIds, now: time })
    navigate('/rivers', { replace: true })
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
    dispatch({ type: 'discardRivers' })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="sr-only">Results</h1>
      {missing.length > 0 && (
        <div className="slab p-3">
          <p>A villager counts these, but they are empty, so they count as 0:</p>
          <ul className="list-disc pl-5">
            {whose('fairies') && <li>Unused fairies of {whose('fairies')}</li>}
            {whose('camps') && <li>Camp cards of {whose('camps')}</li>}
          </ul>
        </div>
      )}
      <RiversResults {...game} />
      <div className="grid gap-2 sm:grid-cols-2">
        <button className="btn" onClick={saveAndReplay}>
          Save and play again
        </button>
        <ShareButton
          text={shareTotalsText('rivers', game.results, (pid) => playerById(pid).name, now, '', riversDetail(game))}
        />
        <button className="btn btn-danger sm:col-span-2" onClick={discard}>
          Discard game
        </button>
      </div>
      <Footer>
        <button className="btn flex-1" onClick={() => navigate('/rivers/goals')}>
          Back to goal cards
        </button>
        <button className="btn btn-primary flex-1" onClick={save}>
          Save game
        </button>
      </Footer>
    </div>
  )
}

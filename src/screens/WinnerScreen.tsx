import { useState } from 'react'
import { Icon } from '../components/icons'
import { PlayerPicker } from '../components/PlayerPicker'
import { SetLink } from '../components/SetLink'
import { TitleField } from '../components/PointsRulesField'
import { WinnerPicker } from '../components/WinnerPicker'
import { newId } from '../domain/players'
import { MAX_ANY_PLAYERS, MIN_PLAYERS } from '../domain/types'
import { useApp } from '../state/context'
import { navigate } from '../state/router'
import { Footer } from './GameScreen'
import { NoGame } from './NotFound'

/** Marks who won. There are no scores. */
export function WinnerScreen() {
  const { data, dispatch, confirm, notify } = useApp()
  const [changing, setChanging] = useState(false)
  const draft = data.winnerDraft
  if (!draft) return <NoGame />
  const { id, playerIds, winnerIds, setId } = draft
  const title = draft.title.trim()

  const save = () => {
    dispatch({ type: 'saveWinner', now: new Date().toISOString() })
    navigate(setId ? `/set/${setId}` : `/history/${id}`, { replace: true })
    notify('Game saved')
  }
  const saveAndReplay = () => {
    const now = new Date().toISOString()
    dispatch({ type: 'saveWinner', now })
    dispatch({ type: 'startWinner', id: newId(), playerIds, title, setId, now })
    window.scrollTo(0, 0)
    notify('Game saved. New game started.')
  }
  const discard = async () => {
    const yes = await confirm({
      title: 'Discard this game?',
      body: 'Nothing is added to the history.',
      action: 'Discard game',
      danger: true,
    })
    if (!yes) return
    navigate(setId ? `/set/${setId}` : '/', { replace: true })
    dispatch({ type: 'discardWinner' })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <header className="cat-winner flex items-center gap-3 rounded-md bg-(--cat) p-3 text-(--on-cat)">
        <Icon name="winner" className="size-10" />
        <div className="min-w-0 flex-1">
          <h1 className="leading-none">Who won?</h1>
          <p className="mt-1 leading-snug">{title && `${title}. `}Tap more than one for a shared win.</p>
        </div>
        <button
          className="min-h-11 px-1 text-sm font-semibold underline underline-offset-4"
          aria-label={changing ? 'Done changing the game' : 'Change the name or players'}
          aria-expanded={changing}
          onClick={() => setChanging(!changing)}
        >
          {changing ? 'Done' : 'Change'}
        </button>
      </header>
      {setId && <SetLink id={setId} />}
      {changing && (
        <section className="slab space-y-5 p-3">
          <TitleField
            value={draft.title}
            onChange={(next) => dispatch({ type: 'setWinnerDraft', draft: { ...draft, title: next } })}
          />
          <div>
            <h2>Players</h2>
            <p className="mb-2 text-ink-soft">Tap a player to take them out of this game.</p>
            <PlayerPicker
              max={MAX_ANY_PLAYERS}
              selected={playerIds}
              onChange={(ids) => {
                if (ids.length < MIN_PLAYERS) notify(`A game needs at least ${MIN_PLAYERS} players`)
                else dispatch({ type: 'setWinnerDraft', draft: { ...draft, playerIds: ids } })
              }}
            />
          </div>
        </section>
      )}
      {!changing && (
        <WinnerPicker
          playerIds={playerIds}
          winnerIds={winnerIds}
          onChange={(ids) => dispatch({ type: 'setWinnerDraft', draft: { ...draft, winnerIds: ids } })}
        />
      )}
      <button className="btn btn-danger w-full" onClick={discard}>
        Discard game
      </button>
      <Footer>
        <button className="btn flex-1" disabled={winnerIds.length === 0} onClick={saveAndReplay}>
          {setId ? 'Save, next game' : 'Save and play again'}
        </button>
        <button className="btn btn-primary flex-1" disabled={winnerIds.length === 0} onClick={save}>
          Save game
        </button>
      </Footer>
    </div>
  )
}

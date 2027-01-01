import { useState } from 'react'
import { GaudiEntry, GaudiRules } from '../components/GaudiEntry'
import { GaudiResults } from '../components/GaudiResults'
import { Icon } from '../components/icons'
import { PlayerPicker } from '../components/PlayerPicker'
import { ShareButton } from '../components/ShareButton'
import { shareTotalsText } from '../domain/format'
import { buildGaudiGame, gaudiDetail, missingGaudi } from '../domain/gaudi'
import { newId } from '../domain/players'
import { MAX_PLAYERS, MIN_PLAYERS, type GaudiDraft } from '../domain/types'
import { useApp } from '../state/context'
import { navigate } from '../state/router'
import { Footer } from './GameScreen'
import { NoGame } from './NotFound'
import { t } from '../i18n'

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
          <h1 className="leading-none">{t('Final scoring')}</h1>
          <p className="mt-1 leading-snug">{expert
              ? t('Gaudí, expert rules. Fill in after the last round.')
              : t('Gaudí, casual rules. Fill in after the last round.')}</p>
        </div>
        <button
          className="min-h-11 px-1 text-sm font-semibold underline underline-offset-4"
          aria-label={changing ? t('Done changing the game') : t('Change the rules or players')}
          aria-expanded={changing}
          onClick={() => setChanging(!changing)}
        >
          {changing ? t('Done') : t('Change')}
        </button>
      </header>
      {changing && (
        <section className="slab space-y-5 p-3">
          <GaudiRules expert={expert} onChange={(next) => change({ expert: next })} />
          <div>
            <h2>{t('Players')}</h2>
            <p className="mb-2 text-ink-soft">{t('Tap a player to take them out of this game. Their numbers come back if you add them again.')}</p>
            <PlayerPicker
              max={MAX_PLAYERS}
              selected={playerIds}
              onChange={(ids) => {
                if (ids.length < MIN_PLAYERS) notify(t('A game needs at least {min} players', { min: MIN_PLAYERS }))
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
        >{t('Results')}</button>
      </Footer>
    </div>
  )
}

function DraftResults({ draft }: { draft: GaudiDraft }) {
  const { dispatch, playerById, notify } = useApp()
  const { id, playerIds, expert } = draft
  const now = new Date().toISOString()
  const game = buildGaudiGame({ id, playerIds, expert, completedAt: now, updatedAt: now }, draft.inputs)
  const missing = missingGaudi(playerIds, draft.inputs)

  const save = () => {
    dispatch({ type: 'saveGaudi', now: new Date().toISOString() })
    navigate(`/history/${id}`, { replace: true })
    notify(t('Game saved'))
  }
  const saveAndReplay = () => {
    const time = new Date().toISOString()
    dispatch({ type: 'saveGaudi', now: time })
    dispatch({ type: 'startGaudi', id: newId(), playerIds, expert, now: time })
    navigate('/gaudi', { replace: true })
    notify(t('Game saved. New game started.'))
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="sr-only">{t('Results')}</h1>
      {missing > 0 && <p className="slab p-3">{missing === 1 ? t('1 empty field counts as 0.') : t('{n:empty field} count as 0.', { n: missing })}</p>}
      <GaudiResults {...game} />
      <div className="grid gap-2 sm:grid-cols-2">
        <button className="btn" onClick={saveAndReplay}>{t('Save and play again')}</button>
        <ShareButton
          text={shareTotalsText('gaudi', game.results, (pid) => playerById(pid).name, now, '', gaudiDetail(game))}
        />
      </div>
      <Footer>
        <button className="btn flex-1" onClick={() => navigate('/gaudi')}>{t('Back to scores')}</button>
        <button className="btn btn-primary flex-1" onClick={save}>{t('Save game')}</button>
      </Footer>
    </div>
  )
}

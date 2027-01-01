import { useState } from 'react'
import { Icon } from '../components/icons'
import { LineupPicker } from '../components/LineupPicker'
import { SetLink } from '../components/SetLink'
import { TitleField } from '../components/PointsRulesField'
import { WinnerPicker } from '../components/WinnerPicker'
import { newId } from '../domain/players'
import { sidesOf } from '../domain/teams'
import { useApp } from '../state/context'
import { TeamScope } from '../state/TeamScope'
import { navigate } from '../state/router'
import { Footer } from './GameScreen'
import { NoGame } from './NotFound'
import { t } from '../i18n'

/** Marks who won. There are no scores. */
export function WinnerScreen() {
  const { data, dispatch, notify } = useApp()
  const [changing, setChanging] = useState(false)
  const draft = data.winnerDraft
  if (!draft) return <NoGame />
  const { id, playerIds, teams, winnerIds, setId } = draft
  const title = draft.title.trim()

  const save = () => {
    dispatch({ type: 'saveWinner', now: new Date().toISOString() })
    navigate(setId ? `/set/${setId}` : `/history/${id}`, { replace: true })
    notify(t('Game saved'))
  }
  const saveAndReplay = () => {
    const now = new Date().toISOString()
    dispatch({ type: 'saveWinner', now })
    dispatch({ type: 'startWinner', id: newId(), playerIds, teams, title, setId, now })
    window.scrollTo(0, 0)
    notify(t('Game saved. New game started.'))
  }

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <header className="cat-winner flex items-center gap-3 rounded-md bg-(--cat) p-3 text-(--on-cat)">
        <Icon name="winner" className="size-10" />
        <div className="min-w-0 flex-1">
          <h1 className="leading-none">{t('Who won?')}</h1>
          <p className="mt-1 leading-snug">{title && `${title}. `}{t('Tap more than one for a shared win.')}</p>
        </div>
        <button
          className="min-h-11 px-1 text-sm font-semibold underline underline-offset-4"
          aria-label={changing ? t('Done changing the game') : t('Change the name or players')}
          aria-expanded={changing}
          onClick={() => setChanging(!changing)}
        >
          {changing ? t('Done') : t('Change')}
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
            <h2>{t('Players')}</h2>
            <p className="mb-2 text-ink-soft">{t('Tap a player to take them out of this game.')}</p>
            <LineupPicker
              lineup={draft}
              onChange={(lineup) => dispatch({ type: 'setWinnerDraft', draft: { ...draft, ...lineup } })}
            />
          </div>
        </section>
      )}
      {!changing && (
        <TeamScope teams={teams}>
          <WinnerPicker
            playerIds={sidesOf(draft)}
            winnerIds={winnerIds}
            onChange={(ids) => dispatch({ type: 'setWinnerDraft', draft: { ...draft, winnerIds: ids } })}
          />
        </TeamScope>
      )}
      <Footer>
        <button className="btn flex-1" disabled={winnerIds.length === 0} onClick={saveAndReplay}>
          {setId ? t('Save, next game') : t('Save and play again')}
        </button>
        <button className="btn btn-primary flex-1" disabled={winnerIds.length === 0} onClick={save}>{t('Save game')}</button>
      </Footer>
    </div>
  )
}

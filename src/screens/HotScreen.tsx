import { useEffect, useState } from 'react'
import { HotBets } from '../components/HotBets'
import { HotFinish } from '../components/HotFinish'
import { HotRacesEditor } from '../components/HotRacesEditor'
import { HotResults } from '../components/HotResults'
import { Icon } from '../components/icons'
import { PlayerPicker } from '../components/PlayerPicker'
import { ShareButton } from '../components/ShareButton'
import { shareTotalsText } from '../domain/format'
import { betsOf, betState, hasResult, isHotOver, isLastRace, rankHot } from '../domain/hot'
import { newId } from '../domain/players'
import { MAX_HOT_PLAYERS, MAX_TICKET_PLAYERS, MIN_PLAYERS, RACE_COUNT, type HotDraft } from '../domain/types'
import { useApp } from '../state/context'
import { navigate } from '../state/router'
import { Footer } from './GameScreen'
import { NoGame } from './NotFound'
import { t } from '../i18n'

/** `view` is what follows /hot: nothing for the bets, "result" or "edit". */
export function HotScreen({ view }: { view?: string }) {
  const draft = useApp().data.hotDraft
  if (!draft) return <NoGame />
  if (view === 'edit' && draft.races.length > 0) return <EditRaces draft={draft} />
  if (isHotOver(draft)) return <DraftResults draft={draft} />
  // A new race starts with a fresh list of bets.
  return <CurrentRace key={draft.races.length} draft={draft} finish={view === 'result'} />
}

function Banner({ draft, title, hint }: { draft: HotDraft; title: string; hint: string }) {
  const { dispatch, notify } = useApp()
  const [changing, setChanging] = useState(false)
  return (
    <>
      <header className="cat-hot flex items-center gap-3 rounded-md bg-(--cat) p-3 text-(--on-cat)">
        <Icon name="hot" className="size-10" />
        <div className="min-w-0 flex-1">
          <h1 className="leading-none">{title}</h1>
          <p className="mt-1 leading-snug">{hint}</p>
        </div>
        <button
          className="min-h-11 px-1 text-sm font-semibold underline underline-offset-4"
          aria-label={changing ? t('Done changing players') : t('Change players')}
          aria-expanded={changing}
          onClick={() => setChanging(!changing)}
        >
          {changing ? t('Done') : t('Players')}
        </button>
      </header>
      {changing && (
        <section className="slab p-3">
          <h2>{t('Players')}</h2>
          <p className="mb-2 text-ink-soft">{t('Tap a player to take them out of this game. Money from finished races comes back if you add them again.')}</p>
          <PlayerPicker
            max={draft.mode === 'tickets' ? MAX_TICKET_PLAYERS : MAX_HOT_PLAYERS}
            selected={draft.playerIds}
            onChange={(playerIds) => {
              if (playerIds.length < MIN_PLAYERS) notify(t('A game needs at least {min} players', { min: MIN_PLAYERS }))
              else dispatch({ type: 'setHotPlayers', playerIds })
            }}
          />
        </section>
      )}
    </>
  )
}

function CurrentRace({ draft, finish }: { draft: HotDraft; finish: boolean }) {
  const { dispatch } = useApp()
  const { playerIds, mode, races, entry } = draft
  const index = races.length
  const last = isLastRace(index)
  const left = playerIds.filter((id) => betState(betsOf(entry, id), last) !== 'full').length
  const unready = finish && left > 0
  useEffect(() => {
    // Someone joined while the result was open, so their bets come first.
    if (unready) navigate('/hot', { replace: true })
  }, [unready])
  const props = {
    playerIds,
    mode,
    races: [...races, entry],
    index,
    onChange: (race: HotDraft['entry']) => dispatch({ type: 'setHotEntry', race }),
  }

  if (finish && left === 0) {
    return (
      <div className="mx-auto max-w-3xl space-y-3">
        <Banner draft={draft} title={t('Race {n} result', { n: index + 1 })} hint={t('Tap the mascots in finishing order.')} />
        <HotFinish {...props} />
        <Footer>
          <button className="btn flex-1" onClick={() => navigate('/hot', { replace: true })}>{t('Back to bets')}</button>
          <button
            className="btn btn-primary flex-1"
            disabled={!hasResult(entry)}
            onClick={() => {
              dispatch({ type: 'addHotRace' })
              navigate('/hot', { replace: true })
            }}
          >
            {last ? t('Finish game') : t('Save race {n}', { n: index + 1 })}
          </button>
        </Footer>
      </div>
    )
  }

  const hint = last
    ? t('Everyone doubles one bet.')
    : mode === 'tickets'
      ? t('Enter the tickets everyone took.')
      : t('Everyone picks a mascot and a side bet.')
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <Banner draft={draft} title={t('Race {n} of {total}', { n: index + 1, total: RACE_COUNT })} hint={hint} />
      <HotBets {...props} />
      {races.length > 0 && (
        <a href="#/hot/edit" className="btn w-full">
          {races.length === 1 ? t('Correct race 1') : t('Correct an earlier race')}
        </a>
      )}
      <Footer>
        <button className="btn btn-primary flex-1" disabled={left > 0} onClick={() => navigate('/hot/result')}>
          {left > 0 ? t('{n:player} still to bet', { n: left }) : t('Enter the result')}
        </button>
      </Footer>
    </div>
  )
}

function EditRaces({ draft }: { draft: HotDraft }) {
  const { dispatch } = useApp()
  const back = () => navigate('/hot', { replace: true })
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <h1>{t('Edit races')}</h1>
      <HotRacesEditor
        playerIds={draft.playerIds}
        mode={draft.mode}
        races={draft.races}
        onCancel={back}
        onSave={(races) => {
          dispatch({ type: 'updateHotRaces', races })
          back()
        }}
      />
    </div>
  )
}

function DraftResults({ draft }: { draft: HotDraft }) {
  const { dispatch, playerById, notify } = useApp()
  const { id, playerIds, mode, races } = draft
  const results = rankHot(playerIds, mode, races)

  const save = () => {
    dispatch({ type: 'saveHot', now: new Date().toISOString() })
    navigate(`/history/${id}`, { replace: true })
    notify(t('Game saved'))
  }
  const saveAndReplay = () => {
    const now = new Date().toISOString()
    dispatch({ type: 'saveHot', now })
    dispatch({ type: 'startHot', id: newId(), playerIds, mode, now })
    window.scrollTo(0, 0)
    notify(t('Game saved. New game started.'))
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="sr-only">{t('Results')}</h1>
      <HotResults mode={mode} races={races} results={results} />
      <div className="grid gap-2 sm:grid-cols-2">
        <button className="btn" onClick={saveAndReplay}>{t('Save and play again')}</button>
        <ShareButton
          text={shareTotalsText('hot', results, (pid) => playerById(pid).name, new Date().toISOString())}
        />
      </div>
      <Footer>
        <button className="btn flex-1" onClick={() => navigate('/hot/edit')}>{t('Edit races')}</button>
        <button className="btn btn-primary flex-1" onClick={save}>{t('Save game')}</button>
      </Footer>
    </div>
  )
}

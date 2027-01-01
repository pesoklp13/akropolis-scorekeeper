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
import { NoGame } from './NotFound'
import { t } from '../i18n'

/** `view` is what follows /bere: nothing, "results", or "round" with the round's number. */
export function BereScreen({ view, round }: { view?: string; round?: string }) {
  const draft = useApp().data.bereDraft
  if (!draft) return <NoGame />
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
          <p className="mt-1 leading-snug">{t('Ends at {limit}. Lowest wins.', { limit: draft.limit })}</p>
        </div>
        <button
          className="min-h-11 px-1 text-sm font-semibold underline underline-offset-4"
          aria-label={changing ? t('Done changing the game') : t('Change the limit or players')}
          aria-expanded={changing}
          onClick={() => setChanging(!changing)}
        >
          {changing ? t('Done') : t('Change')}
        </button>
      </header>
      {changing && (
        <section className="slab p-3">
          <h2 className="mb-2">{t('Game ends at')}</h2>
          <LimitField value={draft.limit} onChange={(limit) => dispatch({ type: 'setBereLimit', limit })} />
          <h2 className="mt-4">{t('Players')}</h2>
          <p className="mb-2 text-ink-soft">{t('Tap a player to take them out of this game. Their points come back if you add them again.')}</p>
          <PlayerPicker
            max={MAX_BERE_PLAYERS}
            selected={draft.playerIds}
            onChange={(playerIds) => {
              if (playerIds.length < MIN_PLAYERS) notify(t('A game needs at least {min} players', { min: MIN_PLAYERS }))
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
      <Banner draft={draft} title={over ? t('Game over') : t('Round {number}', { number })} />
      {over ? (
        <p className="slab p-3">{t('Someone has reached {limit} points. Raise the limit if you want to keep playing.', { limit })}</p>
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
          <RoundTable title={t('Rounds so far')} playerIds={playerIds} rounds={rounds} onSelect={editRound} />
          <p className="text-sm text-ink-soft">{t('Tap a round to correct it.')}</p>
        </>
      )}
      <Footer>
        {over ? (
          <button className="btn btn-primary flex-1" onClick={() => navigate('/bere/results')}>{t('Results')}</button>
        ) : (
          <>
            <button className="btn flex-1" disabled={blank && rounds.length === 0} onClick={endNow}>{t('End game now')}</button>
            <button className="btn btn-primary flex-1" disabled={blank} onClick={saveRound}>{t('Save round {number}', { number })}</button>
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
      <Banner draft={draft} title={t('Edit round {number}', { number })} />
      <RoundEntry
        playerIds={playerIds}
        otherRounds={rounds.toSpliced(index, 1)}
        round={round}
        number={number}
        limit={limit}
        onChange={(playerId, points) => setRound((current) => ({ ...current, [playerId]: points }))}
      />
      <RoundTable
        title={t('Rounds so far')}
        playerIds={playerIds}
        rounds={rounds}
        selected={index}
        onSelect={editRound}
      />
      <Footer>
        <button className="btn flex-1" onClick={() => navigate('/bere', { replace: true })}>{t('Cancel')}</button>
        <button className="btn btn-primary flex-1" onClick={update}>{t('Update round {number}', { number })}</button>
      </Footer>
    </div>
  )
}

function DraftResults({ draft }: { draft: BereDraft }) {
  const { dispatch, playerById, notify } = useApp()
  const { id, playerIds, rounds, limit } = draft
  const results = rankBere(playerIds, rounds)

  const save = () => {
    dispatch({ type: 'saveBere', now: new Date().toISOString() })
    navigate(`/history/${id}`, { replace: true })
    notify(t('Game saved'))
  }
  const saveAndReplay = () => {
    const now = new Date().toISOString()
    dispatch({ type: 'saveBere', now })
    dispatch({ type: 'startBere', id: newId(), playerIds, limit, now })
    navigate('/bere', { replace: true })
    notify(t('Game saved. New game started.'))
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="sr-only">{t('Results')}</h1>
      <BereResults results={results} limit={limit} />
      <RoundTable title={t('Rounds')} playerIds={playerIds} rounds={rounds} onSelect={editRound} />
      <div className="grid gap-2 sm:grid-cols-2">
        <button className="btn" onClick={saveAndReplay}>{t('Save and play again')}</button>
        <ShareButton
          text={shareTotalsText('bere', results, (pid) => playerById(pid).name, new Date().toISOString())}
        />
      </div>
      <Footer>
        <button className="btn flex-1" onClick={() => navigate('/bere')}>{t('Edit rounds')}</button>
        <button className="btn btn-primary flex-1" onClick={save}>{t('Save game')}</button>
      </Footer>
    </div>
  )
}

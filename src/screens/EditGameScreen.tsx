import { useState } from 'react'
import { RoundEntry, RoundTable } from '../components/BereRounds'
import { GaudiEntry, GaudiRules } from '../components/GaudiEntry'
import { RiversEntry } from '../components/RiversEntry'
import { RiversGoals } from '../components/RiversGoals'
import { HotRacesEditor } from '../components/HotRacesEditor'
import { PointsEntry } from '../components/PointsEntry'
import { PointsRulesField, TitleField } from '../components/PointsRulesField'
import { ScoreSheet } from '../components/ScoreSheet'
import { WinnerPicker } from '../components/WinnerPicker'
import { fitToParts, roundName, rulesOf } from '../domain/points'
import { formatDateTime } from '../domain/format'
import { MAX_NOTES_LENGTH, type BereGame, type CompletedGame, type GaudiGame, type HotGame, type PointsGame, type RiversGame, type WinnerGame } from '../domain/types'
import { sidesOf, winningSides } from '../domain/teams'
import { useApp } from '../state/context'
import { withCategory, withStones } from '../state/reducer'
import { TeamScope } from '../state/TeamScope'
import { navigate } from '../state/router'
import { Footer } from './GameScreen'
import { NotFound } from './NotFound'
import { t } from '../i18n'

export function EditGameScreen({ id }: { id: string }) {
  const { games, bereGames, hotGames, gaudiGames, riversGames, pointsGames, winnerGames } = useApp().data
  const gaudi = gaudiGames.find((g) => g.id === id)
  if (gaudi) return <GaudiEditor game={gaudi} />
  const rivers = riversGames.find((g) => g.id === id)
  if (rivers) return <RiversEditor game={rivers} />
  const points = pointsGames.find((g) => g.id === id)
  if (points) return <TeamScope teams={points.teams}><PointsEditor game={points} /></TeamScope>
  const winner = winnerGames.find((g) => g.id === id)
  if (winner) return <TeamScope teams={winner.teams}><WinnerEditor game={winner} /></TeamScope>
  const hot = hotGames.find((g) => g.id === id)
  if (hot) return <HotEditor game={hot} />
  const bere = bereGames.find((g) => g.id === id)
  if (bere) return <BereEditor game={bere} />
  const game = games.find((g) => g.id === id)
  if (!game) return <NotFound title={t('Game not found')} back="/history" label={t('Game history')} />
  return <Editor game={game} />
}

function Editor({ game }: { game: CompletedGame }) {
  const { dispatch, notify } = useApp()
  const [inputs, setInputs] = useState(game.inputs)
  const [notes, setNotes] = useState(game.notes)
  const back = () => navigate(`/history/${game.id}`, { replace: true })
  return (
    <div>
      <h1>{t('Edit scores')}</h1>
      <p className="mb-3 text-ink-soft">{formatDateTime(game.completedAt)}</p>
      <ScoreSheet
        playerIds={game.playerIds}
        inputs={inputs}
        onCategory={(playerId, category, input) =>
          setInputs((current) => withCategory(current, playerId, category, input))
        }
        onStones={(playerId, stones) => setInputs((current) => withStones(current, playerId, stones))}
      />
      <label className="mt-4 block">
        <span className="font-semibold">{t('Notes')}</span>
        <textarea
          className="field mt-1 py-2"
          rows={2}
          maxLength={MAX_NOTES_LENGTH}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </label>
      <Footer>
        <button className="btn flex-1" onClick={back}>{t('Cancel')}</button>
        <button
          className="btn btn-primary flex-1"
          onClick={() => {
            dispatch({ type: 'updateGame', id: game.id, inputs, notes, now: new Date().toISOString() })
            notify(t('Changes saved'))
            back()
          }}
        >{t('Save changes')}</button>
      </Footer>
    </div>
  )
}

function BereEditor({ game }: { game: BereGame }) {
  const { dispatch, notify } = useApp()
  const { playerIds, limit } = game
  const [rounds, setRounds] = useState(game.rounds)
  const [index, setIndex] = useState(rounds.length - 1)
  const back = () => navigate(`/history/${game.id}`, { replace: true })
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <h1>{t('Edit round {n}', { n: index + 1 })}</h1>
      <p className="text-ink-soft">{formatDateTime(game.completedAt)}</p>
      <RoundEntry
        playerIds={playerIds}
        otherRounds={rounds.toSpliced(index, 1)}
        round={rounds[index]}
        number={index + 1}
        limit={limit}
        onChange={(playerId, points) =>
          setRounds((current) => current.with(index, { ...current[index], [playerId]: points }))
        }
      />
      <RoundTable title={t('Rounds')} playerIds={playerIds} rounds={rounds} selected={index} onSelect={setIndex} />
      <p className="text-sm text-ink-soft">{t('Tap a round to correct it.')}</p>
      <Footer>
        <button className="btn flex-1" onClick={back}>{t('Cancel')}</button>
        <button
          className="btn btn-primary flex-1"
          onClick={() => {
            dispatch({ type: 'updateBereGame', id: game.id, rounds, now: new Date().toISOString() })
            notify(t('Changes saved'))
            back()
          }}
        >{t('Save changes')}</button>
      </Footer>
    </div>
  )
}

function HotEditor({ game }: { game: HotGame }) {
  const { dispatch, notify } = useApp()
  const back = () => navigate(`/history/${game.id}`, { replace: true })
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <h1>{t('Edit races')}</h1>
      <p className="text-ink-soft">{formatDateTime(game.completedAt)}</p>
      <HotRacesEditor
        playerIds={game.playerIds}
        mode={game.mode}
        races={game.races}
        onCancel={back}
        onSave={(races) => {
          dispatch({ type: 'updateHotGame', id: game.id, races, now: new Date().toISOString() })
          notify(t('Changes saved'))
          back()
        }}
      />
    </div>
  )
}

function PointsEditor({ game }: { game: PointsGame }) {
  const { dispatch, notify } = useApp()
  const playerIds = sidesOf(game)
  const [rules, setRules] = useState(() => rulesOf(game))
  const [rounds, setRounds] = useState(game.rounds)
  const { parts } = rules
  const [index, setIndex] = useState(parts ? 0 : rounds.length - 1)
  const back = () => navigate(`/history/${game.id}`, { replace: true })
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <h1>{parts ? t('Edit {name}', { name: roundName(parts, index) }) : t('Edit round {n}', { n: index + 1 })}</h1>
      <p className="text-ink-soft">{formatDateTime(game.completedAt)}</p>
      <PointsEntry
        key={index}
        part={parts ? roundName(parts, index) : undefined}
        playerIds={playerIds}
        otherRounds={rounds.toSpliced(index, 1)}
        round={rounds[index]}
        number={index + 1}
        onChange={(playerId, points) =>
          setRounds((current) => current.with(index, { ...current[index], [playerId]: points }))
        }
      />
      <RoundTable
        title={parts ? t('Parts') : t('Rounds')}
        playerIds={playerIds}
        rounds={rounds}
        parts={parts}
        selected={index}
        onSelect={setIndex}
      />
      <p className="text-sm text-ink-soft">{parts ? t('Tap a part to correct it.') : t('Tap a round to correct it.')}</p>
      <PointsRulesField
        rules={rules}
        onChange={(next) => {
          setRules(next)
          setRounds([...fitToParts(next.parts, rounds)])
        }}
        finished
      />
      <Footer>
        <button className="btn flex-1" onClick={back}>{t('Cancel')}</button>
        <button
          className="btn btn-primary flex-1"
          onClick={() => {
            dispatch({ type: 'updatePointsGame', id: game.id, rules, rounds, now: new Date().toISOString() })
            notify(t('Changes saved'))
            back()
          }}
        >{t('Save changes')}</button>
      </Footer>
    </div>
  )
}

function GaudiEditor({ game }: { game: GaudiGame }) {
  const { dispatch, notify } = useApp()
  const [expert, setExpert] = useState(game.expert)
  const [inputs, setInputs] = useState(game.inputs)
  const back = () => navigate(`/history/${game.id}`, { replace: true })
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <h1>{t('Edit scores')}</h1>
      <p className="text-ink-soft">{formatDateTime(game.completedAt)}</p>
      <GaudiEntry
        playerIds={game.playerIds}
        inputs={inputs}
        expert={expert}
        onChange={(playerId, input) => setInputs((current) => ({ ...current, [playerId]: input }))}
      />
      <GaudiRules expert={expert} onChange={setExpert} />
      <Footer>
        <button className="btn flex-1" onClick={back}>{t('Cancel')}</button>
        <button
          className="btn btn-primary flex-1"
          onClick={() => {
            dispatch({ type: 'updateGaudiGame', id: game.id, expert, inputs, now: new Date().toISOString() })
            notify(t('Changes saved'))
            back()
          }}
        >{t('Save changes')}</button>
      </Footer>
    </div>
  )
}

function RiversEditor({ game }: { game: RiversGame }) {
  const { dispatch, notify } = useApp()
  const [tribes, setTribes] = useState(game.tribes)
  const [goals, setGoals] = useState(game.goals)
  const state = { playerIds: game.playerIds, tribes, goals }
  const back = () => navigate(`/history/${game.id}`, { replace: true })
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <h1>{t('Edit scores')}</h1>
      <p className="text-ink-soft">{formatDateTime(game.completedAt)}</p>
      <RiversEntry
        state={state}
        onChange={(playerId, input) => setTribes((current) => ({ ...current, [playerId]: input }))}
      />
      <h2 className="pt-3">{t('Goal cards')}</h2>
      <RiversGoals state={state} onChange={setGoals} />
      <Footer>
        <button className="btn flex-1" onClick={back}>{t('Cancel')}</button>
        <button
          className="btn btn-primary flex-1"
          onClick={() => {
            dispatch({ type: 'updateRiversGame', id: game.id, tribes, goals, now: new Date().toISOString() })
            notify(t('Changes saved'))
            back()
          }}
        >{t('Save changes')}</button>
      </Footer>
    </div>
  )
}

function WinnerEditor({ game }: { game: WinnerGame }) {
  const { dispatch, notify } = useApp()
  const [title, setTitle] = useState(game.title)
  const [winnerIds, setWinnerIds] = useState(() => winningSides(game))
  const back = () => navigate(`/history/${game.id}`, { replace: true })
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <h1>{t('Edit game')}</h1>
      <p className="text-ink-soft">{formatDateTime(game.completedAt)}</p>
      <WinnerPicker playerIds={sidesOf(game)} winnerIds={winnerIds} onChange={setWinnerIds} />
      <TitleField value={title} onChange={setTitle} />
      <Footer>
        <button className="btn flex-1" onClick={back}>{t('Cancel')}</button>
        <button
          className="btn btn-primary flex-1"
          disabled={winnerIds.length === 0}
          onClick={() => {
            dispatch({ type: 'updateWinnerGame', id: game.id, title, winnerIds, now: new Date().toISOString() })
            notify(t('Changes saved'))
            back()
          }}
        >{t('Save changes')}</button>
      </Footer>
    </div>
  )
}

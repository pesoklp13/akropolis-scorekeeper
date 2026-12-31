import { useState } from 'react'
import { RoundEntry, RoundTable } from '../components/BereRounds'
import { HotRacesEditor } from '../components/HotRacesEditor'
import { ScoreSheet } from '../components/ScoreSheet'
import { formatDateTime } from '../domain/format'
import { MAX_NOTES_LENGTH, type BereGame, type CompletedGame, type HotGame } from '../domain/types'
import { useApp } from '../state/context'
import { withCategory, withStones } from '../state/reducer'
import { navigate } from '../state/router'
import { Footer } from './GameScreen'
import { NotFound } from './NotFound'

export function EditGameScreen({ id }: { id: string }) {
  const { games, bereGames, hotGames } = useApp().data
  const hot = hotGames.find((g) => g.id === id)
  if (hot) return <HotEditor game={hot} />
  const bere = bereGames.find((g) => g.id === id)
  if (bere) return <BereEditor game={bere} />
  const game = games.find((g) => g.id === id)
  if (!game) return <NotFound title="Game not found" back="/history" label="Game history" />
  return <Editor game={game} />
}

function Editor({ game }: { game: CompletedGame }) {
  const { dispatch, notify } = useApp()
  const [inputs, setInputs] = useState(game.inputs)
  const [notes, setNotes] = useState(game.notes)
  const back = () => navigate(`/history/${game.id}`, { replace: true })
  return (
    <div>
      <h1>Edit scores</h1>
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
        <span className="font-semibold">Notes</span>
        <textarea
          className="field mt-1 py-2"
          rows={2}
          maxLength={MAX_NOTES_LENGTH}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </label>
      <Footer>
        <button className="btn flex-1" onClick={back}>
          Cancel
        </button>
        <button
          className="btn btn-primary flex-1"
          onClick={() => {
            dispatch({ type: 'updateGame', id: game.id, inputs, notes, now: new Date().toISOString() })
            notify('Changes saved')
            back()
          }}
        >
          Save changes
        </button>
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
      <h1>Edit round {index + 1}</h1>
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
      <RoundTable title="Rounds" playerIds={playerIds} rounds={rounds} selected={index} onSelect={setIndex} />
      <p className="text-sm text-ink-soft">Tap a round to correct it.</p>
      <Footer>
        <button className="btn flex-1" onClick={back}>
          Cancel
        </button>
        <button
          className="btn btn-primary flex-1"
          onClick={() => {
            dispatch({ type: 'updateBereGame', id: game.id, rounds, now: new Date().toISOString() })
            notify('Changes saved')
            back()
          }}
        >
          Save changes
        </button>
      </Footer>
    </div>
  )
}

function HotEditor({ game }: { game: HotGame }) {
  const { dispatch, notify } = useApp()
  const back = () => navigate(`/history/${game.id}`, { replace: true })
  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <h1>Edit races</h1>
      <p className="text-ink-soft">{formatDateTime(game.completedAt)}</p>
      <HotRacesEditor
        playerIds={game.playerIds}
        mode={game.mode}
        races={game.races}
        onCancel={back}
        onSave={(races) => {
          dispatch({ type: 'updateHotGame', id: game.id, races, now: new Date().toISOString() })
          notify('Changes saved')
          back()
        }}
      />
    </div>
  )
}

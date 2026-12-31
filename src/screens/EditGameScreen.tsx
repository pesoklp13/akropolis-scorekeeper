import { useState } from 'react'
import { ScoreSheet } from '../components/ScoreSheet'
import { formatDateTime } from '../domain/format'
import { MAX_NOTES_LENGTH, type CompletedGame } from '../domain/types'
import { useApp } from '../state/context'
import { withCategory, withStones } from '../state/reducer'
import { navigate } from '../state/router'
import { Footer } from './GameScreen'
import { NotFound } from './NotFound'

export function EditGameScreen({ id }: { id: string }) {
  const game = useApp().data.games.find((g) => g.id === id)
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

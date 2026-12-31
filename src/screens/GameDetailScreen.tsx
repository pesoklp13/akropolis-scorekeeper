import { Results } from '../components/Results'
import { ShareButton } from '../components/ShareButton'
import { formatDateTime, shareText } from '../domain/format'
import { useApp } from '../state/context'
import { navigate } from '../state/router'
import { useStartGame } from '../state/useStartGame'
import { NotFound } from './NotFound'

export function GameDetailScreen({ id }: { id: string }) {
  const { data, dispatch, playerById, confirm, notify } = useApp()
  const startGame = useStartGame()
  const game = data.games.find((g) => g.id === id)
  if (!game) return <NotFound title="Game not found" back="/history" label="Game history" />

  const remove = async () => {
    const yes = await confirm({
      title: 'Delete this game?',
      body: 'It is removed from the history and from all statistics. This cannot be undone.',
      action: 'Delete game',
      danger: true,
    })
    if (!yes) return
    navigate('/history', { replace: true })
    dispatch({ type: 'deleteGame', id })
    notify('Game deleted')
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1>{formatDateTime(game.completedAt)}</h1>
      <Results playerIds={game.playerIds} inputs={game.inputs} results={game.results} />
      {game.notes && (
        <section className="slab p-3">
          <h2>Notes</h2>
          <p className="whitespace-pre-wrap">{game.notes}</p>
        </section>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        <button className="btn btn-primary" onClick={() => startGame(game.playerIds)}>
          Rematch
        </button>
        <ShareButton
          text={shareText(game.results, (pid) => playerById(pid).name, game.completedAt, game.notes)}
        />
        <a className="btn" href={`#/history/${id}/edit`}>
          Edit scores
        </a>
        <a className="btn" href="#/">
          Home
        </a>
        <button className="btn btn-danger sm:col-span-2" onClick={remove}>
          Delete game
        </button>
      </div>
    </div>
  )
}

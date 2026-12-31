import { BereResults } from '../components/BereResults'
import { RoundTable } from '../components/BereRounds'
import { Results } from '../components/Results'
import { ShareButton } from '../components/ShareButton'
import { allGames, isBereGame } from '../domain/bere'
import { formatDateTime, shareBereText, shareText } from '../domain/format'
import type { CompletedGame } from '../domain/types'
import { useApp } from '../state/context'
import { navigate } from '../state/router'
import { useStartBere, useStartGame } from '../state/useStartGame'
import { NotFound } from './NotFound'

export function GameDetailScreen({ id }: { id: string }) {
  const { data, dispatch, playerById, confirm, notify } = useApp()
  const startGame = useStartGame()
  const startBere = useStartBere()
  const game = allGames(data).find((g) => g.id === id)
  if (!game) return <NotFound title="Game not found" back="/history" label="Game history" />

  const bere = isBereGame(game) ? game : null
  const akropolis = bere ? null : (game as CompletedGame)
  const nameOf = (playerId: string) => playerById(playerId).name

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
      {akropolis && (
        <Results playerIds={game.playerIds} inputs={akropolis.inputs} results={akropolis.results} />
      )}
      {bere && (
        <>
          <BereResults results={bere.results} limit={bere.limit} />
          <RoundTable title="Rounds" playerIds={bere.playerIds} rounds={bere.rounds} />
        </>
      )}
      {akropolis?.notes && (
        <section className="slab p-3">
          <h2>Notes</h2>
          <p className="whitespace-pre-wrap">{akropolis.notes}</p>
        </section>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        <button className="btn btn-primary" onClick={() => (bere ? startBere(bere.playerIds, bere.limit) : startGame(game.playerIds))}>
          Rematch
        </button>
        <ShareButton
          text={
            akropolis
              ? shareText(akropolis.results, nameOf, game.completedAt, akropolis.notes)
              : shareBereText(game.results, nameOf, game.completedAt)
          }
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

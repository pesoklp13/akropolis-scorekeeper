import { GaudiResults } from '../components/GaudiResults'
import { RiversResults } from '../components/RiversResults'
import { BereResults } from '../components/BereResults'
import { RoundTable } from '../components/BereRounds'
import { PointsResults } from '../components/PointsResults'
import { HotResults } from '../components/HotResults'
import { Results, Winner } from '../components/Results'
import { SetLink } from '../components/SetLink'
import { ShareButton } from '../components/ShareButton'
import { formatDateTime, joinNames, shareText, shareTotalsText, shareWinnerText } from '../domain/format'
import { allGames, isBereGame, isGaudiGame, isHotGame, isPointsGame, isRiversGame, isWinnerGame, titleOf } from '../domain/kinds'
import { gaudiDetail } from '../domain/gaudi'
import { riversDetail } from '../domain/rivers'
import { partScores, rulesOf } from '../domain/points'
import type { CompletedGame } from '../domain/types'
import { sideResults, sidesOf, teamName, teamsOf, winningSides } from '../domain/teams'
import { useApp } from '../state/context'
import { navigate } from '../state/router'
import { shareNamer, TeamScope } from '../state/TeamScope'
import { useStartBere, useStartGame, useStartGaudi, useStartHot, useStartPoints, useStartRivers, useStartWinner } from '../state/useStartGame'
import { NotFound } from './NotFound'

export function GameDetailScreen({ id }: { id: string }) {
  const { data, dispatch, playerById, confirm, notify } = useApp()
  const startGame = useStartGame()
  const startBere = useStartBere()
  const startHot = useStartHot()
  const startGaudi = useStartGaudi()
  const startRivers = useStartRivers()
  const startPoints = useStartPoints()
  const startWinner = useStartWinner()
  const game = allGames(data).find((g) => g.id === id)
  if (!game) return <NotFound title="Game not found" back="/history" label="Game history" />

  const bere = isBereGame(game) ? game : null
  const hot = isHotGame(game) ? game : null
  const gaudi = isGaudiGame(game) ? game : null
  const rivers = isRiversGame(game) ? game : null
  const points = isPointsGame(game) ? game : null
  const winner = isWinnerGame(game) ? game : null
  const akropolis = bere || hot || gaudi || rivers || points || winner ? null : (game as CompletedGame)
  const teams = teamsOf(game)
  const nameOf = shareNamer(playerById, teams)

  const rematch = () => {
    if (bere) return startBere(bere.playerIds, bere.limit)
    if (hot) return startHot(hot.playerIds, hot.mode)
    if (gaudi) return startGaudi(gaudi.playerIds, gaudi.expert)
    if (rivers) return startRivers(rivers.playerIds)
    if (points) return startPoints(points, rulesOf(points))
    if (winner) return startWinner(winner, winner.title)
    return startGame(game.playerIds)
  }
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
    <TeamScope teams={teams}>
      <div className="mx-auto max-w-3xl space-y-4">
        <div>
          <h1>{titleOf(game) || formatDateTime(game.completedAt)}</h1>
          {titleOf(game) && <p className="text-ink-soft">{formatDateTime(game.completedAt)}</p>}
        </div>
        {(points ?? winner)?.setId && <SetLink id={(points ?? winner)!.setId!} gameId={id} />}
        {akropolis && (
          <Results playerIds={game.playerIds} inputs={akropolis.inputs} results={akropolis.results} />
        )}
        {bere && (
          <>
            <BereResults results={bere.results} limit={bere.limit} />
            <RoundTable title="Rounds" playerIds={bere.playerIds} rounds={bere.rounds} />
          </>
        )}
        {hot && <HotResults mode={hot.mode} races={hot.races} results={hot.results} />}
        {gaudi && <GaudiResults {...gaudi} />}
        {rivers && <RiversResults {...rivers} />}
        {points && (
          <>
            <PointsResults results={sideResults(points)} best={points.best} rounds={points.rounds} parts={points.parts} />
            <RoundTable
              title={points.parts ? 'Parts' : 'Rounds'}
              playerIds={sidesOf(points)}
              rounds={points.rounds}
              parts={points.parts}
            />
          </>
        )}
        {winner && (
          <Winner
            winnerIds={winningSides(winner)}
            detail={teams ? `Teams: ${joinNames(teams.map((_, index) => teamName(teams, index)))}` : `Players: ${joinNames(winner.playerIds.map(nameOf))}`}
          />
        )}
        {akropolis?.notes && (
          <section className="slab p-3">
            <h2>Notes</h2>
            <p className="whitespace-pre-wrap">{akropolis.notes}</p>
          </section>
        )}
        <div className="grid gap-2 sm:grid-cols-2">
          <button className="btn btn-primary" onClick={rematch}>
            Rematch
          </button>
          <ShareButton
            text={
              akropolis
                ? shareText(akropolis.results, nameOf, game.completedAt, akropolis.notes)
                : winner
                  ? shareWinnerText({ ...winner, results: sideResults(winner) }, sidesOf(winner), nameOf, game.completedAt)
                  : shareTotalsText(
                      hot ? 'hot' : gaudi ? 'gaudi' : rivers ? 'rivers' : points ? 'points' : 'bere',
                      sideResults(game),
                      nameOf,
                      game.completedAt,
                      titleOf(game),
                      points ? partScores(points) : gaudi ? gaudiDetail(gaudi) : rivers ? riversDetail(rivers) : undefined,
                    )
            }
          />
          <a className="btn" href={`#/history/${id}/edit`}>
            {winner ? 'Edit game' : 'Edit scores'}
          </a>
          <a className="btn" href="#/">
            Home
          </a>
          <button className="btn btn-danger sm:col-span-2" onClick={remove}>
            Delete game
          </button>
        </div>
      </div>
    </TeamScope>
  )
}

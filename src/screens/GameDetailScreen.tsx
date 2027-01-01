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
import { allGames, gameName, isBereGame, isGaudiGame, isHotGame, isPointsGame, isRiversGame, isWinnerGame, titleOf } from '../domain/kinds'
import { gaudiDetail } from '../domain/gaudi'
import { riversDetail } from '../domain/rivers'
import { partScores } from '../domain/points'
import type { CompletedGame } from '../domain/types'
import { sideResults, sidesOf, teamName, teamsOf, winningSides } from '../domain/teams'
import { useApp } from '../state/context'
import { navigate } from '../state/router'
import { shareNamer, TeamScope } from '../state/TeamScope'
import { useRematch } from '../state/useStartGame'
import { NotFound } from './NotFound'
import { t } from '../i18n'

export function GameDetailScreen({ id }: { id: string }) {
  const { data, dispatch, playerById, confirm, notify } = useApp()
  const rematch = useRematch()
  const game = allGames(data).find((g) => g.id === id)
  if (!game) return <NotFound title={t('Game not found')} back="/history" label={t('Game history')} />

  const bere = isBereGame(game) ? game : null
  const hot = isHotGame(game) ? game : null
  const gaudi = isGaudiGame(game) ? game : null
  const rivers = isRiversGame(game) ? game : null
  const points = isPointsGame(game) ? game : null
  const winner = isWinnerGame(game) ? game : null
  const akropolis = bere || hot || gaudi || rivers || points || winner ? null : (game as CompletedGame)
  const teams = teamsOf(game)
  const nameOf = shareNamer(playerById, teams)

  const remove = async () => {
    const yes = await confirm({
      title: t('Delete this game?'),
      body: t('It is removed from the history and from all statistics. This cannot be undone.'),
      action: t('Delete game'),
      danger: true,
    })
    if (!yes) return
    navigate('/history', { replace: true })
    dispatch({ type: 'deleteGame', id })
    notify(t('Game deleted'))
  }

  return (
    <TeamScope teams={teams}>
      <div className="mx-auto max-w-3xl space-y-4">
        <div>
          <h1>{gameName(game)}</h1>
          <p className="text-ink-soft">{formatDateTime(game.completedAt)}</p>
        </div>
        {(points ?? winner)?.setId && <SetLink id={(points ?? winner)!.setId!} gameId={id} />}
        {akropolis && (
          <Results playerIds={game.playerIds} inputs={akropolis.inputs} results={akropolis.results} />
        )}
        {bere && (
          <>
            <BereResults results={bere.results} limit={bere.limit} />
            <RoundTable title={t('Rounds')} playerIds={bere.playerIds} rounds={bere.rounds} />
          </>
        )}
        {hot && <HotResults mode={hot.mode} races={hot.races} results={hot.results} />}
        {gaudi && <GaudiResults {...gaudi} />}
        {rivers && <RiversResults {...rivers} />}
        {points && (
          <>
            <PointsResults results={sideResults(points)} best={points.best} rounds={points.rounds} parts={points.parts} />
            <RoundTable
              title={points.parts ? t('Parts') : t('Rounds')}
              playerIds={sidesOf(points)}
              rounds={points.rounds}
              parts={points.parts}
            />
          </>
        )}
        {winner && (
          <Winner
            winnerIds={winningSides(winner)}
            detail={teams ? t('Teams: {names}', { names: joinNames(teams.map((_, index) => teamName(teams, index))) }) : t('Players: {names}', { names: joinNames(winner.playerIds.map(nameOf)) })}
          />
        )}
        {akropolis?.notes && (
          <section className="slab p-3">
            <h2>{t('Notes')}</h2>
            <p className="whitespace-pre-wrap">{akropolis.notes}</p>
          </section>
        )}
        <div className="grid gap-2 sm:grid-cols-2">
          <button className="btn btn-primary" onClick={() => rematch(game)}>{t('Rematch')}</button>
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
            {winner ? t('Edit game') : t('Edit scores')}
          </a>
          <a className="btn" href="#/">{t('Home')}</a>
          <button className="btn btn-danger sm:col-span-2" onClick={remove}>{t('Delete game')}</button>
        </div>
      </div>
    </TeamScope>
  )
}

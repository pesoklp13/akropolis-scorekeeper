import { useState } from 'react'
import { Avatar } from '../components/Avatar'
import { GameList } from '../components/GameList'
import { Icon } from '../components/icons'
import { Members } from '../components/Members'
import { TitleField } from '../components/PointsRulesField'
import { Winner } from '../components/Results'
import { ShareButton } from '../components/ShareButton'
import { formatDate, joinNames, shareSetText } from '../domain/format'
import { isPointsGame } from '../domain/kinds'
import { rulesOf } from '../domain/points'
import { gamesInSet, setName, setSides } from '../domain/sets'
import { teamsOf, winningSides } from '../domain/teams'
import { useApp } from '../state/context'
import { navigate } from '../state/router'
import { lookupWithTeams, shareNamer, sideNamer, TeamScope } from '../state/TeamScope'
import { useStartPoints, useStartWinner } from '../state/useStartGame'
import { Footer } from './GameScreen'
import { NotFound } from './NotFound'
import { t } from '../i18n'

/** The standings and games of a set, and the way to its next game. */
export function SetScreen({ id }: { id?: string }) {
  const { data, dispatch, playerById, confirm, notify } = useApp()
  const startPoints = useStartPoints()
  const startWinner = useStartWinner()
  const [renaming, setRenaming] = useState(false)
  const set = data.sets.find((s) => s.id === id)
  if (!set) return <NotFound title={t('Set not found')} back="/history" label={t('Game history')} />

  const games = gamesInSet(data, set.id)
  const { standings, teams } = setSides(set, games)
  const winnerIds = standings.filter((s) => s.rank === 1).map((s) => s.playerId)
  const last = games.at(-1)
  const number = games.length + 1
  const playing =
    data.pointsDraft?.setId === set.id ? '/points' : data.winnerDraft?.setId === set.id ? '/winner' : null
  const update = (patch: { title?: string; completedAt?: string | null }) =>
    dispatch({ type: 'updateSet', id: set.id, patch, now: new Date().toISOString() })
  const lookup = lookupWithTeams(playerById, teams)

  const chooseGame = () => navigate(`/new/set/${set.id}`)
  const playNext = () => {
    // The next game repeats the last one, unless someone in it was removed since.
    if (!last || last.playerIds.some((playerId) => playerById(playerId).archived)) return chooseGame()
    if (isPointsGame(last)) return startPoints(last, rulesOf(last), { id: set.id })
    return startWinner(last, last.title, { id: set.id })
  }
  const remove = async () => {
    const yes = await confirm({
      title: t('Delete this set?'),
      body: games.length > 0 ? t('Its games stay in the history as single games.') : t('It has no games yet.'),
      action: t('Delete set'),
      danger: true,
    })
    if (!yes) return
    navigate('/', { replace: true })
    dispatch({ type: 'deleteSet', id: set.id, now: new Date().toISOString() })
    notify(t('Set deleted'))
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <header className="cat-set flex items-center gap-3 rounded-md bg-(--cat) p-3 text-(--on-cat)">
        <Icon name="set" className="size-10" />
        <div className="min-w-0 flex-1">
          <h1 className="leading-none">{setName(set)}</h1>
          <p className="mt-1 leading-snug">
            {set.completedAt
              ? t('Finished {date}, {n:game}.', { date: formatDate(set.completedAt), n: games.length })
              : t('{n:game} so far.', { n: games.length })}
          </p>
        </div>
        <button
          className="min-h-11 px-1 text-sm font-semibold underline underline-offset-4"
          aria-label={renaming ? t('Done renaming the set') : t('Rename the set')}
          aria-expanded={renaming}
          onClick={() => setRenaming(!renaming)}
        >
          {renaming ? t('Done') : t('Rename')}
        </button>
      </header>
      {renaming && (
        <div className="slab p-3">
          <TitleField
            label={t('Name of the set')}
            example={t('Friday night')}
            value={set.title}
            onChange={(title) => update({ title })}
          />
        </div>
      )}
      <TeamScope teams={teams}>
        {set.completedAt && games.length > 0 && (
          <Winner winnerIds={winnerIds} detail={winnerIds.length > 1 ? t('{n:game} won each.', { n: standings[0].wins }) : t('{n:game} won.', { n: standings[0].wins })} />
        )}
        <section>
          <h2 className="mb-2">{t('Games won')}</h2>
          <ol className="slab divide-y divide-line" aria-label={t('Standings')}>
            {standings.map(({ playerId, wins, rank }) => {
              const player = lookup(playerId)
              return (
                <li key={playerId} className="flex items-center gap-3 px-4 py-2">
                  <span className="num w-7 shrink-0 text-2xl whitespace-nowrap">{games.length > 0 ? rank : ''}</span>
                  <Avatar player={player} />
                  <span className="min-w-0 flex-1 text-lg leading-snug font-semibold">
                    {player.name}
                    <Members id={playerId} />
                  </span>
                  <span className="num text-3xl">{wins}</span>
                </li>
              )
            })}
          </ol>
        </section>
      </TeamScope>
      {games.length > 0 && (
        <section>
          <h2 className="mb-2">{t('Games')}</h2>
          <GameList games={games} />
        </section>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        {!set.completedAt && !playing && last && (
          <button className="btn" onClick={chooseGame}>{t('Play a different game')}</button>
        )}
        {games.length > 0 && <ShareButton text={shareSetText(set, standings, games, shareNamer(playerById, teams), (game) =>
                joinNames(winningSides(game).map(sideNamer(playerById, teamsOf(game)))),
              )} />}
        {set.completedAt && (
          <button className="btn" onClick={() => update({ completedAt: null })}>{t('Add more games')}</button>
        )}
        <button className="btn btn-danger" onClick={remove}>{t('Delete set')}</button>
      </div>
      <Footer>
        {set.completedAt ? (
          <a className="btn btn-primary flex-1" href="#/">{t('Home')}</a>
        ) : (
          <>
            <button
              className="btn flex-1"
              disabled={games.length === 0 || playing !== null}
              onClick={() => {
                update({ completedAt: new Date().toISOString() })
                window.scrollTo(0, 0)
              }}
            >{t('Finish set')}</button>
            <button className="btn btn-primary flex-1" onClick={(event) => {
                // The second tap of a double tap on "Save game" lands here.
                if (event.detail > 1) return
                if (playing) navigate(playing)
                else void playNext()
              }}>
              {playing ? t('Resume game {number}', { number }) : t('Play game {number}', { number })}
            </button>
          </>
        )}
      </Footer>
    </div>
  )
}

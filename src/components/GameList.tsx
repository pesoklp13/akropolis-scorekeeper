import { formatDate, joinNames, plural } from '../domain/format'
import { formatTotal, gameName, kindOf } from '../domain/kinds'
import { gamesInSet, setName, setSides, type Standing } from '../domain/sets'
import type { GameSet, ScoredGame } from '../domain/types'
import { sideResults, teamsOf, winningSides } from '../domain/teams'
import { useApp } from '../state/context'
import { sideNamer } from '../state/TeamScope'
import { t } from '../i18n'

const KIND_COLORS = { akropolis: 'text-ink-soft', bere: 'text-bere', hot: 'text-hot', gaudi: 'text-gaudi', rivers: 'text-rivers', points: 'text-points', winner: 'text-winner' }

/** Sets and their results. The newest comes first. */
export function SetList({ sets }: { sets: GameSet[] }) {
  const { data, playerById } = useApp()
  const dated = sets.map((set) => ({ set, date: set.completedAt ?? set.startedAt }))
  return (
    <ul className="slab divide-y divide-line" aria-label={t('Sets')}>
      {dated
        .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
        .map(({ set, date }) => {
          const games = gamesInSet(data, set.id)
          const { standings, teams } = setSides(set, games)
          const nameOf = sideNamer(playerById, teams)
          const names = (list: Standing[]) => joinNames(list.map((s) => nameOf(s.playerId)))
          return (
            <li key={set.id}>
              <a href={`#/set/${set.id}`} className="block px-4 py-3">
                <span className="flex justify-between gap-3">
                  <span className="font-semibold">{setName(set)}</span>
                  <time dateTime={date} className="shrink-0 text-sm text-ink-soft">
                    {formatDate(date)}
                  </time>
                </span>
                <span className="mt-0.5 block text-ink-soft">
                  {set.completedAt ? t('{names} won', { names: names(standings.filter((s) => s.rank === 1)) }) : t('In progress')},{' '}
                  {plural(games.length, 'game')}
                </span>
              </a>
            </li>
          )
        })}
    </ul>
  )
}

export function GameList({ games, named = true }: { games: ScoredGame[]; named?: boolean }) {
  const { playerById } = useApp()
  return (
    <ul className="slab divide-y divide-line">
      {games.map((game) => {
        const nameOf = sideNamer(playerById, teamsOf(game))
        return (
          <li key={game.id}>
            <a href={`#/history/${game.id}`} className="block px-4 py-3">
              <span className="flex justify-between gap-3">
                <span className="font-semibold">{t('{names} won', { names: joinNames(winningSides(game).map(nameOf)) })}</span>
                <time dateTime={game.completedAt} className="shrink-0 text-sm text-ink-soft">
                  {formatDate(game.completedAt)}
                </time>
              </span>
              <span className="mt-0.5 block text-ink-soft">
                {sideResults(game).map((r) => `${nameOf(r.playerId)} ${formatTotal(kindOf(game), r.total)}`.trim()).join(', ')}
              </span>
              {named && (
                <span className={`mt-1 flex items-center gap-1.5 text-sm font-semibold ${KIND_COLORS[kindOf(game)]}`}>
                  <span className="h-4.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                  {gameName(game)}
                </span>
              )}
            </a>
          </li>
        )
      })}
    </ul>
  )
}

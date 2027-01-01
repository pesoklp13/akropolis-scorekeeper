import { useState } from 'react'
import { isPointsGame, titleOf } from '../domain/kinds'
import { titleKey } from '../domain/library'
import type { ScoredGame } from '../domain/types'
import { t } from '../i18n'

/** Narrows games on the scorecards for any game down to one name. */
export function useTitleFilter(all: ScoredGame[]) {
  const [chosen, setChosen] = useState<string | null>(null)
  // Spellings that differ only in capitals or accents are the same game.
  const byKey = new Map(all.map((game) => [titleKey(titleOf(game)), titleOf(game)]))
  const titles = [...byKey.values()].sort((a, b) => a.localeCompare(b))
  // The last game with this name can be deleted.
  const value = chosen !== null && titles.includes(chosen) ? chosen : null
  return {
    titles,
    value,
    games: value === null ? all : all.filter((game) => titleKey(titleOf(game)) === titleKey(value)),
    /** Totals of different games say nothing next to each other. */
    comparable: titles.length < 2 || value !== null || !all.some(isPointsGame),
    choose: setChosen,
    reset: () => setChosen(null),
  }
}

export function TitleFilter({ titles, value, choose }: Pick<ReturnType<typeof useTitleFilter>, 'titles' | 'value' | 'choose'>) {
  if (titles.length < 2) return null
  return (
    <label className="block">
      <span className="font-semibold">{t('Name of the game')}</span>
      <select
        className="field mt-1"
        // Positions, because a game without a name has an empty one.
        value={value === null ? 'all' : titles.indexOf(value)}
        onChange={(event) => choose(event.target.value === 'all' ? null : titles[Number(event.target.value)])}
      >
        <option value="all">{t('All')}</option>
        {titles.map((title, index) => (
          <option key={title} value={index}>
            {title || t('Without a name')}
          </option>
        ))}
      </select>
    </label>
  )
}

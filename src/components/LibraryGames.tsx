import type { ReactNode } from 'react'
import { formatDate, joinFewNames } from '../domain/format'
import type { LibraryItem } from '../domain/library'
import { teamsOf, winningSides } from '../domain/teams'
import type { ScoredGame } from '../domain/types'
import { useApp } from '../state/context'
import { gamePath } from '../state/router'
import { sideNamer } from '../state/TeamScope'
import { colorOf, Cover } from './Cover'
import { Icon } from './icons'
import { t } from '../i18n'

const lastPlayed = ({ games }: LibraryItem) =>
  games.length > 0 ? t('Last played {date}', { date: formatDate(games[0].completedAt) }) : t('Not played yet')

function useWinners() {
  const { playerById } = useApp()
  return (game: ScoredGame) => t('{names} won', { names: joinFewNames(winningSides(game).map(sideNamer(playerById, teamsOf(game)))) })
}

/** Adds a game to the favorites or takes it out. */
export function StarButton({ item, className, children }: { item: LibraryItem; className: string; children?: ReactNode }) {
  const { data, dispatch } = useApp()
  const on = data.favorites.includes(item.key)
  return (
    <button
      aria-label={on ? t('Remove {title} from favorites', { title: item.title }) : t('Add {title} to favorites', { title: item.title })}
      aria-pressed={on}
      className={`${className} ${on ? 'text-star' : ''}`}
      onClick={() => dispatch({ type: 'toggleFavorite', key: item.key })}
    >
      <Icon name="star" filled={on} />
      {children}
    </button>
  )
}

/** Games in rows, for long lists. */
export function GameRows({ items, label, columns = false }: { items: LibraryItem[]; label?: string; columns?: boolean }) {
  return (
    <ul aria-label={label} className={columns ? 'md:grid md:grid-cols-2 md:gap-x-6 lg:grid-cols-3' : ''}>
      {items.map((item) => (
        <li key={item.key} className="flex items-center border-t border-line">
          <a href={`#${gamePath(item.key)}`} className="flex min-h-17 min-w-0 flex-1 items-center gap-3 py-2">
            <Cover game={item} className="size-12 rounded-lg" />
            <span className="min-w-0">
              <span className="block leading-snug font-semibold">{item.title}</span>
              <span className="block text-sm text-ink-soft">{lastPlayed(item)}</span>
            </span>
          </a>
          <StarButton item={item} className="grid size-11 shrink-0 place-items-center text-ink-soft" />
        </li>
      ))}
    </ul>
  )
}

/** Games with big pictures, side by side. */
export function GameShelf({ items, label, recent }: { items: LibraryItem[]; label: string; recent: boolean }) {
  const winners = useWinners()
  return (
    <ul
      aria-label={label}
      className="shelf -mx-4 flex gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-3 md:px-0 lg:grid-cols-4"
    >
      {items.map((item) => (
        <li
          key={item.key}
          className="relative w-52 shrink-0 overflow-hidden rounded-2xl text-white md:w-auto"
          style={{ backgroundColor: colorOf(item.key) }}
        >
          <a href={`#${gamePath(item.key)}`} className="block h-full">
            <Cover game={item} className="h-48 w-full" />
            <span className="block px-3.5 pt-3 pb-3.5">
              <span className="block text-lg leading-tight font-semibold">{item.title}</span>
              <span className="mt-0.5 block text-sm">
                {recent ? `${formatDate(item.games[0].completedAt)}, ${winners(item.games[0])}` : lastPlayed(item)}
              </span>
            </span>
          </a>
          <StarButton
            item={item}
            className="absolute top-2 right-2 grid size-11 place-items-center rounded-full bg-[#1d1528] text-[#c7bad6] [--star:#ffd34d]"
          />
        </li>
      ))}
    </ul>
  )
}

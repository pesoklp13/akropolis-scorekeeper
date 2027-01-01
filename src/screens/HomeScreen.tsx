import { useEffect, useState } from 'react'
import { Cover } from '../components/Cover'
import { Icon } from '../components/icons'
import { GameRows, GameShelf } from '../components/LibraryGames'
import { SetProgress } from '../components/SetLink'
import { UnfinishedGames } from '../components/UnfinishedGames'
import { formatDate, joinFewNames } from '../domain/format'
import { byNewest } from '../domain/games'
import { allGames, GAME_NAMES, gameName, kindOf, titleOf } from '../domain/kinds'
import { favoritesOf, letterOf, LETTERS, libraryOf, recentOf, searchLibrary, titleKey, type LibraryItem } from '../domain/library'
import { teamsOf, winningSides } from '../domain/teams'
import type { LibraryTop } from '../domain/types'
import { useApp } from '../state/context'
import { sideNamer } from '../state/TeamScope'
import { forgetPlace } from './AllGamesScreen'
import { choices, t } from '../i18n'

/** A library this small is shown as a list right away. */
const SHORT_LIBRARY = 12

/** The library: every game there is. */
export function HomeScreen() {
  const { data } = useApp()
  const [query, setQuery] = useState('')
  const items = libraryOf(data)
  const searching = query.trim() !== ''
  useEffect(forgetPlace, [])

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_18rem] md:grid-rows-[auto_1fr] md:gap-x-8">
      <div>
        <h1 className="mb-4 pr-14 md:pr-0 md:text-3xl">{t('What are we playing?')}</h1>
        <div className="relative text-[#1d1528]">
          <Icon name="search" className="pointer-events-none absolute top-4 left-4 size-6" />
          <input
            type="search"
            aria-label={t('Search your games')}
            placeholder={t('Search {n:game}', { n: items.length })}
            autoComplete="off"
            enterKeyHint="search"
            maxLength={80}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-14 w-full rounded-2xl border-2 border-transparent bg-white px-13 text-lg placeholder:text-[#5f5170] [&::-webkit-search-cancel-button]:hidden [:root[data-theme=light]_&]:border-field-line"
          />
          {query && (
            <button aria-label={t('Clear search')} className="absolute top-1.5 right-1.5 size-11 text-3xl leading-none" onClick={() => setQuery('')}>
              ×
            </button>
          )}
        </div>
      </div>
      <aside className={`flex-col gap-5 empty:hidden md:col-start-2 md:row-span-2 md:row-start-1 md:flex ${searching ? 'hidden' : 'flex'}`}>
        <UnfinishedGames />
        <SetProgress />
        <LastResults />
      </aside>
      <div className="space-y-6">
        {searching ? <Found items={items} query={query} /> : <Browse items={items} />}
      </div>
    </div>
  )
}

function Found({ items, query }: { items: LibraryItem[]; query: string }) {
  const found = searchLibrary(items, query)
  const title = query.trim()
  return (
    <section className="space-y-3">
      <p aria-live="polite" className="text-ink-soft">{t('{n:game} found', { n: found.length })}</p>
      <GameRows items={found} label={t('Games found')} />
      {!found.some((item) => item.key === titleKey(title)) && (
        <a
          href={`#/add/${encodeURIComponent(title)}`}
          className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-field-line px-3 text-center font-semibold"
        >
          <Icon name="plus" className="size-5" />
          <span className="min-w-0">{t('Add “{title}” as a new game', { title })}</span>
        </a>
      )}
    </section>
  )
}

function Browse({ items }: { items: LibraryItem[] }) {
  const short = items.length <= SHORT_LIBRARY
  return (
    <>
      <Top items={items} />
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2>{t('All {n:game}', { n: items.length })}</h2>
          {short ? (
            <a href="#/add" className="link">{t('Add games')}</a>
          ) : (
            <a href="#/games" className="link text-ink-soft">{t('See the list')}</a>
          )}
        </div>
        {short ? <GameRows items={items} label={t('All games')} /> : <Letters items={items} />}
      </section>
      <section className="space-y-2">
        <h2>{t('Just keep score')}</h2>
        <p className="text-ink-soft">{t('For any game, without adding it to the library.')}</p>
        <div className="grid grid-cols-2 gap-2">
          <a href="#/new/points" className="btn">{t('Count points')}</a>
          <a href="#/new/winner" className="btn">{t('Mark the winner')}</a>
        </div>
      </section>
    </>
  )
}

/** Leads into the long list. */
function Letters({ items }: { items: LibraryItem[] }) {
  const used = new Set(items.map((item) => letterOf(item.title)))
  const tile = 'flex h-11 items-center justify-center rounded-xl font-semibold'
  return (
    <div className="grid grid-cols-7 gap-1.5">
      {LETTERS.map((letter) =>
        used.has(letter) ? (
          <a
            key={letter}
            href={`#/games/${letter}`}
            aria-label={letter === LETTERS[0] ? t('Games starting with a number') : t('Games starting with {letter}', { letter })}
            className={`${tile} bg-slab ${letter.length > 1 ? 'text-sm' : ''}`}
          >
            {letter}
          </a>
        ) : (
          <span key={letter} aria-hidden="true" className={`${tile} text-ink-soft opacity-45 ${letter.length > 1 ? 'text-sm' : ''}`}>
            {letter}
          </span>
        ),
      )}
      <a href="#/add" aria-label={t('Add games')} className={`${tile} bg-action text-on-action`}>
        <Icon name="plus" className="size-5.5" />
      </a>
    </div>
  )
}

const TABS = choices([
  ['favorites', 'Favorites'],
  ['recent', 'Recent'],
])

/** Favorites and recent games. Settings decide which of them are here. */
function Top({ items }: { items: LibraryItem[] }) {
  const { data } = useApp()
  const { show, first, count } = data.preferences.top
  const lists = { favorites: favoritesOf(items, data.favorites), recent: recentOf(items) }
  const [chosen, setChosen] = useState<LibraryTop['first'] | null>(null)
  // Nothing to choose from yet.
  if (lists.favorites.length === 0 && lists.recent.length === 0) return null
  const other = first === 'favorites' ? 'recent' : 'favorites'
  const tab = show === 'both' ? (chosen ?? (lists[first].length > 0 ? first : other)) : show
  const shown = lists[tab].slice(0, count)
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        {show === 'both' ? (
          TABS.map(([value, label]) => (
            <button
              key={value}
              aria-pressed={tab === value}
              className={`min-h-11 rounded-full px-4 font-semibold ${tab === value ? 'bg-action text-on-action' : 'bg-slab'}`}
              onClick={() => setChosen(value)}
            >
              {label}
            </button>
          ))
        ) : (
          <h2>{tab === 'favorites' ? t('Favorites') : t('Recent')}</h2>
        )}
        <a href="#/settings/top" aria-label={t('Change what the top shows')} className="link ml-auto text-ink-soft">{t('Change')}</a>
      </div>
      {shown.length > 0 ? (
        <GameShelf key={tab} items={shown} recent={tab === 'recent'} label={tab === 'favorites' ? t('Favorites') : t('Recent games')} />
      ) : (
        <p className="slab p-4 text-ink-soft">
          {tab === 'favorites' ? t('No favorites yet. Find a game and tap its star.') : t('Games you finish appear here.')}
        </p>
      )}
    </section>
  )
}

/** Only where there is room for it. Phones have the recent games. */
function LastResults() {
  const { data, playerById } = useApp()
  const games = allGames(data).sort(byNewest).slice(0, 5)
  if (games.length === 0) return null
  return (
    <section className="hidden md:block">
      <h2 className="mb-2">{t('Last results')}</h2>
      <ul aria-label={t('Last results')}>
        {games.map((game) => (
          <li key={game.id} className="border-t border-line">
            <a href={`#/history/${game.id}`} className="flex items-center gap-3 py-2">
              <Cover game={{ key: titleKey(titleOf(game)) || kindOf(game), title: gameName(game) || GAME_NAMES[kindOf(game)] }} className="size-12 rounded-lg" />
              <span className="min-w-0">
                <span className="block leading-snug font-semibold">{gameName(game)}</span>
                <span className="block text-sm text-ink-soft">{t('{names} won, {date}', { names: joinFewNames(winningSides(game).map(sideNamer(playerById, teamsOf(game)))), date: formatDate(game.completedAt) })}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

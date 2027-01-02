import { useRef, type MouseEvent } from 'react'
import { Icon, type IconName } from './components/icons'
import { StorageNotice } from './components/StorageNotice'
import { UpdatePrompt } from './components/UpdatePrompt'
import { unfinishedGames } from './domain/drafts'
import { findItem, type LibraryData } from './domain/library'
import { AddGamesScreen } from './screens/AddGamesScreen'
import { AllGamesScreen } from './screens/AllGamesScreen'
import { BereScreen } from './screens/BereScreen'
import { EditGameScreen } from './screens/EditGameScreen'
import { GameDetailScreen } from './screens/GameDetailScreen'
import { GamePage } from './screens/GamePage'
import { GameScreen } from './screens/GameScreen'
import { GaudiScreen } from './screens/GaudiScreen'
import { RiversScreen } from './screens/RiversScreen'
import { HistoryScreen } from './screens/HistoryScreen'
import { HomeScreen } from './screens/HomeScreen'
import { HotScreen } from './screens/HotScreen'
import { AboutScreen, LegalLinks, PrivacyScreen, TermsScreen } from './screens/LegalScreens'
import { NewGameScreen } from './screens/NewGameScreen'
import { PlayersScreen } from './screens/PlayersScreen'
import { PlayerStatsScreen } from './screens/PlayerStatsScreen'
import { PointsScreen } from './screens/PointsScreen'
import { SetScreen } from './screens/SetScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { StatsScreen } from './screens/StatsScreen'
import { TopScreen } from './screens/TopScreen'
import { WinnerScreen } from './screens/WinnerScreen'
import { useApp } from './state/context'
import { decodePart, gamePath, navigate, usePath } from './state/router'
import { useDiscard } from './state/useDiscard'
import { useScrollToTop } from './state/useScrollToTop'
import { t, type Key } from './i18n'

const TABS: { path: string; label: Key; icon: IconName; sections: string[] }[] = [
  { path: '/', label: 'Games', icon: 'games', sections: ['', 'games', 'g', 'new', 'add'] },
  { path: '/history', label: 'History', icon: 'history', sections: ['history'] },
  { path: '/stats', label: 'Statistics', icon: 'stats', sections: ['stats'] },
  { path: '/players', label: 'Players', icon: 'players', sections: ['players'] },
]

/** Scoring gets the whole screen. */
const SCORING = { game: 'akropolis', bere: 'bere', hot: 'hot', gaudi: 'gaudi', rivers: 'rivers', points: 'points', winner: 'winner' } as const
const LEGAL = ['settings', 'privacy', 'terms', 'about']

function Screen({ path }: { path: string }) {
  const [section, id, action] = path.split('/').slice(1)
  switch (section) {
    case 'games':
      return <AllGamesScreen letter={id} />
    case 'g':
      return <GamePage key={id} id={decodePart(id)} />
    case 'add':
      return <AddGamesScreen title={decodePart(id)} />
    case 'new':
      return id === 'set' ? <NewGameScreen key={path} setId={action} /> : <NewGameScreen key={path} gameKey={decodePart(id)} />
    case 'game':
      return <GameScreen overview={id === 'overview'} />
    case 'bere':
      return <BereScreen view={id} round={action} />
    case 'hot':
      return <HotScreen view={id} />
    case 'gaudi':
      return <GaudiScreen view={id} />
    case 'rivers':
      return <RiversScreen view={id} />
    case 'points':
      return <PointsScreen view={id} round={action} />
    case 'set':
      return <SetScreen key={id} id={id} />
    case 'winner':
      return <WinnerScreen />
    case 'players':
      return <PlayersScreen />
    case 'history':
      if (id && action === 'edit') return <EditGameScreen key={id} id={id} />
      return id ? <GameDetailScreen id={id} /> : <HistoryScreen />
    case 'stats':
      if (id === 'game') return <StatsScreen game={decodePart(action)} />
      return id ? <PlayerStatsScreen key={path} id={id} game={decodePart(action)} /> : <StatsScreen />
    case 'settings':
      return id === 'top' ? <TopScreen /> : <SettingsScreen signInProblem={id === 'sign-in' ? action : undefined} />
    case 'privacy':
      return <PrivacyScreen />
    case 'terms':
      return <TermsScreen />
    case 'about':
      return <AboutScreen />
    default:
      return <HomeScreen />
  }
}

/** Where the arrow at the top leads. Nowhere from a tab. */
function parentOf(path: string, data: LibraryData): { path: string; label: string } | null {
  const [section, id, action] = path.split('/').slice(1)
  const games = { path: '/', label: t('Games') }
  switch (section) {
    case 'games':
    case 'g':
    case 'add':
    case 'set':
    case 'settings':
      return section === 'settings' && id === 'top' ? { path: '/settings', label: t('Settings') } : games
    case 'new': {
      const item = id && id !== 'set' ? findItem(data, decodePart(id)) : undefined
      return item ? { path: gamePath(item.key), label: item.title } : games
    }
    case 'history':
      if (action) return { path: `/history/${id}`, label: t('Result') }
      return id ? { path: '/history', label: t('History') } : null
    case 'stats':
      return id && id !== 'game' ? { path: '/stats', label: t('Statistics') } : null
    case 'privacy':
    case 'terms':
    case 'about':
      return { path: '/settings', label: t('Settings') }
    default:
      return section in SCORING ? games : null
  }
}

/** A double tap on a button that leads to another page must not also press what appears under the finger. */
function useIgnoreSecondTap(path: string): (event: MouseEvent) => void {
  const tapped = useRef(path)
  return (event) => {
    const changed = tapped.current !== path
    tapped.current = path
    // Browsers count taps that quickly follow each other in the same place.
    if (event.detail < 2 || !changed) return
    event.preventDefault()
    event.stopPropagation()
  }
}

export function App() {
  const path = usePath()
  const { data } = useApp()
  const discard = useDiscard()
  const section = path.split('/')[1]
  // Its own button is at the bottom of the screen.
  const choosing = section === 'new'
  const scoring = section in SCORING ? SCORING[section as keyof typeof SCORING] : null
  const focused = scoring !== null || section === 'set' || path.endsWith('/edit')
  const parent = parentOf(path, data)
  const draft = scoring && unfinishedGames(data).find((game) => game.kind === scoring)
  const home = !TABS.slice(1).some((tab) => tab.sections.includes(section)) && !parent

  useScrollToTop(path)
  const ignoreSecondTap = useIgnoreSecondTap(path)

  const settings = (className: string) => (
    <a href="#/settings" aria-label={t('Settings')} className={`size-11 items-center justify-center rounded-full ${className}`}>
      <Icon name="settings" />
    </a>
  )
  return (
    <div onClickCapture={ignoreSecondTap} className={`pt-[env(safe-area-inset-top)] ${focused || choosing ? '' : 'pb-28 md:pb-8'}`}>
      {!focused && (
        <header className="mx-auto hidden max-w-5xl items-center gap-2 px-4 pt-3 pb-2 md:flex">
          <a href="#/" className="mr-auto flex min-h-12 items-center text-lg font-bold" aria-label={t('Game Scorecards, home')}>
            Game Scorecards
          </a>
          <Tabs section={section} className="flex gap-1" wide />
          {settings('flex')}
        </header>
      )}
      <StorageNotice />
      <UpdatePrompt />
      <div className="relative mx-auto max-w-5xl px-4">
        {parent ? (
          <div className="-ml-2 flex items-center justify-between gap-3 pt-1">
            <a href={`#${parent.path}`} aria-label={t('Back to {label}', { label: parent.label })} className="flex min-h-12 min-w-0 items-center gap-1 pr-3 font-semibold">
              <Icon name="back" className="size-5.5" />
              <span className="truncate">{parent.label}</span>
            </a>
            {draft && (
              <button
                className="link shrink-0 text-danger"
                onClick={() => void discard(draft, () => navigate(draft.setId ? `/set/${draft.setId}` : '/', { replace: true }))}
              >{t('Discard game')}</button>
            )}
          </div>
        ) : (
          <div className="h-4" />
        )}
        {home && settings('absolute top-2.5 right-2 flex md:hidden')}
        <main>
          <Screen path={path} />
        </main>
        {(home || LEGAL.includes(section)) && <LegalLinks />}
      </div>
      {!focused && !choosing && (
        <Tabs
          section={section}
          className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-marble px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
        />
      )}
    </div>
  )
}

function Tabs({ section, className, wide = false }: { section: string; className: string; wide?: boolean }) {
  return (
    <nav aria-label={t('Main')} className={className}>
      {TABS.map((tab) => {
        const active = tab.sections.includes(section)
        return wide ? (
          <a
            key={tab.path}
            href={`#${tab.path}`}
            aria-current={active ? 'page' : undefined}
            className={`flex min-h-12 items-center rounded-full px-4 font-semibold ${active ? 'bg-active' : ''}`}
          >
            {t(tab.label)}
          </a>
        ) : (
          <a
            key={tab.path}
            href={`#${tab.path}`}
            aria-current={active ? 'page' : undefined}
            className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs ${active ? 'font-bold' : 'text-ink-soft'}`}
          >
            <span className={`grid h-8 w-16 place-items-center rounded-full ${active ? 'bg-active' : ''}`}>
              <Icon name={tab.icon} className="size-5.5" />
            </span>
            {t(tab.label)}
          </a>
        )
      })}
    </nav>
  )
}

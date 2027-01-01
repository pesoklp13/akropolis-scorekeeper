import { Icon, type IconName } from './components/icons'
import { StorageNotice } from './components/StorageNotice'
import { UpdatePrompt } from './components/UpdatePrompt'
import { BereScreen } from './screens/BereScreen'
import { EditGameScreen } from './screens/EditGameScreen'
import { GameDetailScreen } from './screens/GameDetailScreen'
import { GameScreen } from './screens/GameScreen'
import { GaudiScreen } from './screens/GaudiScreen'
import { RiversScreen } from './screens/RiversScreen'
import { HistoryScreen } from './screens/HistoryScreen'
import { HomeScreen } from './screens/HomeScreen'
import { HotScreen } from './screens/HotScreen'
import { NewGameScreen } from './screens/NewGameScreen'
import { PlayersScreen } from './screens/PlayersScreen'
import { PlayerStatsScreen } from './screens/PlayerStatsScreen'
import { PointsScreen } from './screens/PointsScreen'
import { SetScreen } from './screens/SetScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { StatsScreen } from './screens/StatsScreen'
import { WinnerScreen } from './screens/WinnerScreen'
import { usePath } from './state/router'
import { useScrollToTop } from './state/useScrollToTop'

const TABS: { path: string; label: string; icon: IconName }[] = [
  { path: '/new', label: 'New Game', icon: 'new' },
  { path: '/players', label: 'Players', icon: 'players' },
  { path: '/history', label: 'History', icon: 'history' },
  { path: '/stats', label: 'Statistics', icon: 'stats' },
  { path: '/settings', label: 'Settings', icon: 'settings' },
]

function Screen({ path }: { path: string }) {
  const [section, id, action] = path.split('/').slice(1)
  switch (section) {
    case 'new':
      return <NewGameScreen key={path} setId={id === 'set' ? action : undefined} />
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
      if (id === 'game') return <StatsScreen game={action} />
      return id ? <PlayerStatsScreen key={path} id={id} game={action} /> : <StatsScreen />
    case 'settings':
      return <SettingsScreen />
    default:
      return <HomeScreen />
  }
}

export function App() {
  const path = usePath()
  // Scoring gets the whole screen; the header still leads home.
  const focused = /^\/(game|bere|hot|gaudi|rivers|points|winner|set)(\/|$)|\/edit$/.test(path)

  useScrollToTop(path)

  return (
    <div className={focused ? '' : 'pb-24 md:pb-8'}>
      <header className="bg-[#1c2a38] pt-[env(safe-area-inset-top)] text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4">
          <a href="#/" className="flex min-h-12 items-center gap-2 font-display text-xl font-bold [word-spacing:-0.12em]" aria-label="Game Scorecards, home">
            <Icon name="home" /> Game Scorecards
          </a>
          {!focused && <Tabs path={path} className="hidden md:flex" />}
        </div>
      </header>
      <StorageNotice />
      <UpdatePrompt />
      <main className="mx-auto max-w-5xl px-4 pt-4">
        <Screen path={path} />
      </main>
      {!focused && (
        <Tabs
          path={path}
          className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-slab pb-[env(safe-area-inset-bottom)] md:hidden"
        />
      )}
    </div>
  )
}

function Tabs({ path, className }: { path: string; className: string }) {
  return (
    <nav aria-label="Main" className={className}>
      {TABS.map((tab) => {
        const active = path.startsWith(tab.path)
        return (
          <a
            key={tab.path}
            href={`#${tab.path}`}
            aria-current={active ? 'page' : undefined}
            className={`flex min-h-14 flex-1 flex-col items-center justify-center border-t-4 text-xs md:min-h-12 md:flex-none md:border-t-0 md:border-b-4 md:px-4 md:text-base ${
              active ? 'border-current font-bold' : 'border-transparent'
            }`}
          >
            <Icon name={tab.icon} className="size-6 md:hidden" />
            {tab.label}
          </a>
        )
      })}
    </nav>
  )
}

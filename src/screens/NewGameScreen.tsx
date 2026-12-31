import { useState } from 'react'
import { Icon, type IconName } from '../components/icons'
import { LimitField } from '../components/LimitField'
import { PlayerPicker } from '../components/PlayerPicker'
import { joinFewNames } from '../domain/format'
import { defaultMode } from '../domain/hot'
import { GAME_NAMES, lastPlayersOf, MOST_PLAYERS } from '../domain/kinds'
import {
  DEFAULT_BERE_LIMIT,
  MAX_TICKET_PLAYERS,
  MIN_PLAYERS,
  type GameKind,
  type HotMode,
} from '../domain/types'
import { useApp } from '../state/context'
import { useStartBere, useStartGame, useStartHot } from '../state/useStartGame'

const GAMES: { kind: GameKind; icon: IconName }[] = [
  { kind: 'akropolis', icon: 'temples' },
  { kind: 'bere', icon: 'bere' },
  { kind: 'hot', icon: 'hot' },
]

const MODES: { mode: HotMode; label: string; hint: string }[] = [
  { mode: 'tickets', label: 'Tickets', hint: `Real tickets, ${MIN_PLAYERS} to ${MAX_TICKET_PLAYERS} players` },
  { mode: 'pots', label: 'Shared pots', hint: 'No tickets, any number' },
]

export function NewGameScreen() {
  const { data, playerById } = useApp()
  const startGame = useStartGame()
  const startBere = useStartBere()
  const startHot = useStartHot()
  const [game, setGame] = useState(data.preferences.lastGame)
  const [chosen, setSelected] = useState<string[]>([])
  // Someone can be removed after they were chosen.
  const selected = chosen.filter((id) => !playerById(id).archived)
  const [limit, setLimit] = useState(DEFAULT_BERE_LIMIT)

  const [chosenMode, setMode] = useState<HotMode>('tickets')

  const max = MOST_PLAYERS[game]
  const last = lastPlayersOf(data.preferences, game).filter((id) => !playerById(id).archived)
  const inProgress = {
    akropolis: data.draft && '#/game',
    bere: data.bereDraft && '#/bere',
    hot: data.hotDraft && '#/hot',
  }[game]
  // There are not enough tickets for a bigger group.
  const tooMany = selected.length > MAX_TICKET_PLAYERS
  const mode = tooMany ? defaultMode(selected.length) : chosenMode
  const enough = selected.length >= MIN_PLAYERS
  const label = game === 'akropolis' ? `Score ${selected.length} players` : 'Start game'
  const start = () => {
    if (game === 'bere') return startBere(selected, limit)
    if (game === 'hot') return startHot(selected, mode)
    return startGame(selected)
  }

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <section>
        <h1 className="mb-2">What are you playing?</h1>
        <div className="grid grid-cols-3 gap-2">
          {GAMES.map(({ kind, icon }) => (
            <button
              key={kind}
              aria-pressed={game === kind}
              className={`btn min-h-19 flex-col gap-1 px-1 leading-tight ${game === kind ? 'border-2 border-ink' : ''}`}
              onClick={() => {
                setGame(kind)
                setSelected(selected.slice(0, MOST_PLAYERS[kind]))
              }}
            >
              <Icon name={icon} className="size-7" />
              {GAME_NAMES[kind]}
            </button>
          ))}
        </div>
      </section>
      {inProgress && (
        <a href={inProgress} className="btn w-full">
          Resume the game in progress
        </a>
      )}
      <section>
        <h2>Who is playing?</h2>
        <p className="mb-2 text-ink-soft">
          Choose {MIN_PLAYERS} to {max} players.{selected.length > 0 && ` ${selected.length} chosen.`}
        </p>
        {last.length >= MIN_PLAYERS && selected.length === 0 && (
          <button className="btn mb-2 w-full" onClick={() => setSelected(last)}>
            Same as last time: {joinFewNames(last.map((id) => playerById(id).name))}
          </button>
        )}
        <PlayerPicker selected={selected} onChange={setSelected} max={max} removable />
      </section>
      {game === 'hot' && (
        <section>
          <h2 className="mb-2">How do you bet?</h2>
          <div className="grid grid-cols-2 gap-2">
            {MODES.map((m) => (
              <button
                key={m.mode}
                aria-pressed={mode === m.mode}
                disabled={m.mode === 'tickets' && tooMany}
                className={`btn flex-col items-start justify-start gap-0 px-3 py-2 text-left ${mode === m.mode ? 'border-2 border-ink' : ''}`}
                onClick={() => setMode(m.mode)}
              >
                {m.label}
                <span className="text-sm font-normal text-ink-soft">{m.hint}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {game === 'bere' && (
        <section>
          <h2>When does it end?</h2>
          <p className="mb-2 text-ink-soft">When someone reaches this many points.</p>
          <LimitField value={limit} onChange={setLimit} />
        </section>
      )}
      <button
        className="btn btn-primary min-h-14 w-full text-lg"
        disabled={!enough}
        onClick={start}
      >
        {enough ? label : `Select ${MIN_PLAYERS - selected.length} more`}
      </button>
    </div>
  )
}

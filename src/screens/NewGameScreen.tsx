import { useState } from 'react'
import { Icon, type IconName } from '../components/icons'
import { LimitField } from '../components/LimitField'
import { PlayerPicker } from '../components/PlayerPicker'
import { GAME_NAMES } from '../domain/bere'
import { joinNames } from '../domain/format'
import {
  DEFAULT_BERE_LIMIT,
  MAX_BERE_PLAYERS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  type GameKind,
} from '../domain/types'
import { useApp } from '../state/context'
import { useStartBere, useStartGame } from '../state/useStartGame'

const GAMES: { kind: GameKind; icon: IconName }[] = [
  { kind: 'akropolis', icon: 'temples' },
  { kind: 'bere', icon: 'bere' },
]

export function NewGameScreen() {
  const { data, playerById } = useApp()
  const startGame = useStartGame()
  const startBere = useStartBere()
  const [game, setGame] = useState(data.preferences.lastGame)
  const [chosen, setSelected] = useState<string[]>([])
  // Someone can be removed after they were chosen.
  const selected = chosen.filter((id) => !playerById(id).archived)
  const [limit, setLimit] = useState(DEFAULT_BERE_LIMIT)

  const bere = game === 'bere'
  const max = bere ? MAX_BERE_PLAYERS : MAX_PLAYERS
  const { lastPlayerIds, lastBerePlayerIds } = data.preferences
  const last = (bere ? lastBerePlayerIds : lastPlayerIds).filter((id) => !playerById(id).archived)
  const enough = selected.length >= MIN_PLAYERS
  const start = bere ? 'Start game' : `Score ${selected.length} players`

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <section>
        <h1 className="mb-2">What are you playing?</h1>
        <div className="grid grid-cols-2 gap-2">
          {GAMES.map(({ kind, icon }) => (
            <button
              key={kind}
              aria-pressed={game === kind}
              className={`btn min-h-16 justify-start text-lg ${game === kind ? 'border-2 border-ink' : ''}`}
              onClick={() => {
                setGame(kind)
                if (kind === 'akropolis') setSelected(selected.slice(0, MAX_PLAYERS))
              }}
            >
              <Icon name={icon} className="size-8" />
              {GAME_NAMES[kind]}
            </button>
          ))}
        </div>
      </section>
      {(bere ? data.bereDraft : data.draft) && (
        <a href={bere ? '#/bere' : '#/game'} className="btn w-full">
          Resume the game in progress
        </a>
      )}
      <section>
        <h2>Who is playing?</h2>
        <p className="mb-2 text-ink-soft">
          Choose {MIN_PLAYERS} to {max} players.
        </p>
        {last.length >= MIN_PLAYERS && selected.length === 0 && (
          <button className="btn mb-2 w-full" onClick={() => setSelected(last)}>
            Same as last time: {joinNames(last.map((id) => playerById(id).name))}
          </button>
        )}
        <PlayerPicker selected={selected} onChange={setSelected} max={max} removable />
      </section>
      {bere && (
        <section>
          <h2>When does it end?</h2>
          <p className="mb-2 text-ink-soft">When someone reaches this many points.</p>
          <LimitField value={limit} onChange={setLimit} />
        </section>
      )}
      <button
        className="btn btn-primary min-h-14 w-full text-lg"
        disabled={!enough}
        onClick={() => (bere ? startBere(selected, limit) : startGame(selected))}
      >
        {enough ? start : `Select ${MIN_PLAYERS - selected.length} more`}
      </button>
    </div>
  )
}

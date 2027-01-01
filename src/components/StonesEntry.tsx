import type { Entry, Player } from '../domain/types'
import { Avatar } from './Avatar'
import { NumberField } from './NumberField'

interface Props {
  player: Player
  stones: Entry
  onChange: (stones: Entry) => void
}

export function StonesEntry({ player, stones, onChange }: Props) {
  return (
    <section className="slab cat-stones border-l-8 border-l-(--cat) flex items-center gap-3 p-3" aria-label={player.name}>
      <Avatar player={player} />
      <h2 className="min-w-0 flex-1 font-sans text-lg">{player.name}</h2>
      <div className="w-40">
        <NumberField stepper label={`${player.name} stones`} value={stones} onChange={onChange} />
      </div>
    </section>
  )
}

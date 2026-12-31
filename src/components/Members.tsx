import { joinNames } from '../domain/format'
import { useApp } from '../state/context'

/** Who is in a team. Nothing for a player. */
export function Members({ id }: { id: string }) {
  const { teams, playerById } = useApp()
  const team = teams?.find((t) => t.id === id)
  if (!team) return null
  return (
    <span className="block text-sm leading-snug font-normal opacity-80">
      {joinNames(team.playerIds.map((playerId) => playerById(playerId).name))}
    </span>
  )
}

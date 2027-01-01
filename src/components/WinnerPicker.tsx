import { useApp } from '../state/context'
import { Avatar } from './Avatar'
import { Icon } from './icons'
import { Members } from './Members'
import { t } from '../i18n'

/** Tap whoever won. Several players can share the win. */
export function WinnerPicker({
  playerIds,
  winnerIds,
  onChange,
}: {
  playerIds: string[]
  winnerIds: string[]
  onChange: (winnerIds: string[]) => void
}) {
  const { playerById } = useApp()
  return (
    <ul className="grid gap-2 sm:grid-cols-2" aria-label={t('Winner')}>
      {playerIds.map((id) => {
        const player = playerById(id)
        const won = winnerIds.includes(id)
        return (
          <li key={id}>
            <button
              aria-pressed={won}
              className={`flex min-h-16 w-full items-center gap-3 rounded-md border-2 px-3 text-left text-lg font-semibold ${
                won ? 'cat-winner border-(--cat) bg-(--cat) text-(--on-cat)' : 'border-line bg-slab'
              }`}
              onClick={() => onChange(won ? winnerIds.filter((other) => other !== id) : [...winnerIds, id])}
            >
              <Avatar player={player} />
              <span className="min-w-0 flex-1 leading-snug">
                {player.name}
                <Members id={id} />
              </span>
              {won && <Icon name="winner" className="size-7" />}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

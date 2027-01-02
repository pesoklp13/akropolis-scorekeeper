import { textOn } from '../domain/players'
import type { Player } from '../domain/types'
import { Honeycomb } from './Honeycomb'
import { Icon } from './icons'

/** A player or a group to choose. It fills with its color when it is chosen. */
export function Tile({
  name,
  color,
  people,
  on,
  label,
  editing = false,
  disabled = false,
  onClick,
}: {
  name: string
  color: string
  people: readonly Player[]
  on: boolean
  /** Instead of the name, for screen readers. */
  label?: string
  /** A tap changes it instead of choosing it. */
  editing?: boolean
  disabled?: boolean
  onClick: () => void
}) {
  const badge = editing ? 'edit' : on ? 'check' : null
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={editing ? undefined : on}
      disabled={disabled}
      onClick={onClick}
      className={`flex min-h-17 w-full items-center gap-2.5 rounded-2xl p-2 pr-1.5 text-left text-[0.9375rem] leading-tight font-semibold ${on ? '' : 'bg-tile'}`}
      style={on ? { backgroundColor: color, color: textOn(color) } : undefined}
    >
      <span className="relative shrink-0">
        <Honeycomb people={people} on={on} className="size-12 rounded-xl" />
        {badge && (
          <span className="absolute -right-1.5 -bottom-1.5 grid size-5.5 place-items-center rounded-full bg-white text-[#231731] [&_svg]:stroke-[2.5]">
            <Icon name={badge} className="size-3.5" />
          </span>
        )}
      </span>
      <span className="min-w-0 flex-1">{name}</span>
    </button>
  )
}

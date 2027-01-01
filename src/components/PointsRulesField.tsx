import { MAX_POINTS, MAX_TITLE_LENGTH, type PointsRules } from '../domain/types'
import { Choice } from './Choice'
import { LimitField } from './LimitField'
import { PartsField } from './PartsField'

const DEFAULT_LIMIT = 100
const PRESETS = [50, 100, 500]

const BEST = [
  ['high', 'Highest total'],
  ['low', 'Lowest total'],
] as const

const COUNTING = [
  ['rounds', 'In rounds'],
  ['parts', 'In named parts'],
] as const

const ENDING = [
  ['open', 'When we stop'],
  ['limit', 'At a limit'],
] as const

/** The first of each name, skipping games without one. */
const distinct = (titles: readonly string[]) => [...new Set(titles.filter(Boolean))]

/** The name of a game. Names used before can be tapped instead of typed. */
export function TitleField({
  value,
  onChange,
  onPick = onChange,
  earlier = [],
  label = 'Name of the game',
  example = 'Uno',
}: {
  value: string
  onChange: (title: string) => void
  /** Called instead when an earlier name is tapped. */
  onPick?: (title: string) => void
  /** Newest first. */
  earlier?: string[]
  label?: string
  example?: string
}) {
  const suggestions = distinct(earlier).slice(0, 4)
  return (
    <section>
      <label className="block">
        <span className="font-display text-xl font-bold">{label}</span>
        <input
          type="text"
          className="field mt-1"
          placeholder={`Optional, for example ${example}`}
          autoComplete="off"
          enterKeyHint="done"
          maxLength={MAX_TITLE_LENGTH}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
        />
      </label>
      {suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Played before">
          {suggestions.map((title) => (
            <button
              key={title}
              type="button"
              aria-pressed={value === title}
              className="btn min-h-11 px-3"
              onClick={() => onPick(title)}
            >
              {title}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

export function PointsRulesField({
  rules,
  onChange,
  earlier = [],
  finished = false,
  started = finished ? Infinity : undefined,
  named = false,
}: {
  rules: PointsRules
  onChange: (rules: PointsRules) => void
  /** Rules of earlier games, newest first. Tapping a name brings them back. */
  earlier?: PointsRules[]
  /** A finished game no longer needs an end. */
  finished?: boolean
  /** For a game that has begun: how many parts can no longer be removed. */
  started?: number
  /** The game has its name from the library. */
  named?: boolean
}) {
  return (
    <div className="space-y-5">
      {!named && (
        <TitleField
          value={rules.title}
          earlier={earlier.map((r) => r.title)}
          onChange={(title) => onChange({ ...rules, title })}
          onPick={(title) => onChange(earlier.find((r) => r.title === title) ?? { ...rules, title })}
        />
      )}
      <section>
        <h2 className="mb-2">Who wins?</h2>
        <Choice label="Who wins?" options={BEST} value={rules.best} onChange={(best) => onChange({ ...rules, best })} />
      </section>
      {(started === undefined || rules.parts) && (
        <section>
          <h2 className="mb-2">{started === undefined ? 'How do you score?' : 'Parts of the score'}</h2>
          {started === undefined && (
            <Choice
              label="How do you score?"
              options={COUNTING}
              value={rules.parts ? 'parts' : 'rounds'}
              onChange={(counting) =>
                onChange({ ...rules, parts: counting === 'rounds' ? null : (rules.parts ?? []), limit: null })
              }
            />
          )}
          {rules.parts && (
            <>
              {started === undefined && (
                <p className="my-2 text-ink-soft">
                  Name each part, in the order you want to count them. The app adds them up.
                </p>
              )}
              <PartsField parts={rules.parts} fixed={started} onChange={(parts) => onChange({ ...rules, parts })} />
            </>
          )}
        </section>
      )}
      {!finished && !rules.parts && (
        <section>
          <h2 className="mb-2">When does it end?</h2>
          <Choice
            label="When does it end?"
            options={ENDING}
            value={rules.limit === null ? 'open' : 'limit'}
            onChange={(ending) =>
              onChange({ ...rules, limit: ending === 'open' ? null : (rules.limit ?? DEFAULT_LIMIT) })
            }
          />
          {rules.limit !== null && (
            <>
              <p className="my-2 text-ink-soft">When someone reaches this many points.</p>
              <LimitField
                value={rules.limit}
                max={MAX_POINTS}
                presets={PRESETS}
                onChange={(limit) => onChange({ ...rules, limit })}
              />
            </>
          )}
        </section>
      )}
    </div>
  )
}

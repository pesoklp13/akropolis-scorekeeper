import { useState } from 'react'
import { DEFAULT_BERE_LIMIT, MAX_ENTRY } from '../domain/types'
import { t } from '../i18n'

const BERE_PRESETS = [DEFAULT_BERE_LIMIT, 66, 100]

/** The number of points that ends a game. */
export function LimitField({
  value,
  onChange,
  max = MAX_ENTRY,
  presets = BERE_PRESETS,
}: {
  value: number
  onChange: (limit: number) => void
  max?: number
  presets?: number[]
}) {
  // Typing "66" passes through 6, which could end the game, so it only counts when done.
  const [typed, setTyped] = useState<string | null>(null)
  const change = (limit: number) => onChange(Math.min(max, Math.max(1, limit)))
  const button = 'h-12 w-11 shrink-0 border border-field-line bg-slab text-2xl leading-none'
  return (
    <div className="flex flex-wrap gap-2">
      <div className="flex min-w-36 flex-1">
        <button
          type="button"
          className={`${button} rounded-l-md`}
          aria-label={t('Decrease points that end the game')}
          disabled={value <= 1}
          onClick={() => change(value - 1)}
        >
          −
        </button>
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          enterKeyHint="done"
          aria-label={t('Points that end the game')}
          value={typed ?? value}
          onFocus={(event) => event.target.select()}
          onChange={(event) => setTyped(event.target.value.replace(/\D/g, ''))}
          onBlur={() => {
            if (Number(typed)) change(Number(typed))
            setTyped(null)
          }}
          onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
          className="num h-12 w-full min-w-0 border-y border-field-line bg-field text-center text-2xl text-ink"
        />
        <button
          type="button"
          className={`${button} rounded-r-md`}
          aria-label={t('Increase points that end the game')}
          disabled={value >= max}
          onClick={() => change(value + 1)}
        >
          +
        </button>
      </div>
      {presets.map((preset) => (
        <button
          key={preset}
          type="button"
          aria-label={t('{preset} points', { preset })}
          aria-pressed={value === preset}
          className="btn w-12 px-0"
          onClick={() => onChange(preset)}
        >
          {preset}
        </button>
      ))}
    </div>
  )
}

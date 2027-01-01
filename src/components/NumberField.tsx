import { MAX_ENTRY, type Entry } from '../domain/types'
import { t } from '../i18n'

interface Props {
  label: string
  value: Entry
  onChange: (value: Entry) => void
  max?: number
  /** Adds large − and + buttons around the input. */
  stepper?: boolean
}

/** Whole-number input that opens the numeric keypad. An empty field is `null`, not zero. */
export function NumberField({ label, value, onChange, max = MAX_ENTRY, stepper = false }: Props) {
  const input = (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      autoComplete="off"
      enterKeyHint="next"
      aria-label={label}
      placeholder="0"
      value={value ?? ''}
      onFocus={(event) => event.target.select()}
      onChange={(event) => {
        const digits = event.target.value.replace(/\D/g, '')
        onChange(digits === '' ? null : Math.min(max, Number(digits)))
      }}
      className={`num h-12 w-full min-w-0 border-field-line bg-field text-center text-2xl text-ink placeholder:text-ink-soft/50 ${
        stepper ? 'border-y' : 'rounded-md border'
      }`}
    />
  )
  if (!stepper) return input

  const step = (delta: number) => onChange(Math.min(max, Math.max(0, (value ?? 0) + delta)))
  const button = 'h-12 w-11 shrink-0 border border-field-line bg-slab text-2xl leading-none'
  return (
    <div className="flex">
      <button
        type="button"
        className={`${button} rounded-l-md`}
        aria-label={t('Decrease {label}', { label })}
        disabled={!value}
        onClick={() => step(-1)}
      >
        −
      </button>
      {input}
      <button
        type="button"
        className={`${button} rounded-r-md`}
        aria-label={t('Increase {label}', { label })}
        disabled={value !== null && value >= max}
        onClick={() => step(1)}
      >
        +
      </button>
    </div>
  )
}

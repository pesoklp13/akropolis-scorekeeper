/** A row of joined buttons where one is always chosen. */
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly (readonly [value: T, label: string])[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div className={`grid gap-2 ${options.length > 3 ? 'grid-cols-2 sm:grid-cols-4' : 'auto-cols-fr grid-flow-col'}`} role="group" aria-label={label}>
      {options.map(([option, text]) => (
        <button
          key={option}
          aria-pressed={value === option}
          className={`btn px-1 ${value === option ? 'border-2 border-ink' : ''}`}
          onClick={() => onChange(option)}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

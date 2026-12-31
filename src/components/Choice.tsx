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
    <div className="grid auto-cols-fr grid-flow-col gap-2" role="group" aria-label={label}>
      {options.map(([option, text]) => (
        <button
          key={option}
          aria-pressed={value === option}
          className={`btn px-2 ${value === option ? 'border-2 border-ink' : ''}`}
          onClick={() => onChange(option)}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

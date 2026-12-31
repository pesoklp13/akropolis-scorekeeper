const OPTIONS: [number | null, string][] = [
  [null, 'All'],
  [2, '2'],
  [3, '3'],
  [4, '4'],
]

export function PlayerCountFilter({
  value,
  onChange,
}: {
  value: number | null
  onChange: (value: number | null) => void
}) {
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">Players in the game</legend>
      <div className="flex">
        {OPTIONS.map(([count, label]) => (
          <button
            key={label}
            aria-pressed={value === count}
            className={`-ml-px min-h-12 flex-1 border border-field-line first:ml-0 first:rounded-l-md last:rounded-r-md ${
              value === count ? 'bg-action font-bold text-on-action' : 'bg-slab'
            }`}
            onClick={() => onChange(count)}
          >
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

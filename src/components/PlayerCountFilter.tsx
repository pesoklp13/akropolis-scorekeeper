const AKROPOLIS_COUNTS = [2, 3, 4]

export function PlayerCountFilter({
  value,
  onChange,
  counts = AKROPOLIS_COUNTS,
}: {
  value: number | null
  onChange: (value: number | null) => void
  counts?: number[]
}) {
  // More buttons than this get too narrow to tap.
  if (counts.length > 4) {
    return (
      <label className="block">
        <span className="font-semibold">Players in the game</span>
        <select
          className="field mt-1"
          value={value ?? ''}
          onChange={(event) => onChange(event.target.value ? Number(event.target.value) : null)}
        >
          <option value="">All</option>
          {counts.map((count) => (
            <option key={count}>{count}</option>
          ))}
        </select>
      </label>
    )
  }
  const options: [number | null, string][] = [[null, 'All'], ...counts.map((n): [number, string] => [n, String(n)])]
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">Players in the game</legend>
      <div className="flex">
        {options.map(([count, label]) => (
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

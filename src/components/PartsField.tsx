import { MAX_PART_LENGTH, MAX_PARTS } from '../domain/types'
import { lazy, t } from '../i18n'

const EXAMPLES = lazy(['Color', 'Village', 'Bonus'])

/** The parts that make up a score. Typing in the empty last field adds one. */
export function PartsField({
  parts,
  fixed = 0,
  onChange,
}: {
  parts: string[]
  /** This many parts already have points. They can be renamed, but not removed. */
  fixed?: number
  onChange: (parts: string[]) => void
}) {
  const fields = parts.length < MAX_PARTS ? [...parts, ''] : parts
  return (
    <ol className="space-y-2" aria-label={t('Parts of the score')}>
      {fields.map((part, index) => {
        const isNew = index === parts.length
        const removable = !isNew && index >= fixed
        return (
          <li key={index} className="flex gap-2">
            <input
              type="text"
              className="field min-w-0 flex-1"
              aria-label={isNew ? t('Add a part') : t('Name of part {n}', { n: index + 1 })}
              placeholder={
                isNew ? (index < EXAMPLES.length ? t('For example {example}', { example: EXAMPLES[index] }) : t('Add a part')) : t('Part {n}', { n: index + 1 })
              }
              autoComplete="off"
              enterKeyHint="next"
              maxLength={MAX_PART_LENGTH}
              value={part}
              onChange={(event) => onChange(isNew ? [...parts, event.target.value] : parts.with(index, event.target.value))}
              onBlur={() => {
                if (removable && !part.trim()) onChange(parts.toSpliced(index, 1))
              }}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return
                const next = event.currentTarget.closest('li')?.nextElementSibling?.querySelector('input')
                if (next) next.focus()
                else event.currentTarget.blur()
              }}
            />
            {removable && (
              <button
                type="button"
                className="btn w-12 shrink-0 px-0"
                aria-label={t('Remove {name}', { name: part.trim() || t('part {n}', { n: index + 1 }) })}
                // Keeps the field from losing focus first, which could remove an empty part twice.
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => onChange(parts.toSpliced(index, 1))}
              >
                <span aria-hidden="true" className="text-2xl leading-none">×</span>
              </button>
            )}
          </li>
        )
      })}
    </ol>
  )
}

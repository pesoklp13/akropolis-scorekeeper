import { useState } from 'react'
import { CATEGORIES } from '../domain/categories'
import { categoryScore, heightWeightedValue } from '../domain/scoring'
import { MAX_ENTRY, MAX_LEVELS, type CategoryId, type CategoryInput, type Player } from '../domain/types'
import { Avatar } from './Avatar'
import { DistrictToken } from './DistrictToken'
import { NumberField } from './NumberField'
import { t } from '../i18n'

export const MAX_STARS = 99

interface Props {
  player: Player
  category: CategoryId
  input: CategoryInput
  onChange: (input: CategoryInput) => void
}

/** One player's stars and district value for a single category. */
export function CategoryEntry({ player, category, input, onChange }: Props) {
  const [counting, setCounting] = useState(input.levels !== null)
  const { name } = CATEGORIES[category]
  const score = categoryScore(input)
  const noStars = !input.stars && !!input.value
  return (
    <section className={`slab cat-${category} border-l-8 border-l-(--cat) p-3`} aria-label={player.name}>
      <div className="mb-2 flex items-center gap-2">
        <Avatar player={player} />
        <h2 className="min-w-0 flex-1 font-sans text-lg">{player.name}</h2>
        <button
          type="button"
          className="-my-1 min-h-11 px-2 text-sm font-semibold underline underline-offset-4"
          aria-expanded={counting}
          onClick={() => setCounting(!counting)}
        >{t('By level')}</button>
        <output className="num min-w-14 rounded-md bg-(--cat) px-2 pt-1.5 pb-1 text-center text-3xl leading-none text-(--on-cat)" aria-label={t('{name} {category} points', { name: player.name, category: name })}>
          {score}
        </output>
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-x-1.5">
        <div>
          <p className="mb-1 flex items-center gap-1.5 text-sm leading-tight">
            <DistrictToken id={category} plaza />{t('Plaza stars')}</p>
          <NumberField
            stepper
            max={MAX_STARS}
            label={t('{name} {category} plaza stars', { name: player.name, category: name })}
            value={input.stars}
            onChange={(stars) => onChange({ ...input, stars })}
          />
        </div>
        <span className="pb-3 text-ink-soft" aria-hidden="true">
          ×
        </span>
        <div>
          <p className="mb-1 flex items-center gap-1.5 text-sm leading-tight">
            <DistrictToken id={category} />{t('District value')}</p>
          <NumberField
            stepper
            label={t('{name} {category} district value', { name: player.name, category: name })}
            value={input.value}
            onChange={(value) => onChange({ ...input, value, levels: null })}
          />
        </div>
      </div>
      {noStars && (
        <p className="mt-2 text-sm">
          {input.stars === 0
            ? t('No plaza stars, so these districts score 0.')
            : t('Add plaza stars to score these districts.')}
        </p>
      )}
      {counting && (
        <LevelCounter
          label={`${player.name} ${name}`}
          levels={input.levels}
          onChange={(levels) => onChange({ ...input, levels, value: heightWeightedValue(levels) })}
        />
      )}
    </section>
  )
}

function LevelCounter({
  label,
  levels,
  onChange,
}: {
  label: string
  levels: number[] | null
  onChange: (levels: number[]) => void
}) {
  const [extraRows, setExtraRows] = useState(0)
  const counts = levels ?? []
  const rows = Math.min(MAX_LEVELS, Math.max(3, counts.length) + extraRows)
  const setLevel = (index: number, count: number) => {
    const next = Array.from({ length: Math.max(counts.length, index + 1) }, (_, i) =>
      i === index ? count : (counts[i] ?? 0),
    )
    if (heightWeightedValue(next) <= MAX_ENTRY) onChange(next)
  }
  return (
    <div className="mt-3 border-t border-line pt-3">
      <p className="mb-2 text-sm text-ink-soft">{t('Enter how many qualifying districts sit on each level. This replaces the district value.')}</p>
      <ol className="space-y-2">
        {Array.from({ length: rows }, (_, index) => (
          <li key={index} className="grid grid-cols-[1fr_9.5rem_3rem] items-center gap-2">
            <span>{t('Level {n}', { n: index + 1 })}{' '}<span className="text-ink-soft">×{index + 1}</span>
            </span>
            <NumberField
              stepper
              max={99}
              label={t('{label} level {n} districts', { label, n: index + 1 })}
              value={counts[index] || null}
              onChange={(count) => setLevel(index, count ?? 0)}
            />
            <span className="num text-right text-lg">{(counts[index] ?? 0) * (index + 1)}</span>
          </li>
        ))}
      </ol>
      {rows < MAX_LEVELS && (
        <button
          type="button"
          className="min-h-11 text-sm font-semibold underline underline-offset-4"
          onClick={() => setExtraRows(extraRows + 1)}
        >{t('Add level {n}', { n: rows + 1 })}</button>
      )}
    </div>
  )
}

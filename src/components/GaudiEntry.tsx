import { emptyGaudiInput, scoreGaudi, TRACK_NAMES, TRACKS } from '../domain/gaudi'
import type { GaudiInput } from '../domain/types'
import { useApp } from '../state/context'
import { Avatar } from './Avatar'
import { Choice } from './Choice'
import { NumberField } from './NumberField'
import { choices, t } from '../i18n'

const RULES = choices([
  ['casual', 'Casual'],
  ['expert', 'Expert'],
])

export function GaudiRules({ expert, onChange }: { expert: boolean; onChange: (expert: boolean) => void }) {
  return (
    <section>
      <h2 className="mb-2">{t('Which rules?')}</h2>
      <Choice
        label={t('Which rules?')}
        options={RULES}
        value={expert ? 'expert' : 'casual'}
        onChange={(rules) => onChange(rules === 'expert')}
      />
      <p className="mt-2 text-ink-soft">
        {expert
          ? t('The least advanced track and the third biggest color group count double.')
          : t('The two least advanced tracks count, and the second and third biggest color groups.')}
      </p>
    </section>
  )
}

/** Everyone's tracks and color groups at the end of the game, with totals. */
export function GaudiEntry({
  playerIds,
  inputs,
  expert,
  onChange,
}: {
  playerIds: string[]
  inputs: Record<string, GaudiInput>
  expert: boolean
  onChange: (playerId: string, input: GaudiInput) => void
}) {
  const { playerById } = useApp()
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {playerIds.map((id) => {
        const { name } = playerById(id)
        const input = inputs[id] ?? emptyGaudiInput()
        const score = scoreGaudi(input, expert)
        const unused = TRACKS.find((track) => score.tracks[track].weight === 0)!
        const complete = TRACKS.every((track) => input.tracks[track] !== null)
        return (
          <section key={id} className="slab space-y-3 p-3" aria-label={name}>
            <div className="flex items-center gap-2.5">
              <Avatar player={playerById(id)} />
              <h2 className="min-w-0 flex-1 font-sans text-lg leading-snug">{name}</h2>
              <output className="num text-3xl leading-none" aria-label={t('{name} total', { name })}>
                {score.total}
              </output>
            </div>
            <div>
              <div className="grid grid-cols-3 gap-2">
                {TRACKS.map((track) => (
                  <div key={track}>
                    <span className="mb-1 block text-center text-xs min-[360px]:text-sm" aria-hidden="true">
                      {TRACK_NAMES[track]}
                    </span>
                    <NumberField
                      label={`${name} ${TRACK_NAMES[track]}`}
                      value={input.tracks[track]}
                      onChange={(value) => onChange(id, { ...input, tracks: { ...input.tracks, [track]: value } })}
                    />
                  </div>
                ))}
              </div>
              {complete && (
                <p className="mt-1 text-sm text-ink-soft">{t("{track} is the furthest, so it doesn't count.", { track: TRACK_NAMES[unused] })}</p>
              )}
            </div>
            <div>
              <span className="mb-1 block text-sm">{t('Three biggest color groups, in any order')}</span>
              <div className="grid grid-cols-3 gap-2">
                {input.groups.map((tiles, index) => (
                  <NumberField
                    key={index}
                    label={t('{name} color group {n}', { name, n: index + 1 })}
                    value={tiles}
                    onChange={(value) => onChange(id, { ...input, groups: input.groups.with(index, value) })}
                  />
                ))}
              </div>
            </div>
          </section>
        )
      })}
    </div>
  )
}

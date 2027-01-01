import { GOAL_PEARLS, GOAL_POINTS, PEARL_NAMES, scoreRivers, type RiversState } from '../domain/rivers'
import { PEARLS, type Pearl } from '../domain/types'
import { useApp } from '../state/context'
import { PearlToken } from './RiversTiles'
import { plural, t } from '../i18n'

/** Gives each of the five goal cards to one player or nobody, with everyone's running total on top. */
export function RiversGoals({ state, onChange }: { state: RiversState; onChange: (goals: RiversState['goals']) => void }) {
  const { playerById } = useApp()
  const { playerIds, goals } = state
  const columns = playerIds.length > 3 ? 'grid-cols-2 sm:grid-cols-4' : 'auto-cols-fr grid-flow-col'
  const give = (color: Pearl, id: string) => onChange({ ...goals, [color]: goals[color] === id ? null : id })
  return (
    <div className="space-y-3">
      <div className={`grid gap-2 ${columns}`}>
        {playerIds.map((id) => {
          const score = scoreRivers(id, state)
          return (
            <div key={id} className="slab min-w-0 p-2 text-center">
              <p className="leading-tight font-semibold">{playerById(id).name}</p>
              <output className="num block text-4xl leading-tight" aria-label={t('{name} overall', { name: playerById(id).name })}>
                {score.total}
              </output>
              <p className="text-sm text-ink-soft">
                {score.total - score.goals} + {score.goals}
              </p>
            </div>
          )
        })}
      </div>
      <p className="text-sm text-ink-soft">{t('Villagers + goal cards. Skip a card that nobody won.')}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {PEARLS.toReversed().map((color) => (
          <section key={color} className="slab space-y-2 p-3" aria-label={t('{color} goal', { color: PEARL_NAMES[color] })}>
            <div className="flex items-center gap-2.5">
              <PearlToken color={color} plain className="size-8" />
              <h2 className="min-w-0 flex-1 font-sans text-base leading-snug">
                {t('{color} goal', { color: PEARL_NAMES[color] })}
                <span className="block text-sm font-normal text-ink-soft">{t('First to {n} pearls', { n: GOAL_PEARLS[color] })}</span>
              </h2>
              <span className="font-semibold text-rivers">{plural(GOAL_POINTS, 'point')}</span>
            </div>
            <div className={`grid gap-2 ${playerIds.length > 3 ? 'grid-cols-2' : 'auto-cols-fr grid-flow-col'}`}>
              {playerIds.map((id) => {
                const won = goals[color] === id
                return (
                  <button key={id} aria-pressed={won} className={`btn min-w-0 px-1 leading-tight ${won ? 'btn-primary' : ''}`} onClick={() => give(color, id)}>
                    {playerById(id).name}
                    {won && ` +${GOAL_POINTS}`}
                  </button>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

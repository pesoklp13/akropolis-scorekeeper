import { STEPS } from '../domain/categories'
import { t } from '../i18n'

/** Wizard progress drawn as a temple front: one column per step, in its district color. */
export function Colonnade({ current, onSelect }: { current: number; onSelect: (step: number) => void }) {
  return (
    <nav aria-label={t('Scoring steps')}>
      <div className="h-1.5 bg-ink" />
      <ol className="flex">
        {STEPS.map((step, index) => {
          const reached = index <= current
          return (
            <li key={step.id} className={`cat-${step.id} flex-1`}>
              <button
                className="flex h-11 w-full flex-col items-center"
                aria-label={t('Step {n}: {name}', { n: index + 1, name: step.name })}
                aria-current={index === current ? 'step' : undefined}
                onClick={() => onSelect(index)}
              >
                <span className={`h-1.5 w-7 ${reached ? 'bg-(--cat)' : 'bg-line'}`} />
                <span
                  className={`flex-1 ${index === current ? 'w-7' : 'w-4'} ${reached ? 'bg-(--cat)' : 'bg-line'}`}
                />
                <span className={`h-1.5 w-7 ${reached ? 'bg-(--cat)' : 'bg-line'}`} />
              </button>
            </li>
          )
        })}
      </ol>
      <div className="h-1.5 bg-ink" />
    </nav>
  )
}

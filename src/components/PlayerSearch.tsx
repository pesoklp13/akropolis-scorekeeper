import { Icon } from './icons'
import { t } from '../i18n'

/** Up to this many players are quicker to look through than to search. */
export const SHORT_LIST = 8

export function PlayerSearch({ value, onChange, count }: { value: string; onChange: (query: string) => void; count: number }) {
  return (
    <div className="relative">
      <Icon name="search" className="pointer-events-none absolute top-3 left-3.5 size-6" />
      <input
        type="search"
        className="field pl-12"
        aria-label={t('Search players')}
        placeholder={t('Search {n:player}', { n: count })}
        autoComplete="off"
        enterKeyHint="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        // In a form, it must not save.
        onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
      />
    </div>
  )
}

import { Segments } from '../components/Segments'
import { LIBRARY_COUNTS, type LibraryTop } from '../domain/types'
import { useApp } from '../state/context'
import { choices, t } from '../i18n'

const SHOW = choices([
  ['favorites', 'Favorites', 'Games you marked with a star'],
  ['recent', 'Recent', 'The games you played last'],
  ['both', 'Both', 'Switch between them with one tap'],
])
const FIRST = choices([
  ['favorites', 'Favorites'],
  ['recent', 'Recent'],
])
const COUNTS = LIBRARY_COUNTS.map((count) => [count, String(count)] as const)

/** What the library shows above all games. */
export function TopScreen() {
  const { data, dispatch } = useApp()
  const { top } = data.preferences
  const change = (patch: Partial<LibraryTop>) => dispatch({ type: 'setPreferences', patch: { top: { ...top, ...patch } } })
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1>{t('Top of the library')}</h1>
      <fieldset className="space-y-2">
        <legend className="mb-2 text-lg font-semibold">{t('Show')}</legend>
        {SHOW.map(([show, label, hint]) => (
          <label key={show} className={`flex items-start gap-3 rounded-2xl p-3.5 ${top.show === show ? 'bg-active' : 'bg-slab'}`}>
            <input
              type="radio"
              name="top"
              className="mt-0.5 size-5.5 shrink-0 accent-action"
              checked={top.show === show}
              onChange={() => change({ show })}
            />
            <span>
              <span className="block font-semibold">{label}</span>
              <span className={`block text-sm ${top.show === show ? '' : 'text-ink-soft'}`}>{hint}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {top.show === 'both' && (
        <section className="space-y-2">
          <h2>{t('Open with')}</h2>
          <Segments label={t('Open with')} options={FIRST} value={top.first} onChange={(first) => change({ first })} />
        </section>
      )}
      <section className="space-y-2">
        <h2>{t('Games to show')}</h2>
        <Segments label={t('Games to show')} options={COUNTS} value={top.count} onChange={(count) => change({ count })} />
      </section>
      <p className="text-ink-soft">{t('A game in progress always comes first.')}</p>
      <a href="#/" className="btn btn-primary min-h-14 w-full text-lg">{t('Done')}</a>
    </div>
  )
}

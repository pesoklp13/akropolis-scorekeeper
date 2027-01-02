import { playedItems } from '../domain/library'
import { useApp } from '../state/context'
import { t } from '../i18n'

/** Chooses one of the games that were played, by library key. Empty means all of them. */
export function GameSelect({ value, onChange }: { value: string; onChange: (key: string) => void }) {
  const { data } = useApp()
  return (
    <label className="block max-w-xl">
      <span className="font-semibold">{t('Game')}</span>
      <select aria-label={t('Game')} className="field mt-1" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{t('All games')}</option>
        {playedItems(data, { keep: value }).map(({ key, title }) => (
          <option key={key} value={key}>
            {title}
          </option>
        ))}
      </select>
    </label>
  )
}

import { GAME_NAMES, titleOf } from '../domain/kinds'
import { libraryOf } from '../domain/library'
import { useApp } from '../state/context'
import { t } from '../i18n'

/** Chooses one of the games that were played, by library key. Empty means all of them. */
export function GameSelect({ value, onChange }: { value: string; onChange: (key: string) => void }) {
  const { data } = useApp()
  const options = libraryOf(data)
    .filter((item) => item.games.length > 0 || item.key === value)
    .map(({ key, title }) => [key, title] as const)
  // Everything on these scorecards, for games without a name.
  const untitled = (['points', 'winner'] as const).filter(
    (kind) => value === kind || (kind === 'points' ? data.pointsGames : data.winnerGames).some((game) => !titleOf(game)),
  )
  return (
    <label className="block max-w-xl">
      <span className="font-semibold">{t('Game')}</span>
      <select aria-label={t('Game')} className="field mt-1" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{t('All games')}</option>
        {options.map(([key, title]) => (
          <option key={key} value={key}>
            {title}
          </option>
        ))}
        {untitled.map((kind) => (
          <option key={kind} value={kind}>{t('{kind}, any game', { kind: GAME_NAMES[kind] })}</option>
        ))}
      </select>
    </label>
  )
}

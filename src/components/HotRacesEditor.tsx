import { useState } from 'react'
import { isRaceComplete } from '../domain/hot'
import type { HotMode, HotRace } from '../domain/types'
import { Footer } from '../screens/GameScreen'
import { Choice } from './Choice'
import { HotBets } from './HotBets'
import { HotFinish } from './HotFinish'
import { choices, t } from '../i18n'

const PARTS = choices([
  ['bets', 'Bets'],
  ['result', 'Result'],
])

/** Corrects finished races. Nothing changes until it is saved. */
export function HotRacesEditor({
  playerIds,
  mode,
  races: saved,
  onCancel,
  onSave,
}: {
  playerIds: string[]
  mode: HotMode
  races: HotRace[]
  onCancel: () => void
  onSave: (races: HotRace[]) => void
}) {
  const [races, setRaces] = useState(saved)
  const [index, setIndex] = useState(saved.length - 1)
  const [part, setPart] = useState<'bets' | 'result'>('result')
  const unfinished = races.findIndex((race, i) => !isRaceComplete(race, i))
  const props = {
    playerIds,
    mode,
    races,
    index,
    onChange: (race: HotRace) => setRaces((current) => current.with(index, race)),
  }
  return (
    <>
      {races.length > 1 && (
        <Choice
          label={t('Race')}
          options={races.map((_, i) => [String(i), t('Race {n}', { n: i + 1 })] as const)}
          value={String(index)}
          onChange={(value) => setIndex(Number(value))}
        />
      )}
      <Choice label={t('Part of the race')} options={PARTS} value={part} onChange={setPart} />
      {part === 'bets' ? <HotBets key={index} {...props} /> : <HotFinish {...props} />}
      {unfinished >= 0 && (
        <p role="status">{t('Race {n} is missing a bet or a result.', { n: unfinished + 1 })}</p>
      )}
      <Footer>
        <button className="btn flex-1" onClick={onCancel}>{t('Cancel')}</button>
        <button className="btn btn-primary flex-1" disabled={unfinished >= 0} onClick={() => onSave(races)}>{t('Save changes')}</button>
      </Footer>
    </>
  )
}

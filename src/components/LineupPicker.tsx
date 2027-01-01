import type { Lineup } from '../domain/teams'
import { MAX_ANY_PLAYERS, MIN_PLAYERS } from '../domain/types'
import { useApp } from '../state/context'
import { PlayerPicker } from './PlayerPicker'
import { TeamsField } from './TeamsField'
import { t } from '../i18n'

/** Changes who plays during a game, and the teams if there are any. */
export function LineupPicker({ lineup, onChange }: { lineup: Lineup; onChange: (lineup: Partial<Lineup>) => void }) {
  const { notify } = useApp()
  const { playerIds, teams } = lineup
  return (
    <>
      <PlayerPicker
        max={MAX_ANY_PLAYERS}
        selected={playerIds}
        onChange={(ids) => {
          if (ids.length < MIN_PLAYERS) notify(t('A game needs at least {min} players', { min: MIN_PLAYERS }))
          else if (teams?.some((team) => !team.playerIds.some((id) => ids.includes(id)))) {
            notify(t('A team needs at least one player'))
          } else onChange({ playerIds: ids })
        }}
      />
      {teams && (
        <div className="mt-4">
          <h2 className="mb-2">{t('Teams')}</h2>
          <TeamsField playerIds={playerIds} teams={teams} onChange={(next) => onChange({ teams: next })} started />
        </div>
      )}
    </>
  )
}

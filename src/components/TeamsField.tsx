import { newId, textOn } from '../domain/players'
import { addTeam, fitTeams, mixTeams, movePlayer, teamName, teamProfile } from '../domain/teams'
import { MAX_NAME_LENGTH, MAX_TEAMS, MIN_TEAMS, type Team } from '../domain/types'
import { useApp } from '../state/context'
import { Avatar } from './Avatar'
import { t } from '../i18n'

/** Names the teams and puts every player into one of them. */
export function TeamsField({
  playerIds,
  teams,
  onChange,
  started = false,
}: {
  playerIds: string[]
  teams: Team[]
  onChange: (teams: Team[]) => void
  /** The teams have points already, so none can be added or removed. */
  started?: boolean
}) {
  const { playerById } = useApp()
  return (
    <div className="space-y-3">
      <ul className="space-y-2" aria-label={t('Teams')}>
        {teams.map((team, index) => (
          <li key={team.id} className="flex items-center gap-2">
            <Avatar player={{ ...teamProfile(teams, index), symbol: String(index + 1) }} />
            <input
              type="text"
              className="field min-w-0 flex-1"
              aria-label={t('Name of team {n}', { n: index + 1 })}
              placeholder={t('Team {n}', { n: index + 1 })}
              autoComplete="off"
              enterKeyHint="done"
              maxLength={MAX_NAME_LENGTH}
              value={team.name}
              onChange={(event) => onChange(teams.with(index, { ...team, name: event.target.value }))}
              onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
            />
            {!started && teams.length > MIN_TEAMS && (
              <button
                type="button"
                className="btn w-12 shrink-0 px-0"
                aria-label={t('Remove {name}', { name: teamName(teams, index) })}
                onClick={() => onChange(fitTeams(teams.toSpliced(index, 1), playerIds))}
              >
                <span aria-hidden="true" className="text-2xl leading-none">×</span>
              </button>
            )}
          </li>
        ))}
      </ul>
      {!started && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className="btn px-2"
            disabled={teams.length >= Math.min(MAX_TEAMS, playerIds.length)}
            onClick={() => onChange(addTeam(teams, newId()))}
          >{t('Add a team')}</button>
          <button type="button" className="btn px-2" onClick={() => onChange(mixTeams(teams))}>{t('Mix at random')}</button>
        </div>
      )}
      <ul className="slab divide-y divide-line" aria-label={t('Who is in which team')}>
        {playerIds.map((playerId) => {
          const { name } = playerById(playerId)
          return (
            <li key={playerId} className="flex items-center gap-2 py-1.5 pr-2 pl-3">
              <span className="min-w-0 flex-1 font-semibold [overflow-wrap:anywhere]">{name}</span>
              <span className="flex max-w-50 flex-wrap justify-end gap-1.5" role="group" aria-label={t('Team of {name}', { name })}>
                {teams.map((team, index) => {
                  const { color } = teamProfile(teams, index)
                  const chosen = team.playerIds.includes(playerId)
                  return (
                    <button
                      key={team.id}
                      type="button"
                      aria-pressed={chosen}
                      aria-label={t('{name} in {team}', { name, team: teamName(teams, index) })}
                      className="num size-11 rounded-md border-2 border-line text-xl"
                      style={chosen ? { backgroundColor: color, borderColor: color, color: textOn(color) } : undefined}
                      onClick={() => onChange(movePlayer(teams, playerId, team.id))}
                    >
                      {index + 1}
                    </button>
                  )
                })}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

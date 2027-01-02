import { useState, type FormEvent } from 'react'
import { plural } from '../domain/format'
import { activePlayers, findPlayers, GROUP_COLORS, groupNameProblem, nextGroupColor } from '../domain/groups'
import { newId } from '../domain/players'
import { MAX_NAME_LENGTH, MIN_PLAYERS, type PlayerGroup } from '../domain/types'
import { useApp } from '../state/context'
import { CardFace } from './CardFace'
import { Dialog } from './Dialog'
import { ColorField, FormButtons, StarField } from './FormParts'
import { PlayerSearch, SHORT_LIST } from './PlayerSearch'
import { Tile } from './Tile'
import { t } from '../i18n'

/** Makes a group or changes one. */
export function GroupForm({
  group,
  playerIds = [],
  onSaved,
  onClose,
}: {
  group?: PlayerGroup
  /** Who a new group starts with. */
  playerIds?: readonly string[]
  onSaved?: (id: string) => void
  onClose: () => void
}) {
  const { data, dispatch, confirm, notify } = useApp()
  const [first] = useState(() => new Set(group?.playerIds ?? playerIds))
  const [members, setMembers] = useState<ReadonlySet<string>>(first)
  const [name, setName] = useState(group?.name ?? '')
  const [color, setColor] = useState(() => group?.color ?? nextGroupColor(data.groups))
  const wasFavorite = group !== undefined && group.id === data.preferences.favoriteGroupId
  const [favorite, setFavorite] = useState(wasFavorite)
  const [query, setQuery] = useState('')
  const [error, setError] = useState<{ field: 'name' | 'players'; text: string } | null>(null)

  const players = activePlayers(data.players)
  const inGroup = players.filter((p) => members.has(p.id))
  const found = findPlayers(players, query)
  // Who was in the group when it opened comes first, so that nobody moves while tapping.
  const shown = [...found.filter((p) => first.has(p.id)), ...found.filter((p) => !first.has(p.id))]

  const toggle = (id: string) => {
    const next = new Set(members)
    if (!next.delete(id)) next.add(id)
    setMembers(next)
    setError(null)
  }
  const save = (event: FormEvent) => {
    event.preventDefault()
    const problem = groupNameProblem(name, data.groups, group?.id ?? null)
    if (problem) return setError({ field: 'name', text: problem })
    if (inGroup.length < MIN_PLAYERS) return setError({ field: 'players', text: t('A group needs at least {min} players', { min: MIN_PLAYERS }) })
    const now = new Date().toISOString()
    const id = group?.id ?? newId()
    dispatch({
      type: 'saveGroup',
      group: { id, name: name.trim(), color, playerIds: [...members], createdAt: group?.createdAt ?? now, updatedAt: now },
    })
    if (favorite !== wasFavorite) dispatch({ type: 'setPreferences', patch: { favoriteGroupId: favorite ? id : null } })
    notify(t('{name} saved', { name: name.trim() }))
    onClose()
    onSaved?.(id)
  }
  const remove = async (target: PlayerGroup) => {
    onClose()
    const yes = await confirm({
      title: t('Delete the group {name}?', { name: target.name }),
      body: t('Its players and their games stay.'),
      action: t('Delete group'),
      danger: true,
    })
    if (yes) dispatch({ type: 'deleteGroup', id: target.id })
  }

  return (
    <Dialog title={group ? t('Edit group') : t('New group')} dismissible="button" onClose={onClose}>
      <form onSubmit={save} noValidate className="space-y-4">
        <div className="flex items-center gap-3.5 rounded-2xl p-3 text-white" style={{ backgroundColor: color }}>
          <CardFace name={name.trim() || t('New group')} about={plural(inGroup.length, 'player')} people={inGroup} />
        </div>
        <div>
          <label className="mb-1 block font-semibold" htmlFor="group-name">{t('Name|group')}</label>
          <input
            id="group-name"
            className="field"
            maxLength={MAX_NAME_LENGTH}
            autoComplete="off"
            placeholder={t('For example {example}', { example: t('Friday night') })}
            value={name}
            aria-invalid={error?.field === 'name'}
            aria-describedby={error?.field === 'name' ? 'group-error' : undefined}
            onChange={(event) => {
              setName(event.target.value)
              setError(null)
            }}
          />
          {error?.field === 'name' && <p id="group-error" role="alert" className="mt-1 text-danger">{error.text}</p>}
        </div>
        <StarField on={favorite} onChange={setFavorite} hint={t('New games open on this group.')}>{t('Favorite group')}</StarField>
        <fieldset>
          <legend className="mb-2 font-semibold">{t('Who is in the group?')}</legend>
          <div className="space-y-2">
            {error?.field === 'players' && <p role="alert" className="text-danger">{error.text}</p>}
            {players.length > SHORT_LIST && <PlayerSearch value={query} onChange={setQuery} count={players.length} />}
            <ul className="grid grid-cols-2 gap-2">
              {shown.map((p) => (
                <li key={p.id}>
                  <Tile name={p.name} color={p.color} people={[p]} on={members.has(p.id)} onClick={() => toggle(p.id)} />
                </li>
              ))}
            </ul>
            {shown.length === 0 && <p className="text-ink-soft">{t('No player has this name.')}</p>}
          </div>
        </fieldset>
        <ColorField colors={GROUP_COLORS} value={color} onChange={setColor} />
        <FormButtons>
          {group && <button type="button" className="btn btn-danger" onClick={() => void remove(group)}>{t('Delete group')}</button>}
          <button className="btn btn-primary">{t('Save group')}</button>
        </FormButtons>
      </form>
    </Dialog>
  )
}

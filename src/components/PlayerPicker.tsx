import { useState } from 'react'
import { EVERYONE, findPlayers, groupFor, viewOf } from '../domain/groups'
import { MAX_PLAYERS, type Player } from '../domain/types'
import { useApp } from '../state/context'
import { CardRow, GroupCard } from './GroupCard'
import { Icon } from './icons'
import { PlayerForm } from './PlayerForm'
import { PlayerSearch, SHORT_LIST } from './PlayerSearch'
import { Tile } from './Tile'
import { t } from '../i18n'

/** Tap to select players, from one group or from everyone. New profiles join the selection right away.
 * In edit mode, a tap opens the player's profile instead. */
export function PlayerPicker({
  selected,
  onChange,
  max = MAX_PLAYERS,
  setup,
}: {
  selected: string[]
  onChange: (ids: string[]) => void
  max?: number
  /** Before a game: profiles can be removed, and a whole group can be chosen. The page keeps which group is open. */
  setup?: { viewId: string; onView: (id: string) => void }
}) {
  const { data } = useApp()
  const [ownViewId, setOwnViewId] = useState(() => groupFor(selected, data.groups))
  const [query, setQuery] = useState('')
  const [form, setForm] = useState<Player | 'new' | null>(null)
  const [editMode, setEditMode] = useState(false)
  const view = viewOf(data, setup?.viewId ?? ownViewId)
  const full = selected.length >= max
  const people = viewOf(data, EVERYONE).members

  // During a game, whoever plays is always shown, also when they were removed or are in another group.
  const others = setup ? [] : data.players.filter((p) => selected.includes(p.id) && !view.members.includes(p))
  const members = [...view.members, ...others]
  const long = view.id === EVERYONE && members.length > SHORT_LIST
  const searching = long && query.trim() !== ''
  const found = searching ? findPlayers(members, query) : members
  const favorites = long && !searching ? found.filter((p) => p.favorite) : []
  const rest = favorites.length > 0 ? found.filter((p) => !p.favorite) : found

  const missing = view.members.filter((p) => !selected.includes(p.id)).map((p) => p.id)
  const allIn = missing.length === 0
  const canChooseAll = setup && view.id !== EVERYONE && view.members.length > 1 && selected.length + missing.length <= max

  const toggle = (player: Player) =>
    onChange(
      selected.includes(player.id)
        ? selected.filter((id) => id !== player.id)
        : [...selected, player.id],
    )
  const tile = (player: Player) => {
    const on = selected.includes(player.id)
    return (
      <li key={player.id}>
        <Tile
          name={player.name}
          color={player.color}
          people={[player]}
          on={on}
          label={editMode ? t('Edit {name}', { name: player.name }) : undefined}
          editing={editMode}
          disabled={!editMode && full && !on}
          onClick={() => (editMode ? setForm(player) : toggle(player))}
        />
      </li>
    )
  }
  const grid = 'grid grid-cols-2 gap-2 sm:grid-cols-3'

  return (
    <div className="space-y-3">
      {people.length > 0 && (
        <GroupCard
          view={view}
          onChoose={(id) => {
            setQuery('')
            if (setup) setup.onView(id)
            else setOwnViewId(id)
          }}
        >
          {canChooseAll && (
            <CardRow
              icon="players"
              pressed={allIn}
              onClick={() => onChange(allIn ? selected.filter((id) => !view.members.some((p) => p.id === id)) : [...selected, ...missing])}
            >
              <span className="min-w-0 flex-1 leading-tight">{allIn ? t('All are playing') : t('Choose all')}</span>{' '}
              <span className="text-lg font-bold">{t('{n} of {total}', { n: view.members.length - missing.length, total: view.members.length })}</span>
              <span className="grid w-10 place-items-center">
                <span className={`grid size-6 place-items-center rounded-full border-2 border-white ${allIn ? 'bg-white text-[#231731]' : ''}`}>
                  {allIn && <Icon name="check" className="size-4" />}
                </span>
              </span>
            </CardRow>
          )}
        </GroupCard>
      )}
      {long && <PlayerSearch value={query} onChange={setQuery} count={members.length} />}
      {favorites.length > 0 && (
        <>
          <h3 className="text-ink-soft">{t('Favorites|players')}</h3>
          <ul className={grid}>{favorites.map(tile)}</ul>
          {rest.length > 0 && <h3 className="text-ink-soft">{t('Everyone else')}</h3>}
        </>
      )}
      {searching && found.length === 0 && <p className="text-ink-soft">{t('No player has this name.')}</p>}
      <ul className={grid}>
        {rest.map(tile)}
        <li>
          <button
            type="button"
            className="flex min-h-17 w-full items-center gap-2.5 rounded-2xl border-2 border-dashed border-field-line p-1.5 text-left text-[0.9375rem] leading-tight font-semibold"
            onClick={() => setForm('new')}
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-button">
              <Icon name="plus" />
            </span>
            <span className="min-w-0 flex-1">{t('New player')}</span>
          </button>
        </li>
      </ul>
      {members.length > 0 && (
        <button type="button" className="btn btn-quiet w-full" onClick={() => setEditMode(!editMode)}>
          {editMode ? t('Done editing') : setup ? t('Edit or remove players') : t('Change names or colors')}
        </button>
      )}
      {form && (
        <PlayerForm
          player={form === 'new' ? undefined : form}
          view={view}
          removable={setup !== undefined}
          onClose={() => setForm(null)}
          onSaved={(id) => {
            if (form === 'new' && !full && !selected.includes(id)) onChange([...selected, id])
          }}
        />
      )}
    </div>
  )
}

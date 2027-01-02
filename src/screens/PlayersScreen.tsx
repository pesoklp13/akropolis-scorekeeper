import { useState } from 'react'
import { CardRow, GroupCard } from '../components/GroupCard'
import { GroupForm } from '../components/GroupForm'
import { Honeycomb } from '../components/Honeycomb'
import { Icon } from '../components/icons'
import { PlayerForm } from '../components/PlayerForm'
import { PlayerSearch, SHORT_LIST } from '../components/PlayerSearch'
import { aboutPlayer, EVERYONE, findPlayers, viewOf } from '../domain/groups'
import type { Player } from '../domain/types'
import { useApp } from '../state/context'
import { t } from '../i18n'

export function PlayersScreen() {
  const { data, dispatch } = useApp()
  const [viewId, setViewId] = useState(EVERYONE)
  const [query, setQuery] = useState('')
  const [form, setForm] = useState<Player | 'new' | 'group' | null>(null)
  const close = () => setForm(null)
  const view = viewOf(data, viewId)
  const group = data.groups.find((g) => g.id === view.id)
  const long = view.id === EVERYONE && view.members.length > SHORT_LIST
  const shown = long ? findPlayers(view.members, query) : view.members

  return (
    <div className="mx-auto max-w-xl space-y-3.5">
      <div className="flex items-center justify-between gap-3">
        <h1>{t('Players')}</h1>
        <button className="btn btn-primary" onClick={() => setForm('new')}>{t('Add player')}</button>
      </div>
      {viewOf(data, EVERYONE).members.length > 0 ? (
        <>
          <GroupCard
            view={view}
            onChoose={(id) => {
              setViewId(id)
              setQuery('')
            }}
          >
            {group && (
              <CardRow icon="edit" onClick={() => setForm('group')}>
                <span className="min-w-0 flex-1">{t('Edit group')}</span>
                <span className="grid w-10 place-items-center">
                  <Icon name="next" className="size-5" />
                </span>
              </CardRow>
            )}
          </GroupCard>
          {long && <PlayerSearch value={query} onChange={setQuery} count={view.members.length} />}
          <ul className="space-y-2">
            {shown.map((p) => (
              <li key={p.id} className="slab flex items-center">
                <button
                  className="flex min-h-17 min-w-0 flex-1 items-center gap-3 rounded-2xl p-2 pr-0 text-left"
                  aria-label={t('Edit {name}', { name: p.name })}
                  onClick={() => setForm(p)}
                >
                  <Honeycomb people={[p]} className="size-13 rounded-xl" />
                  <span className="min-w-0 flex-1 leading-snug">
                    <span className="block font-semibold">{p.name}</span>
                    <span className="block text-sm text-ink-soft">{aboutPlayer(data, p.id)}</span>
                  </span>
                </button>
                <button
                  className={`grid h-17 w-14 shrink-0 place-items-center rounded-2xl ${p.favorite ? 'text-star' : 'text-ink-soft'}`}
                  aria-label={t('{name} is a favorite', { name: p.name })}
                  aria-pressed={p.favorite}
                  onClick={() => dispatch({ type: 'updatePlayer', id: p.id, patch: { favorite: !p.favorite }, now: new Date().toISOString() })}
                >
                  <Icon name="star" filled={p.favorite} />
                </button>
              </li>
            ))}
          </ul>
          {shown.length === 0 && (
            <p className="text-ink-soft">{query.trim() ? t('No player has this name.') : t('Nobody is in this group yet.')}</p>
          )}
        </>
      ) : (
        <p className="text-ink-soft">{t('Add the people you play with. They stay available for every game.')}</p>
      )}
      {form === 'group' ? (
        group && <GroupForm group={group} onClose={close} />
      ) : (
        form && <PlayerForm player={form === 'new' ? undefined : form} view={view} removable onClose={close} />
      )}
    </div>
  )
}

import { useState, type ReactNode } from 'react'
import { plural } from '../domain/format'
import { EVERYONE, FAVORITES, viewsOf, type GroupView } from '../domain/groups'
import type { Player } from '../domain/types'
import { useApp } from '../state/context'
import { CardFace } from './CardFace'
import { Dialog } from './Dialog'
import { GroupForm } from './GroupForm'
import { Honeycomb } from './Honeycomb'
import { Icon, type IconName } from './icons'
import { t } from '../i18n'

/** Favorites first, because a picture has room for seven. */
const pictured = (members: readonly Player[]) => [...members.filter((p) => p.favorite), ...members.filter((p) => !p.favorite)]

/** The group that a list of players is narrowed down to. Opens a panel with the other groups. */
export function GroupCard({ view, onChoose, children }: { view: GroupView; onChoose: (id: string) => void; children?: ReactNode }) {
  const { data, dispatch } = useApp()
  const { favoriteGroupId } = data.preferences
  const [open, setOpen] = useState<'panel' | 'new' | null>(null)
  const close = () => setOpen(null)
  return (
    <div className="overflow-hidden rounded-2xl text-white" style={{ backgroundColor: view.color }}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`${t('Group')}: ${view.name}`}
        className="flex w-full items-center gap-3.5 p-3 text-left -outline-offset-4! outline-white!"
        onClick={() => setOpen('panel')}
      >
        <CardFace name={view.name} about={plural(view.members.length, 'player')} people={pictured(view.members)} star={view.id === FAVORITES}>
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-[#231731]">
            <Icon name="down" className="size-5" />
          </span>
        </CardFace>
      </button>
      {children}
      {open === 'panel' && (
        <Dialog title={t('Choose a group')} dismissible onClose={close}>
          <ul className="-mx-2.5 max-h-[76dvh] overflow-y-auto">
            {viewsOf(data).map(({ id, name, members }) => (
              <li key={id} className={`flex items-center rounded-2xl ${id === view.id ? 'bg-button' : ''}`}>
                <button
                  type="button"
                  aria-pressed={id === view.id}
                  className="flex min-h-18 min-w-0 flex-1 items-center gap-3 rounded-2xl py-2 pl-2.5 text-left -outline-offset-2!"
                  onClick={() => {
                    close()
                    onChoose(id)
                  }}
                >
                  <Honeycomb people={pictured(members)} star={id === FAVORITES} className="size-14 rounded-xl" />
                  <span className="min-w-0 flex-1">
                    <span className="block leading-snug font-semibold">{name}</span>{' '}
                    <span className="block text-sm text-ink-soft">{plural(members.length, 'player')}</span>
                  </span>
                  <span className="w-6 shrink-0 text-action">{id === view.id && <Icon name="check" />}</span>
                </button>
                {id === EVERYONE || id === FAVORITES ? (
                  <span className="w-12 shrink-0" />
                ) : (
                  <button
                    type="button"
                    aria-label={`${t('Favorite group')}: ${name}`}
                    aria-pressed={id === favoriteGroupId}
                    className={`grid h-18 w-12 shrink-0 place-items-center rounded-2xl -outline-offset-2! ${id === favoriteGroupId ? 'text-star' : 'text-ink-soft'}`}
                    onClick={() => dispatch({ type: 'setPreferences', patch: { favoriteGroupId: id === favoriteGroupId ? null : id } })}
                  >
                    <Icon name="star" filled={id === favoriteGroupId} />
                  </button>
                )}
              </li>
            ))}
            <li>
              <button
                type="button"
                className="flex min-h-18 w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-left font-semibold -outline-offset-2!"
                onClick={() => setOpen('new')}
              >
                <span className="grid size-14 shrink-0 place-items-center rounded-xl border-2 border-dashed border-field-line">
                  <Icon name="plus" />
                </span>
                {t('New group')}
              </button>
            </li>
          </ul>
        </Dialog>
      )}
      {open === 'new' && (
        <GroupForm
          onClose={close}
          onSaved={(id) => {
            close()
            onChoose(id)
          }}
        />
      )}
    </div>
  )
}

/** One more row on the card. */
export function CardRow({ icon, pressed, onClick, children }: { icon: IconName; pressed?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className="flex min-h-14 w-full items-center px-3 text-left -outline-offset-4! outline-white!"
      onClick={onClick}
    >
      <span className="flex min-h-14 flex-1 items-center gap-3 border-t border-white/35 pl-1.5">
        <Icon name={icon} className="size-5.5" />
        {children}
      </span>
    </button>
  )
}

import { useState } from 'react'
import {
  canAdd,
  cardOf,
  countOf,
  inputOf,
  layPearls,
  isFull,
  MAX_VILLAGERS,
  maxMushrooms,
  newVillager,
  PEARL_NAMES,
  PEARL_POINTS,
  scoreRivers,
  setMushrooms,
  type RiversScore,
  type RiversState,
} from '../domain/rivers'
import { PEARLS, type RiversInput, type Villager } from '../domain/types'
import { useApp } from '../state/context'
import { Avatar } from './Avatar'
import { NumberField } from './NumberField'
import { RiversPicker } from './RiversPicker'
import { EmptySpace, PearlToken, RewardNote, VillagerPoints, VillagerSummary, villagerText } from './RiversTiles'
import { t } from '../i18n'

/** Most valuable first, as on the board. */
const COLORS = PEARLS.toReversed()

/** One player at a time: their villagers with pearls, and what they have left. Totals leave out the goal cards. */
export function RiversEntry({ state, onChange }: { state: RiversState; onChange: (playerId: string, input: RiversInput) => void }) {
  const { playerById } = useApp()
  const { playerIds, tribes } = state
  const [chosen, setChosen] = useState(playerIds[0])
  const [open, setOpen] = useState<number | null>(null)
  const [adding, setAdding] = useState(false)
  // The chosen player can be taken out of the game.
  const active = playerIds.includes(chosen) ? chosen : playerIds[0]
  const { name } = playerById(active)
  const input = inputOf(tribes, active)
  const { villagers } = input
  const score = scoreRivers(active, state)
  const change = (patch: Partial<RiversInput>) => onChange(active, { ...input, ...patch })

  return (
    <div className="space-y-3">
      <div className={`grid gap-2 ${playerIds.length > 3 ? 'grid-cols-2 sm:grid-cols-4' : 'auto-cols-fr grid-flow-col'}`} role="group" aria-label={t('Whose villagers')}>
        {playerIds.map((id) => {
          const { total, goals } = scoreRivers(id, state)
          return (
            <button
              key={id}
              aria-pressed={id === active}
              className="btn h-auto min-w-0 flex-col gap-1 px-1 py-2 leading-tight"
              onClick={() => {
                setChosen(id)
                setOpen(null)
              }}
            >
              <span className="flex items-center gap-2">
                <Avatar player={playerById(id)} className="size-7 text-base" />
                <output className="num text-2xl leading-none" aria-label={t('{name} total', { name: playerById(id).name })}>
                  {total - goals}
                </output>
              </span>
              {playerById(id).name}
            </button>
          )
        })}
      </div>

      <dl className="slab flex items-center justify-between gap-1 px-3 py-2 font-semibold" aria-label={t('What {name} has so far', { name })}>
        {COLORS.map((color) => (
          <div key={color} className="flex items-center gap-1">
            <dt className="flex">
              <PearlToken color={color} plain className="size-5" />
              <span className="sr-only">{PEARL_NAMES[color]}</span>
            </dt>
            <dd>{countOf(input, color)}</dd>
          </div>
        ))}
        <div className="flex gap-1 text-sm whitespace-nowrap">
          <dd>{countOf(input, 'full')}</dd>
          <dt>{t('full|villagers')}</dt>
        </div>
      </dl>

      <section className="space-y-2" aria-label={t('{name}\'s villagers', { name })}>
        <h2>{t('{name}\'s villagers', { name })}</h2>
        {villagers.length === 0 && <p className="text-ink-soft">{t('Begin with the villager {name} started the game with.', { name })}</p>}
        {villagers.length > 0 && (
          <ol className="grid items-start gap-2 sm:grid-cols-2">
            {villagers.map((villager, index) => (
              <li key={index} className="slab">
                {open === index ? (
                  <OpenVillager
                    label={t('Villager {n}', { n: index + 1 })}
                    villager={villager}
                    playerId={active}
                    state={state}
                    score={score.villagers[index]}
                    onChange={(next) => change({ villagers: villagers.with(index, next) })}
                    onRemove={() => {
                      change({ villagers: villagers.filter((_, i) => i !== index) })
                      setOpen(null)
                    }}
                    onClose={() => setOpen(null)}
                  />
                ) : (
                  <button className="w-full p-3 text-left" aria-expanded={false} onClick={() => setOpen(index)}>
                    <span className="sr-only">{t('Villager {n}:', { n: index + 1 })}{' '}</span>
                    <VillagerSummary villager={villager} playerId={active} state={state} score={score.villagers[index]} />
                  </button>
                )}
              </li>
            ))}
          </ol>
        )}
        <button className="btn w-full" disabled={villagers.length >= MAX_VILLAGERS} onClick={() => setAdding(true)}>{t('+ Add a villager')}</button>
      </section>

      <section className="slab space-y-3 p-3" aria-label={t('What {name} has left', { name })}>
        {(
          [
            ['fairies', t('Unused fairies'), 25],
            ['camps', t('Camp cards in hand'), 50],
          ] as const
        ).map(([field, label, max]) => (
          <div key={field} className="flex items-center justify-between gap-3">
            <span aria-hidden="true">{label}</span>
            <div className="w-36 shrink-0">
              <NumberField label={`${name} ${label.toLowerCase()}`} value={input[field]} max={max} stepper onChange={(value) => change({ [field]: value })} />
            </div>
          </div>
        ))}
      </section>

      {adding && (
        <RiversPicker
          playerId={active}
          playerIds={playerIds}
          tribes={tribes}
          onClose={() => setAdding(false)}
          onChoose={(cardId) => {
            change({ villagers: [...villagers, newVillager(cardId)] })
            setOpen(villagers.length)
            setAdding(false)
          }}
        />
      )}
    </div>
  )
}

function OpenVillager({
  label,
  villager,
  playerId,
  state,
  score,
  onChange,
  onRemove,
  onClose,
}: {
  label: string
  villager: Villager
  playerId: string
  state: RiversState
  score: RiversScore['villagers'][number]
  onChange: (villager: Villager) => void
  onRemove: () => void
  onClose: () => void
}) {
  const { pearls, mushrooms } = villager
  const card = cardOf(villager)
  const placed = layPearls(card.spaces, pearls, mushrooms) ?? pearls
  return (
    <div className="space-y-3 rounded-md p-3 outline-2 outline-ink" role="group" aria-label={label}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="font-sans leading-snug">{villagerText(villager)}</h3>
          <RewardNote villager={villager} playerId={playerId} state={state} score={score} />
        </div>
        <VillagerPoints score={score} label={t('{label} points', { label })} />
      </div>
      {card.type === 'other' && (
        <div className="flex items-center justify-between gap-3">
          <span aria-hidden="true">{t('Points it gives')}</span>
          <div className="w-28">
            <NumberField label={t('{label} reward points', { label })} value={villager.points} onChange={(points) => onChange({ ...villager, points })} />
          </div>
        </div>
      )}
      <div className="flex gap-1">
        {card.spaces.map((space, index) => {
          const pearl = placed[index]
          return pearl ? (
            <button
              key={index}
              className="flex size-11 items-center justify-center"
              aria-label={t('Take off {color} pearl {n}', { color: PEARL_NAMES[pearl].toLowerCase(), n: index + 1 })}
              onClick={() => onChange({ ...villager, pearls: pearls.toSpliced(pearls.lastIndexOf(pearl), 1) })}
            >
              <PearlToken color={pearl} className="size-10 text-xl" />
            </button>
          ) : (
            <span key={index} className="flex size-11 items-center justify-center">
              <EmptySpace space={space} className="size-10" />
            </span>
          )
        })}
      </div>
      {maxMushrooms(villager) > 0 && (
        <div className="flex items-center justify-between gap-3">
          <div aria-hidden="true" className="min-w-0 leading-tight">
            <p className="font-semibold">{t('Wild pearl')}</p>
            <p className="text-sm text-ink-soft">{t('Mushroom fairy: any color on one space')}</p>
          </div>
          <div className="w-32 shrink-0">
            <NumberField
              label={t('{label} wild pearls', { label })}
              value={mushrooms}
              max={isFull(villager) ? mushrooms : maxMushrooms(villager)}
              stepper
              onChange={(value) => onChange(setMushrooms(villager, value ?? 0))}
            />
          </div>
        </div>
      )}
      <div className="grid grid-cols-5 gap-1.5" role="group" aria-label={t('Add a pearl')}>
        {COLORS.map((color) => (
          <button
            key={color}
            className="btn h-auto min-w-0 flex-col gap-1 px-0 py-2 text-xs [overflow-wrap:normal] min-[360px]:text-sm disabled:border-dashed disabled:opacity-30"
            aria-label={t('Add {color} pearl, {points} points', { color: PEARL_NAMES[color].toLowerCase(), points: PEARL_POINTS[color] })}
            disabled={!canAdd(villager, color)}
            onClick={() => onChange({ ...villager, pearls: [...pearls, color] })}
          >
            <PearlToken color={color} className="size-8 text-base" />
            {PEARL_NAMES[color]}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn btn-danger" onClick={onRemove}>{t('Remove')}</button>
        <button className="btn btn-primary" onClick={onClose}>{t('Done')}</button>
      </div>
    </div>
  )
}

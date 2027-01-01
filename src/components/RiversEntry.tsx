import { useState } from 'react'
import {
  GOAL_CARDS,
  GOAL_POINTS,
  inputOf,
  isSurelyFilled,
  MAX_VILLAGERS,
  newVillager,
  PEARL_NAMES,
  PEARL_POINTS,
  REWARDS,
  rewardText,
  scoreRivers,
  tooManyGoals,
  type RiversScore,
} from '../domain/rivers'
import { MAX_PEARLS, PEARLS, REWARD_IDS, type Reward, type RiversInput, type Villager } from '../domain/types'
import { useApp } from '../state/context'
import { Avatar } from './Avatar'
import { Dialog } from './Dialog'
import { NumberField } from './NumberField'
import { EmptySpace, PearlToken, VillagerSummary } from './RiversTiles'

/** One player at a time: their villagers with pearls and rewards, and what they have left. */
export function RiversEntry({
  playerIds,
  tribes,
  onChange,
}: {
  playerIds: string[]
  tribes: Record<string, RiversInput>
  onChange: (playerId: string, input: RiversInput) => void
}) {
  const { playerById } = useApp()
  const [chosen, setChosen] = useState(playerIds[0])
  const [open, setOpen] = useState<number | null>(0)
  const [adding, setAdding] = useState(false)
  // The chosen player can be taken out of the game.
  const active = playerIds.includes(chosen) ? chosen : playerIds[0]
  const { name } = playerById(active)
  const input = inputOf(tribes, active)
  const score = scoreRivers(active, playerIds, tribes)
  const { villagers } = input
  const change = (patch: Partial<RiversInput>) => onChange(active, { ...input, ...patch })

  return (
    <div className="space-y-3">
      <div className={`grid gap-2 ${playerIds.length > 3 ? 'grid-cols-2 sm:grid-cols-4' : 'auto-cols-fr grid-flow-col'}`} role="group" aria-label="Whose villagers">
        {playerIds.map((id) => (
          <button
            key={id}
            aria-pressed={id === active}
            className={`btn h-auto min-w-0 flex-col gap-1 px-1 py-2 leading-tight ${id === active ? 'border-2 border-ink' : ''}`}
            onClick={() => {
              setChosen(id)
              setOpen(inputOf(tribes, id).villagers.some((v) => v.pearls.length > 0) ? null : 0)
            }}
          >
            <span className="flex items-center gap-2">
              <Avatar player={playerById(id)} className="size-7 text-base" />
              <output className="num text-2xl leading-none" aria-label={`${playerById(id).name} total`}>
                {scoreRivers(id, playerIds, tribes).total}
              </output>
            </span>
            {playerById(id).name}
          </button>
        ))}
      </div>

      <section className="space-y-2" aria-label={`${name}'s villagers`}>
        <h2>{name}'s villagers</h2>
        <ol className="grid items-start gap-2 sm:grid-cols-2">
          {villagers.map((villager, index) => (
            <li key={index} className="slab">
              {open === index ? (
                <OpenVillager
                  label={`Villager ${index + 1}`}
                  villager={villager}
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
                  <span className="sr-only">Villager {index + 1}: </span>
                  <VillagerSummary villager={villager} score={score.villagers[index]} spaces />
                </button>
              )}
            </li>
          ))}
        </ol>
        <button className="btn w-full" disabled={villagers.length >= MAX_VILLAGERS} onClick={() => setAdding(true)}>
          + Add a villager
        </button>
      </section>

      <section className="slab space-y-3 p-3" aria-label={`What ${name} has left`}>
        {(
          [
            ['fairies', 'Unused fairies', 25],
            ['camps', 'Camp cards in hand', 50],
            ['goals', `Goal cards, ${GOAL_POINTS} points each`, GOAL_CARDS],
          ] as const
        ).map(([field, label, max]) => (
          <div key={field} className="flex items-center justify-between gap-3">
            <span aria-hidden="true">{label}</span>
            <div className="w-36 shrink-0">
              <NumberField label={`${name} ${label.split(',')[0].toLowerCase()}`} value={input[field]} max={max} stepper onChange={(value) => change({ [field]: value })} />
            </div>
          </div>
        ))}
        {tooManyGoals(playerIds, tribes) && (
          <p role="status" className="font-semibold text-danger">
            Together you have more than {GOAL_CARDS} goal cards. The game has only {GOAL_CARDS}.
          </p>
        )}
      </section>

      {adding && (
        <RewardDialog
          title="What does the villager score?"
          onClose={() => setAdding(false)}
          onChoose={(reward) => {
            change({ villagers: [...villagers, newVillager(reward)] })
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
  score,
  onChange,
  onRemove,
  onClose,
}: {
  label: string
  villager: Villager
  score: RiversScore['villagers'][number]
  onChange: (villager: Villager) => void
  onRemove: () => void
  onClose: () => void
}) {
  const [changing, setChanging] = useState(false)
  const { pearls, reward } = villager
  const surely = isSurelyFilled(villager)
  return (
    <div className="space-y-3 rounded-md p-3 outline-2 outline-ink" role="group" aria-label={label}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="font-sans leading-snug">{rewardText(reward)}</h3>
          <button className="min-h-11 text-sm font-semibold underline underline-offset-4" onClick={() => setChanging(true)}>
            Change reward
          </button>
        </div>
        <div className="text-right">
          <output className="num block text-3xl leading-none" aria-label={`${label} points`}>
            {score.pearls + score.reward}
          </output>
          <span className="text-sm whitespace-nowrap text-ink-soft">
            {score.pearls} pearls + {score.reward}
          </span>
        </div>
      </div>
      {reward === 'other' && (
        <div className="flex items-center justify-between gap-3">
          <span aria-hidden="true">Points it gives</span>
          <div className="w-28">
            <NumberField label={`${label} reward points`} value={villager.points} onChange={(points) => onChange({ ...villager, points })} />
          </div>
        </div>
      )}
      <div>
        <div className="flex gap-1">
          {Array.from({ length: MAX_PEARLS }, (_, index) =>
            pearls[index] ? (
              <button
                key={index}
                className="flex size-11 items-center justify-center"
                aria-label={`Take off ${PEARL_NAMES[pearls[index]].toLowerCase()} pearl ${index + 1}`}
                onClick={() => onChange({ ...villager, pearls: pearls.filter((_, i) => i !== index), full: false })}
              >
                <PearlToken color={pearls[index]} />
              </button>
            ) : (
              <span key={index} className="flex size-11 items-center justify-center">
                <EmptySpace />
              </span>
            ),
          )}
        </div>
        <p className="text-sm text-ink-soft">
          {pearls.length === 0 ? 'Tap a color below for each pearl on this villager.' : 'Tap a pearl to take it off.'}
        </p>
      </div>
      <div className="grid grid-cols-5 gap-1.5" role="group" aria-label="Add a pearl">
        {PEARLS.map((color) => (
          <button
            key={color}
            className="btn h-auto min-w-0 flex-col gap-1 px-0 py-2 text-sm"
            aria-label={`Add ${PEARL_NAMES[color].toLowerCase()} pearl, ${PEARL_POINTS[color]} points`}
            disabled={pearls.length >= MAX_PEARLS}
            onClick={() => onChange({ ...villager, pearls: [...pearls, color] })}
          >
            <PearlToken color={color} className="size-8 text-base" />
            {PEARL_NAMES[color]}
          </button>
        ))}
      </div>
      <label className={`flex min-h-11 items-center gap-3 ${pearls.length === 0 ? 'text-ink-soft' : ''}`}>
        <input
          type="checkbox"
          className="size-6 shrink-0 accent-(--action)"
          checked={surely || (villager.full && pearls.length > 0)}
          disabled={surely || pearls.length === 0}
          onChange={(event) => onChange({ ...villager, full: event.target.checked })}
        />
        <span className="leading-snug">
          Every space is filled
          <span className="block text-sm text-ink-soft">Tick it if the tile has fewer than {MAX_PEARLS} spaces.</span>
        </span>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn btn-danger" onClick={onRemove}>
          Remove
        </button>
        <button className="btn btn-primary" onClick={onClose}>
          Done
        </button>
      </div>
      {changing && (
        <RewardDialog
          title="What does the villager score?"
          current={reward}
          onClose={() => setChanging(false)}
          onChoose={(next) => {
            onChange({ ...villager, reward: next })
            setChanging(false)
          }}
        />
      )}
    </div>
  )
}

function RewardDialog({ title, current, onChoose, onClose }: { title: string; current?: Reward; onChoose: (reward: Reward) => void; onClose: () => void }) {
  const list = (rewards: Reward[]) => (
    <div className="space-y-1.5">
      {rewards.map((reward) => (
        <button
          key={reward}
          aria-pressed={current && reward === current}
          className={`btn w-full justify-start gap-3 px-2 text-left leading-snug ${reward === current ? 'border-2 border-ink' : ''}`}
          onClick={() => onChoose(reward)}
        >
          <span className="cat-rivers num inline-flex size-9 shrink-0 items-center justify-center rounded-md bg-(--cat) text-xl text-(--on-cat)">
            {REWARDS[reward].points || '?'}
          </span>{' '}
          <span className="min-w-0 font-normal">
            {REWARDS[reward].text}
            {reward === 'filled' && <span className="block text-sm text-ink-soft">The starting villager</span>}
            {reward === 'other' && <span className="block text-sm text-ink-soft">You type the points</span>}
          </span>
        </button>
      ))}
    </div>
  )
  const groups = (here: boolean) => REWARD_IDS.filter((id) => id !== 'other' && REWARDS[id].here === here)
  return (
    <Dialog title={title} onClose={onClose}>
      <h3 className="mb-1.5 font-sans">Only the pearls on this tile</h3>
      {list(groups(true))}
      <h3 className="mt-4 mb-1.5 font-sans">Everything you have</h3>
      {list([...groups(false), 'other'])}
      <button className="btn mt-4 w-full" onClick={onClose}>
        Cancel
      </button>
    </Dialog>
  )
}

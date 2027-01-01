import { useState } from 'react'
import { CARDS, inputOf, cardOf, newVillager, ownersOf, rewardText, TYPE_HINTS, TYPE_NAMES, VILLAGER_TYPES, type Tribes, type VillagerType } from '../domain/rivers'
import { useApp } from '../state/context'
import { Dialog } from './Dialog'
import { Spaces, spacesText } from './RiversTiles'
import { t } from '../i18n'

/** Chooses one of the tiles: first its type, then the exact one. Tiles someone has can't be chosen. */
export function RiversPicker({
  playerId,
  playerIds,
  tribes,
  onChoose,
  onClose,
}: {
  playerId: string
  playerIds: string[]
  tribes: Tribes
  onChoose: (cardId: string) => void
  onClose: () => void
}) {
  const { playerById } = useApp()
  const started = inputOf(tribes, playerId).villagers.some((v) => cardOf(v).type === 'start')
  const [type, setType] = useState<VillagerType>(started ? 'all' : 'start')
  const owners = ownersOf(playerIds, tribes)
  return (
    <Dialog title={t('{name}\'s new villager', { name: playerById(playerId).name })} roomForAction onClose={onClose}>
      <button className="btn btn-quiet absolute top-2 right-1" onClick={onClose}>{t('Cancel')}</button>
      <div className="min-h-[min(46rem,78dvh)]">
        <div className="grid grid-cols-3 gap-2" role="group" aria-label={t('Type of villager')}>
          {VILLAGER_TYPES.map((option) => (
            <button
              key={option}
              aria-pressed={option === type}
              className={`btn min-w-0 px-1 text-sm leading-tight ${option === type ? 'btn-primary' : ''}`}
              onClick={() => setType(option)}
            >
              {TYPE_NAMES[option]}
            </button>
          ))}
        </div>
        <p className="my-2 text-sm text-ink-soft">{TYPE_HINTS[type]}</p>
        <ul className="space-y-2">
          {CARDS.filter((card) => card.type === type).map((card) => {
            const owner = owners.get(card.id)
            return (
              <li key={card.id}>
                <button
                  className={`btn h-auto w-full justify-start gap-3 px-2 py-2 text-left disabled:opacity-100 ${owner ? 'border-dashed bg-transparent' : ''}`}
                  disabled={owner !== undefined}
                  onClick={() => onChoose(card.id)}
                >
                  <span className="cat-rivers num inline-flex size-10 shrink-0 items-center justify-center rounded-md bg-(--cat) text-2xl text-(--on-cat)">
                    {card.points}
                  </span>{' '}
                  <span className="min-w-0 flex-1 space-y-1">
                    <span className="block leading-snug">
                      {rewardText(card)}
                      {card.number && <span className="font-normal text-ink-soft">{' '}{t('(number {number})', { number: card.number })}</span>}
                    </span>
                    <span className="sr-only">{spacesText(card.spaces)}</span>
                    <span className="flex flex-wrap items-center justify-between gap-x-3">
                      <span aria-hidden="true">
                        <Spaces villager={newVillager(card.id)} className="size-6" />
                      </span>
                      {owner && <span className="text-sm font-normal">{t('{name} has it', { name: playerById(owner).name })}</span>}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </Dialog>
  )
}

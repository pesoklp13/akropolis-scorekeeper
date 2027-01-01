import type { ReactNode } from 'react'
import { CATEGORIES, STONES } from '../domain/categories'
import { categoryScore, emptyInputs, rankPlayers } from '../domain/scoring'
import {
  CATEGORY_IDS,
  type CategoryId,
  type CategoryInput,
  type Entry,
  type GameInputs,
} from '../domain/types'
import { useApp } from '../state/context'
import { Avatar } from './Avatar'
import { MAX_STARS } from './CategoryEntry'
import { CountingPicture } from './CountingPicture'
import { DistrictToken } from './DistrictToken'
import { Icon } from './icons'
import { NumberField } from './NumberField'
import { t } from '../i18n'

interface Props {
  playerIds: string[]
  inputs: GameInputs
  onCategory: (playerId: string, category: CategoryId, input: CategoryInput) => void
  onStones: (playerId: string, stones: Entry) => void
}

/** Every category on one page. Used for the overview and for editing saved games. */
export function ScoreSheet({ playerIds, inputs, onCategory, onStones }: Props) {
  const { playerById } = useApp()
  const results = rankPlayers(playerIds, inputs)
  const of = (id: string) => inputs[id] ?? emptyInputs()
  return (
    <>
      <div className="slab sticky top-0 z-10 mb-4 flex divide-x divide-line" aria-label={t('Running totals')}>
        {playerIds.map((id) => (
          <div key={id} className="min-w-0 flex-1 p-2 text-center">
            <div className="truncate text-sm">{playerById(id).name}</div>
            <div className="num text-2xl leading-none" data-testid={`total-${playerById(id).name}`}>
              {results.find((r) => r.playerId === id)?.total}
            </div>
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {CATEGORY_IDS.map((category) => {
          const { name, rule } = CATEGORIES[category]
          return (
            <Group key={category} id={category} name={name} rule={rule}>
              <div className={`${ROW} text-sm text-ink-soft`} aria-hidden="true">
                <span />
                <span className="flex flex-col items-center">
                  <DistrictToken id={category} plaza />{t('Stars')}</span>
                <span />
                <span className="flex flex-col items-center">
                  <DistrictToken id={category} />{t('Value')}</span>
                <span className="text-right">{t('Points')}</span>
              </div>
              {playerIds.map((id) => {
                const player = playerById(id)
                const input = of(id).categories[category]
                return (
                  <div key={id} className={ROW}>
                    <PlayerName id={id} />
                    <NumberField
                      max={MAX_STARS}
                      label={t('{name} {category} plaza stars', { name: player.name, category: name })}
                      value={input.stars}
                      onChange={(stars) => onCategory(id, category, { ...input, stars })}
                    />
                    <span aria-hidden="true">×</span>
                    <NumberField
                      label={t('{name} {category} district value', { name: player.name, category: name })}
                      value={input.value}
                      onChange={(value) => onCategory(id, category, { ...input, value, levels: null })}
                    />
                    <span className="num text-right text-2xl">{categoryScore(input)}</span>
                  </div>
                )
              })}
            </Group>
          )
        })}
        <Group id="stones" name={STONES.name} rule={STONES.rule}>
          {playerIds.map((id) => (
            <div key={id} className={ROW}>
              <PlayerName id={id} />
              <span />
              <span />
              <NumberField
                label={t('{name} stones', { name: playerById(id).name })}
                value={of(id).stones}
                onChange={(stones) => onStones(id, stones)}
              />
              <span className="num text-right text-2xl">{of(id).stones ?? 0}</span>
            </div>
          ))}
        </Group>
      </div>
    </>
  )
}

const ROW = 'grid grid-cols-[minmax(0,1fr)_3.75rem_0.75rem_4.25rem_2.75rem] items-center gap-2'

function PlayerName({ id }: { id: string }) {
  const player = useApp().playerById(id)
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Avatar player={player} className="size-7 text-sm" />
      <span className="truncate">{player.name}</span>
    </span>
  )
}

function Group({
  id,
  name,
  rule,
  children,
}: {
  id: CategoryId | 'stones'
  name: string
  rule: string
  children: ReactNode
}) {
  return (
    <section className={`slab cat-${id} overflow-hidden`}>
      <header className="flex items-center gap-3 bg-(--cat) px-3 py-2 text-(--on-cat)">
        <Icon name={id} />
        <div className="min-w-0 flex-1">
          <h2 className="leading-tight">{name}</h2>
          <p className="text-sm">{rule}</p>
        </div>
        <CountingPicture id={id} className="w-22" />
      </header>
      <div className="space-y-2 p-3">{children}</div>
    </section>
  )
}

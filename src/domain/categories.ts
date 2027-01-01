import { CATEGORY_IDS, type CategoryId } from './types'
import { lazy, t } from '../i18n'

export interface CategoryInfo {
  name: string
  /** The placement condition, phrased as what to count. */
  rule: string
  hint?: string
}

export const CATEGORIES: Record<CategoryId, CategoryInfo> = lazy({
  houses: {
    name: 'Houses',
    rule: 'Count only the largest connected group of houses.',
    hint: 'Your starting tile already has a house plaza, so include its star.',
  },
  markets: { name: 'Markets', rule: 'Count markets that touch no other market.' },
  barracks: { name: 'Barracks', rule: 'Count barracks on the edge of the city.' },
  temples: { name: 'Temples', rule: 'Count temples that are completely surrounded.' },
  gardens: { name: 'Gardens', rule: 'Count every garden. There is no placement condition.' },
})

export const STONES = lazy({ name: 'Stones', rule: 'Each stone left in your supply is worth 1 point.' })

export type StepId = 'players' | CategoryId | 'stones' | 'results'

export const STEPS: { id: StepId; name: string }[] = [
  { id: 'players', get name() { return t('Players') } },
  ...CATEGORY_IDS.map((id) => ({ id, get name() { return CATEGORIES[id].name } })),
  { id: 'stones', get name() { return STONES.name } },
  { id: 'results', get name() { return t('Results') } },
]

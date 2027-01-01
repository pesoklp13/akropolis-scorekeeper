import { isBereOver } from './bere'
import { STEPS } from './categories'
import { isHotOver } from './hot'
import { GAME_NAMES } from './kinds'
import { titleKey } from './library'
import { isPointsOver, roundName } from './points'
import type { Lineup } from './teams'
import type { AppData, GameKind } from './types'
import { t } from '../i18n'

export interface Unfinished {
  kind: GameKind
  /** Its place in the library, or empty for a game without a title. */
  key: string
  name: string
  lineup: Lineup
  /** How far the game is, or empty. */
  progress: string
  /** Where it continues. */
  path: string
  setId: string | null
}

/** Games that were started and not saved yet. At most one of each kind. */
export function unfinishedGames(data: AppData): Unfinished[] {
  const { draft, bereDraft, hotDraft, gaudiDraft, riversDraft, pointsDraft, winnerDraft } = data
  const own = (kind: GameKind, lineup: Lineup, progress: string, path: string): Unfinished => ({
    kind, key: kind, name: GAME_NAMES[kind], lineup, progress, path, setId: null,
  })
  const over = t('finished but not saved')
  const games: Unfinished[] = []
  if (draft) games.push(own('akropolis', draft, t('at {step}', { step: STEPS[draft.step].name.toLowerCase() }), '/game'))
  if (bereDraft) {
    const done = isBereOver(bereDraft)
    games.push(own('bere', bereDraft, done ? over : t('at round {n}', { n: bereDraft.rounds.length + 1 }), done ? '/bere/results' : '/bere'))
  }
  if (hotDraft) games.push(own('hot', hotDraft, isHotOver(hotDraft) ? over : t('at race {n}', { n: hotDraft.races.length + 1 }), '/hot'))
  if (gaudiDraft) games.push(own('gaudi', gaudiDraft, '', '/gaudi'))
  if (riversDraft) games.push(own('rivers', riversDraft, '', '/rivers'))
  if (pointsDraft) {
    const { title, parts, rounds, setId } = pointsDraft
    const done = isPointsOver(pointsDraft)
    const at = parts ? roundName(parts, rounds.length) : t('round {n}', { n: rounds.length + 1 })
    games.push({
      kind: 'points', key: titleKey(title), name: title.trim() || t('Points game'), lineup: pointsDraft,
      progress: done ? over : t('at {step}', { step: at }), path: done ? '/points/results' : '/points', setId,
    })
  }
  if (winnerDraft) {
    const { title, setId } = winnerDraft
    games.push({
      kind: 'winner', key: titleKey(title), name: title.trim() || t('Winner game'), lineup: winnerDraft,
      progress: '', path: '/winner', setId,
    })
  }
  return games
}

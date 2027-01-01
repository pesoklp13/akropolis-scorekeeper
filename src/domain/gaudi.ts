import { winnersOf } from './scoring'
import type { Entry, GaudiGame, GaudiInput } from './types'
import { lazy, t } from '../i18n'

export const TRACKS = ['nature', 'catalonia', 'religion'] as const
export type Track = (typeof TRACKS)[number]
export const TRACK_NAMES = lazy({ nature: 'Nature', catalonia: 'Catalonia', religion: 'Religion' })
/** By size, biggest first. The biggest one never counts. */
export const GROUP_NAMES = lazy(['Biggest group', 'Second group', 'Third group'])

export const emptyGaudiInput = (): GaudiInput => ({
  tracks: { nature: null, catalonia: null, religion: null },
  groups: [null, null, null],
})

/** How often each place counts, from the least advanced track up and from the biggest group down. */
const WEIGHTS = {
  casual: { tracks: [1, 1, 0], groups: [0, 1, 1] },
  expert: { tracks: [2, 1, 0], groups: [0, 1, 2] },
}

export interface Counted {
  value: number
  /** 0 when it doesn't count, 2 when it counts double. */
  weight: number
}

export interface GaudiScore {
  tracks: Record<Track, Counted>
  /** Biggest first, whatever the order they were entered in. */
  groups: Counted[]
  total: number
  /** The most advanced track breaks ties. */
  furthest: number
}

export function scoreGaudi({ tracks, groups }: GaudiInput, expert: boolean): GaudiScore {
  const weights = WEIGHTS[expert ? 'expert' : 'casual']
  const byProgress = [...TRACKS].sort((a, b) => (tracks[a] ?? 0) - (tracks[b] ?? 0))
  const countedTracks = Object.fromEntries(
    TRACKS.map((track) => [track, { value: tracks[track] ?? 0, weight: weights.tracks[byProgress.indexOf(track)] }]),
  ) as Record<Track, Counted>
  const countedGroups = groups
    .map((tiles) => tiles ?? 0)
    .sort((a, b) => b - a)
    .map((value, index) => ({ value, weight: weights.groups[index] }))
  return {
    tracks: countedTracks,
    groups: countedGroups,
    total: [...Object.values(countedTracks), ...countedGroups].reduce((sum, c) => sum + c.value * c.weight, 0),
    furthest: countedTracks[byProgress[2]].value,
  }
}

/** Highest total wins. A tie goes to the most advanced track, and players level on both share the rank. */
export function rankGaudi(
  playerIds: readonly string[],
  inputs: Record<string, GaudiInput>,
  expert: boolean,
): GaudiGame['results'] {
  const scored = playerIds.map((playerId) => {
    const { total, furthest } = scoreGaudi(inputs[playerId] ?? emptyGaudiInput(), expert)
    return { playerId, total, furthest }
  })
  return scored
    .map((result) => ({
      ...result,
      rank:
        1 +
        scored.filter(
          (other) => other.total > result.total || (other.total === result.total && other.furthest > result.furthest),
        ).length,
    }))
    .sort((a, b) => a.rank - b.rank)
}

const entriesOf = (input: GaudiInput = emptyGaudiInput()): Entry[] => [...Object.values(input.tracks), ...input.groups]

/** Number of values that were left blank for the given players. */
export const missingGaudi = (playerIds: readonly string[], inputs: Record<string, GaudiInput>): number =>
  playerIds.flatMap((id) => entriesOf(inputs[id])).filter((entry) => entry === null).length

type GaudiCore = Pick<GaudiGame, 'id' | 'completedAt' | 'updatedAt' | 'playerIds' | 'expert'>

/** The only place finished games are built, so stored results always match their inputs. */
export function buildGaudiGame(core: GaudiCore, inputs: Record<string, GaudiInput>): GaudiGame {
  const finalInputs = Object.fromEntries(
    core.playerIds.map((id): [string, GaudiInput] => {
      const { tracks, groups } = inputs[id] ?? emptyGaudiInput()
      return [
        id,
        {
          tracks: { nature: tracks.nature ?? 0, catalonia: tracks.catalonia ?? 0, religion: tracks.religion ?? 0 },
          groups: groups.map((tiles) => tiles ?? 0),
        },
      ]
    }),
  )
  const results = rankGaudi(core.playerIds, finalInputs, core.expert)
  return {
    id: core.id,
    completedAt: core.completedAt,
    updatedAt: core.updatedAt,
    playerIds: core.playerIds,
    expert: core.expert,
    inputs: finalInputs,
    results,
    winnerIds: winnersOf(results),
  }
}

/** What a player entered, for shared text. */
export const gaudiDetail =
  ({ inputs, expert }: Pick<GaudiGame, 'inputs' | 'expert'>) =>
  (playerId: string): string => {
    const { tracks, groups } = scoreGaudi(inputs[playerId] ?? emptyGaudiInput(), expert)
    return [
      ...TRACKS.map((track) => `${TRACK_NAMES[track]} ${tracks[track].value}`),
      t('color groups {groups}', { groups: groups.map((g) => g.value).join('/') }),
    ].join(', ')
  }

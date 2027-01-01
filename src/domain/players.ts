import { allGames } from './kinds'
import type { AppData, Player } from './types'
import { t } from '../i18n'

export const PLAYER_COLORS = [
  { get name() { return t('Blue') }, value: '#2563a8' },
  { get name() { return t('Red') }, value: '#b8342d' },
  { get name() { return t('Green') }, value: '#2c7a40' },
  { get name() { return t('Purple') }, value: '#73409a' },
  { get name() { return t('Yellow') }, value: '#f4bd1e' },
  { get name() { return t('Brown') }, value: '#a35c00' },
  { get name() { return t('Teal') }, value: '#0c7580' },
  { get name() { return t('Pink') }, value: '#b02e72' },
  { get name() { return t('Gray') }, value: '#55606a' },
  { get name() { return t('Olive') }, value: '#6b6a12' },
  { get name() { return t('Indigo') }, value: '#4a4fb5' },
]

/** The text color that reads best on a player color: white, or dark ink on light colors. */
export function textOn(color: string): string {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(color.slice(start, start + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  // Above this luminance, #1c2a38 has more contrast than white.
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2215 ? '#1c2a38' : '#ffffff'
}

export const PLAYER_SYMBOLS = ['Α', 'Γ', 'Δ', 'Θ', 'Λ', 'Ξ', 'Π', 'Σ', 'Φ', 'Ψ', 'Ω']

/** First color not already used by an active player. */
export const nextColor = (players: readonly Player[]): string => {
  const used = new Set(players.filter((p) => !p.archived).map((p) => p.color))
  const free = PLAYER_COLORS.find((c) => !used.has(c.value))
  return (free ?? PLAYER_COLORS[players.length % PLAYER_COLORS.length]).value
}

/** Whether a saved or unfinished game still needs this player's profile. */
export const isInAnyGame = (
  data: Pick<
    AppData,
    | 'sets'
    | 'games' | 'draft' | 'bereGames' | 'bereDraft' | 'hotGames' | 'hotDraft' | 'gaudiGames' | 'gaudiDraft' | 'riversGames' | 'riversDraft' | 'pointsGames' | 'pointsDraft' | 'winnerGames' | 'winnerDraft'
  >,
  id: string,
): boolean => 
  [
    ...allGames(data),
    data.draft,
    data.bereDraft,
    data.hotDraft,
    data.gaudiDraft,
    data.riversDraft,
    data.pointsDraft,
    data.winnerDraft,
    ...data.sets,
  ].some((g) => g?.playerIds.includes(id))

const sameName = (a: string, b: string) => a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase()

/** The removed player with this name, if there is one. */
export const removedPlayer = (name: string, players: readonly Player[]): Player | undefined =>
  players.find((p) => p.archived && sameName(p.name, name))

/** Returns a message when the name can't be used, otherwise `null`. */
export function nameProblem(
  name: string,
  players: readonly Player[],
  ownId: string | null = null,
): string | null {
  if (!name.trim()) return t('Enter a name.')
  const clashes = players.filter((p) => p.id !== ownId && sameName(p.name, name))
  const clash = clashes.find((p) => !p.archived) ?? clashes[0]
  // A new player with the name of a removed one brings that player back.
  if (!clash || (clash.archived && ownId === null)) return null
  return clash.archived
    ? t('{name} is the name of a removed player. Choose another name.', { name: clash.name })
    : t('There is already a player called {name}.', { name: clash.name })
}

export const newId = (): string =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
        b.toString(16).padStart(2, '0'),
      ).join('')

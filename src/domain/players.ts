import type { AppData, Player } from './types'

export const PLAYER_COLORS = [
  { name: 'Blue', value: '#2563a8' },
  { name: 'Red', value: '#b8342d' },
  { name: 'Green', value: '#2c7a40' },
  { name: 'Purple', value: '#73409a' },
  { name: 'Yellow', value: '#f4bd1e' },
  { name: 'Brown', value: '#a35c00' },
  { name: 'Teal', value: '#0c7580' },
  { name: 'Pink', value: '#b02e72' },
  { name: 'Gray', value: '#55606a' },
  { name: 'Olive', value: '#6b6a12' },
  { name: 'Indigo', value: '#4a4fb5' },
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
  { games, draft, bereGames, bereDraft }: Pick<AppData, 'games' | 'draft' | 'bereGames' | 'bereDraft'>,
  id: string,
): boolean => [...games, ...bereGames, draft, bereDraft].some((g) => g?.playerIds.includes(id))

/** Returns a message when the name can't be used, otherwise `null`. */
export function nameProblem(
  name: string,
  players: readonly Player[],
  ownId: string | null = null,
): string | null {
  const wanted = name.trim().toLocaleLowerCase()
  if (!wanted) return 'Enter a name.'
  const clash = players.find((p) => p.id !== ownId && p.name.toLocaleLowerCase() === wanted)
  if (!clash) return null
  return clash.archived
    ? `${clash.name} is a removed player. Restore them from Players.`
    : `There is already a player called ${clash.name}.`
}

export const newId = (): string =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
        b.toString(16).padStart(2, '0'),
      ).join('')

import type { Player } from './types'

export const PLAYER_COLORS = [
  '#2563a8', '#b8342d', '#2c7a40', '#73409a', '#a35c00',
  '#0c7580', '#b02e72', '#55606a', '#6b6a12', '#4a4fb5',
]

export const PLAYER_SYMBOLS = ['Α', 'Γ', 'Δ', 'Θ', 'Λ', 'Ξ', 'Π', 'Σ', 'Φ', 'Ψ', 'Ω']

/** First color not already used by an active player. */
export const nextColor = (players: readonly Player[]): string => {
  const used = new Set(players.filter((p) => !p.archived).map((p) => p.color))
  return PLAYER_COLORS.find((c) => !used.has(c)) ?? PLAYER_COLORS[players.length % PLAYER_COLORS.length]
}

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
    ? `${clash.name} is an archived player. Restore them from Players.`
    : `There is already a player called ${clash.name}.`
}

export const newId = (): string =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
        b.toString(16).padStart(2, '0'),
      ).join('')

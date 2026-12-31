import { buildGame, completeDraft } from '../domain/games'
import { isInAnyGame } from '../domain/players'
import { emptyInputs } from '../domain/scoring'
import type {
  AppData,
  CategoryId,
  CategoryInput,
  Entry,
  GameDraft,
  GameInputs,
  Player,
  Preferences,
} from '../domain/types'

export type Action =
  | { type: 'addPlayer'; player: Player }
  | {
      type: 'updatePlayer'
      id: string
      patch: Partial<Pick<Player, 'name' | 'color' | 'symbol' | 'archived'>>
      now: string
    }
  | { type: 'removePlayer'; id: string; now: string }
  | { type: 'startDraft'; id: string; playerIds: string[]; now: string }
  | { type: 'setDraftPlayers'; playerIds: string[] }
  | { type: 'setCategory'; playerId: string; category: CategoryId; input: CategoryInput }
  | { type: 'setStones'; playerId: string; stones: Entry }
  | { type: 'setStep'; step: number }
  | { type: 'setDraftNotes'; notes: string }
  | { type: 'discardDraft' }
  | { type: 'saveDraft'; now: string }
  | { type: 'updateGame'; id: string; inputs: GameInputs; notes: string; now: string }
  | { type: 'deleteGame'; id: string }
  | { type: 'setPreferences'; patch: Partial<Preferences> }
  | { type: 'replaceData'; data: AppData }

export const withCategory = (
  inputs: GameInputs,
  playerId: string,
  category: CategoryId,
  input: CategoryInput,
): GameInputs => {
  const player = inputs[playerId] ?? emptyInputs()
  return {
    ...inputs,
    [playerId]: { ...player, categories: { ...player.categories, [category]: input } },
  }
}

export const withStones = (inputs: GameInputs, playerId: string, stones: Entry): GameInputs => ({
  ...inputs,
  [playerId]: { ...(inputs[playerId] ?? emptyInputs()), stones },
})

const inputsFor = (playerIds: readonly string[], existing: GameInputs = {}): GameInputs => ({
  ...existing,
  ...Object.fromEntries(playerIds.map((id) => [id, existing[id] ?? emptyInputs()])),
})

const editDraft = (state: AppData, edit: (draft: GameDraft) => GameDraft): AppData =>
  state.draft ? { ...state, draft: edit(state.draft) } : state

export function reducer(state: AppData, action: Action): AppData {
  switch (action.type) {
    case 'addPlayer':
      return { ...state, players: [...state.players, action.player] }
    case 'updatePlayer':
      return {
        ...state,
        players: state.players.map((p) =>
          p.id === action.id ? { ...p, ...action.patch, updatedAt: action.now } : p,
        ),
      }
    case 'removePlayer': {
      // Games refer to players by id, so anyone who appears in one is only hidden.
      if (isInAnyGame(state, action.id)) {
        return reducer(state, {
          type: 'updatePlayer', id: action.id, patch: { archived: true }, now: action.now,
        })
      }
      return {
        ...state,
        players: state.players.filter((p) => p.id !== action.id),
        preferences: {
          ...state.preferences,
          lastPlayerIds: state.preferences.lastPlayerIds.filter((id) => id !== action.id),
        },
      }
    }
    case 'startDraft':
      return {
        ...state,
        draft: {
          id: action.id,
          startedAt: action.now,
          playerIds: action.playerIds,
          inputs: inputsFor(action.playerIds),
          step: 1,
          notes: '',
        },
        preferences: { ...state.preferences, lastPlayerIds: action.playerIds },
      }
    case 'setDraftPlayers':
      return {
        ...editDraft(state, (draft) => ({
          ...draft,
          playerIds: action.playerIds,
          inputs: inputsFor(action.playerIds, draft.inputs),
        })),
        preferences: { ...state.preferences, lastPlayerIds: action.playerIds },
      }
    case 'setCategory':
      return editDraft(state, (draft) => ({
        ...draft,
        inputs: withCategory(draft.inputs, action.playerId, action.category, action.input),
      }))
    case 'setStones':
      return editDraft(state, (draft) => ({
        ...draft,
        inputs: withStones(draft.inputs, action.playerId, action.stones),
      }))
    case 'setStep':
      return editDraft(state, (draft) => ({ ...draft, step: action.step }))
    case 'setDraftNotes':
      return editDraft(state, (draft) => ({ ...draft, notes: action.notes }))
    case 'discardDraft':
      return { ...state, draft: null }
    case 'saveDraft': {
      // Saving clears the draft, so a second press finds nothing to save.
      if (!state.draft) return state
      const game = completeDraft(state.draft, action.now)
      return {
        ...state,
        draft: null,
        games: [...state.games.filter((g) => g.id !== game.id), game],
      }
    }
    case 'updateGame':
      return {
        ...state,
        games: state.games.map((g) =>
          g.id === action.id
            ? buildGame({ ...g, notes: action.notes.trim(), updatedAt: action.now }, action.inputs)
            : g,
        ),
      }
    case 'deleteGame':
      return { ...state, games: state.games.filter((g) => g.id !== action.id) }
    case 'setPreferences':
      return { ...state, preferences: { ...state.preferences, ...action.patch } }
    case 'replaceData':
      return action.data
  }
}

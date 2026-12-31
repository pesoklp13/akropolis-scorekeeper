import { buildBereGame, finalizeRound, isBlankRound } from '../domain/bere'
import { buildGame, completeDraft } from '../domain/games'
import { buildHotGame, isHotOver, isRaceComplete, newRace, withHotPlayers } from '../domain/hot'
import { isInAnyGame } from '../domain/players'
import { emptyInputs } from '../domain/scoring'
import type {
  AppData,
  BereDraft,
  BereRound,
  CategoryId,
  CategoryInput,
  Entry,
  GameDraft,
  GameInputs,
  HotDraft,
  HotMode,
  HotRace,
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
  | { type: 'startBere'; id: string; playerIds: string[]; limit: number; now: string }
  | { type: 'setBereEntry'; playerId: string; points: Entry }
  | { type: 'setBereLimit'; limit: number }
  | { type: 'setBerePlayers'; playerIds: string[] }
  | { type: 'addBereRound' }
  | { type: 'updateBereRound'; index: number; round: BereRound }
  | { type: 'discardBere' }
  | { type: 'saveBere'; now: string }
  | { type: 'updateBereGame'; id: string; rounds: BereRound[]; now: string }
  | { type: 'startHot'; id: string; playerIds: string[]; mode: HotMode; now: string }
  | { type: 'setHotEntry'; race: HotRace }
  | { type: 'setHotPlayers'; playerIds: string[] }
  | { type: 'addHotRace' }
  | { type: 'updateHotRaces'; races: HotRace[] }
  | { type: 'discardHot' }
  | { type: 'saveHot'; now: string }
  | { type: 'updateHotGame'; id: string; races: HotRace[]; now: string }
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

const editBere = (state: AppData, edit: (draft: BereDraft) => BereDraft): AppData =>
  state.bereDraft ? { ...state, bereDraft: edit(state.bereDraft) } : state

const editHot = (state: AppData, edit: (draft: HotDraft) => HotDraft): AppData =>
  state.hotDraft ? { ...state, hotDraft: edit(state.hotDraft) } : state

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
          lastBerePlayerIds: state.preferences.lastBerePlayerIds.filter((id) => id !== action.id),
          lastHotPlayerIds: state.preferences.lastHotPlayerIds.filter((id) => id !== action.id),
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
        preferences: {
          ...state.preferences,
          lastPlayerIds: action.playerIds,
          lastGame: 'akropolis',
        },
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
      return {
        ...state,
        games: state.games.filter((g) => g.id !== action.id),
        bereGames: state.bereGames.filter((g) => g.id !== action.id),
        hotGames: state.hotGames.filter((g) => g.id !== action.id),
      }
    case 'startBere':
      return {
        ...state,
        bereDraft: {
          id: action.id,
          startedAt: action.now,
          playerIds: action.playerIds,
          limit: action.limit,
          rounds: [],
          entry: {},
        },
        preferences: {
          ...state.preferences,
          lastBerePlayerIds: action.playerIds,
          lastGame: 'bere',
        },
      }
    case 'setBereEntry':
      return editBere(state, (draft) => ({
        ...draft,
        entry: { ...draft.entry, [action.playerId]: action.points },
      }))
    case 'setBereLimit':
      return editBere(state, (draft) => ({ ...draft, limit: action.limit }))
    case 'setBerePlayers':
      return {
        ...editBere(state, (draft) => ({
          ...draft,
          playerIds: action.playerIds,
          // Points of players who left stay in the rounds, so adding them again restores them.
          rounds: draft.rounds.map((round) => ({ ...round, ...finalizeRound(action.playerIds, round) })),
        })),
        preferences: { ...state.preferences, lastBerePlayerIds: action.playerIds },
      }
    case 'addBereRound':
      // Adding clears the entry, so a second press finds nothing to add.
      return editBere(state, (draft) =>
        isBlankRound(draft.playerIds, draft.entry)
          ? draft
          : {
              ...draft,
              rounds: [...draft.rounds, finalizeRound(draft.playerIds, draft.entry)],
              entry: {},
            },
      )
    case 'updateBereRound':
      return editBere(state, (draft) => ({
        ...draft,
        rounds: draft.rounds.map((round, index) =>
          index === action.index ? { ...round, ...finalizeRound(draft.playerIds, action.round) } : round,
        ),
      }))
    case 'discardBere':
      return { ...state, bereDraft: null }
    case 'saveBere': {
      const draft = state.bereDraft
      if (!draft || draft.rounds.length === 0) return state
      const { id, playerIds, limit, rounds } = draft
      const game = buildBereGame(
        { id, completedAt: action.now, updatedAt: action.now, playerIds, limit },
        rounds,
      )
      return {
        ...state,
        bereDraft: null,
        bereGames: [...state.bereGames.filter((g) => g.id !== id), game],
      }
    }
    case 'updateBereGame':
      return {
        ...state,
        bereGames: state.bereGames.map((g) =>
          g.id === action.id ? buildBereGame({ ...g, updatedAt: action.now }, action.rounds) : g,
        ),
      }
    case 'startHot':
      return {
        ...state,
        hotDraft: {
          id: action.id,
          startedAt: action.now,
          playerIds: action.playerIds,
          mode: action.mode,
          races: [],
          entry: newRace(action.mode, action.playerIds.length),
        },
        preferences: { ...state.preferences, lastHotPlayerIds: action.playerIds, lastGame: 'hot' },
      }
    case 'setHotEntry':
      return editHot(state, (draft) => ({ ...draft, entry: action.race }))
    case 'setHotPlayers':
      return {
        ...editHot(state, (draft) => withHotPlayers(draft, action.playerIds)),
        preferences: { ...state.preferences, lastHotPlayerIds: action.playerIds },
      }
    case 'addHotRace':
      // Adding starts an empty race, so a second press finds nothing to add.
      return editHot(state, (draft) =>
        isHotOver(draft) || !isRaceComplete(draft.entry, draft.races.length)
          ? draft
          : {
              ...draft,
              races: [...draft.races, draft.entry],
              entry: newRace(draft.mode, draft.playerIds.length),
            },
      )
    case 'updateHotRaces':
      return editHot(state, (draft) => ({ ...draft, races: action.races }))
    case 'discardHot':
      return { ...state, hotDraft: null }
    case 'saveHot': {
      const draft = state.hotDraft
      if (!draft || !isHotOver(draft)) return state
      const { id, playerIds, mode, races } = draft
      const game = buildHotGame({ id, completedAt: action.now, updatedAt: action.now, playerIds, mode }, races)
      return {
        ...state,
        hotDraft: null,
        hotGames: [...state.hotGames.filter((g) => g.id !== id), game],
      }
    }
    case 'updateHotGame':
      return {
        ...state,
        hotGames: state.hotGames.map((g) =>
          g.id === action.id ? buildHotGame({ ...g, updatedAt: action.now }, action.races) : g,
        ),
      }
    case 'setPreferences':
      return { ...state, preferences: { ...state.preferences, ...action.patch } }
    case 'replaceData':
      return action.data
  }
}

import { buildBereGame, finalizeRound, isBlankRound } from '../domain/bere'
import { buildGame, completeDraft } from '../domain/games'
import { buildHotGame, isHotOver, isRaceComplete, newRace, withHotPlayers } from '../domain/hot'
import { isInAnyGame } from '../domain/players'
import { buildGaudiGame } from '../domain/gaudi'
import { buildRiversGame, noGoals } from '../domain/rivers'
import { buildPointsGame, isPointsOver } from '../domain/points'
import { emptyInputs } from '../domain/scoring'
import { fitTeams, sidesOf } from '../domain/teams'
import { buildWinnerGame } from '../domain/winner'
import { newTitles, titleKey } from '../domain/library'
import { MAX_LIBRARY } from '../domain/types'
import type {
  AppData,
  BereDraft,
  BereRound,
  CategoryId,
  CategoryInput,
  Entry,
  GameDraft,
  GameInputs,
  GameSet,
  HotDraft,
  HotMode,
  HotRace,
  LibraryEntry,
  Player,
  PlayerGroup,
  GaudiDraft,
  GaudiInput,
  RiversDraft,
  RiversGoals,
  RiversInput,
  PointsDraft,
  PointsRules,
  Team,
  Preferences,
  WinnerDraft,
} from '../domain/types'

export type Action =
  | { type: 'addPlayer'; player: Player }
  | {
      type: 'updatePlayer'
      id: string
      patch: Partial<Pick<Player, 'name' | 'color' | 'symbol' | 'favorite' | 'archived'>>
      now: string
    }
  | { type: 'removePlayer'; id: string; now: string }
  /** Adds the group, or replaces the one with the same id. */
  | { type: 'saveGroup'; group: PlayerGroup }
  | { type: 'deleteGroup'; id: string }
  /** Puts a player in exactly these groups. */
  | { type: 'setPlayerGroups'; id: string; groupIds: readonly string[]; now: string }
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
  | { type: 'startGaudi'; id: string; playerIds: string[]; expert: boolean; now: string }
  | { type: 'setGaudiDraft'; draft: GaudiDraft }
  | { type: 'discardGaudi' }
  | { type: 'saveGaudi'; now: string }
  | { type: 'updateGaudiGame'; id: string; expert: boolean; inputs: Record<string, GaudiInput>; now: string }
  | { type: 'startRivers'; id: string; playerIds: string[]; now: string }
  | { type: 'setRiversDraft'; draft: RiversDraft }
  | { type: 'discardRivers' }
  | { type: 'saveRivers'; now: string }
  | { type: 'updateRiversGame'; id: string; tribes: Record<string, RiversInput>; goals: RiversGoals; now: string }
  | { type: 'startPoints'; id: string; playerIds: string[]; teams?: Team[] | null; rules: PointsRules; setId?: string | null; now: string }
  | { type: 'setPointsDraft'; draft: PointsDraft }
  | { type: 'addPointsRound' }
  | { type: 'discardPoints' }
  | { type: 'savePoints'; now: string }
  | { type: 'updatePointsGame'; id: string; rules: PointsRules; rounds: BereRound[]; now: string }
  | { type: 'startWinner'; id: string; playerIds: string[]; teams?: Team[] | null; title: string; setId?: string | null; now: string }
  | { type: 'setWinnerDraft'; draft: WinnerDraft }
  | { type: 'discardWinner' }
  | { type: 'saveWinner'; now: string }
  | { type: 'updateWinnerGame'; id: string; title: string; winnerIds: string[]; now: string }
  | { type: 'startSet'; id: string; playerIds: string[]; title: string; now: string }
  | { type: 'updateSet'; id: string; patch: Partial<Pick<GameSet, 'title' | 'completedAt'>>; now: string }
  | { type: 'deleteSet'; id: string; now: string }
  /** Games that are already there stay as they are. */
  | { type: 'addToLibrary'; titles: readonly string[]; how: LibraryEntry['how']; now: string }
  /** Also renames the games played under the old title. */
  | { type: 'updateLibrary'; key: string; title: string; how: LibraryEntry['how']; now: string }
  | { type: 'removeFromLibrary'; key: string }
  | { type: 'toggleFavorite'; key: string }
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
        groups: state.groups.map((g) =>
          g.playerIds.includes(action.id)
            ? { ...g, playerIds: g.playerIds.filter((id) => id !== action.id), updatedAt: action.now }
            : g,
        ),
        preferences: {
          ...state.preferences,
          lastPlayerIds: state.preferences.lastPlayerIds.filter((id) => id !== action.id),
          lastBerePlayerIds: state.preferences.lastBerePlayerIds.filter((id) => id !== action.id),
          lastHotPlayerIds: state.preferences.lastHotPlayerIds.filter((id) => id !== action.id),
          lastGaudiPlayerIds: state.preferences.lastGaudiPlayerIds.filter((id) => id !== action.id),
          lastRiversPlayerIds: state.preferences.lastRiversPlayerIds.filter((id) => id !== action.id),
          lastPointsPlayerIds: state.preferences.lastPointsPlayerIds.filter((id) => id !== action.id),
          lastWinnerPlayerIds: state.preferences.lastWinnerPlayerIds.filter((id) => id !== action.id),
        },
      }
    }
    case 'saveGroup':
      return {
        ...state,
        groups: state.groups.some((g) => g.id === action.group.id)
          ? state.groups.map((g) => (g.id === action.group.id ? action.group : g))
          : [...state.groups, action.group],
      }
    case 'deleteGroup':
      return {
        ...state,
        groups: state.groups.filter((g) => g.id !== action.id),
        preferences: {
          ...state.preferences,
          favoriteGroupId: state.preferences.favoriteGroupId === action.id ? null : state.preferences.favoriteGroupId,
        },
      }
    case 'setPlayerGroups':
      return {
        ...state,
        groups: state.groups.map((g) => {
          const isIn = g.playerIds.includes(action.id)
          if (isIn === action.groupIds.includes(g.id)) return g
          const playerIds = isIn ? g.playerIds.filter((id) => id !== action.id) : [...g.playerIds, action.id]
          return { ...g, playerIds, updatedAt: action.now }
        }),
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
        gaudiGames: state.gaudiGames.filter((g) => g.id !== action.id),
        riversGames: state.riversGames.filter((g) => g.id !== action.id),
        pointsGames: state.pointsGames.filter((g) => g.id !== action.id),
        winnerGames: state.winnerGames.filter((g) => g.id !== action.id),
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
    case 'startGaudi':
      return {
        ...state,
        gaudiDraft: {
          id: action.id, startedAt: action.now, playerIds: action.playerIds, expert: action.expert, inputs: {},
        },
        preferences: { ...state.preferences, lastGaudiPlayerIds: action.playerIds, lastGame: 'gaudi' },
      }
    case 'setGaudiDraft':
      if (state.gaudiDraft?.id !== action.draft.id) return state
      return {
        ...state,
        gaudiDraft: action.draft,
        preferences: { ...state.preferences, lastGaudiPlayerIds: action.draft.playerIds },
      }
    case 'discardGaudi':
      return { ...state, gaudiDraft: null }
    case 'saveGaudi': {
      const draft = state.gaudiDraft
      if (!draft) return state
      const game = buildGaudiGame({ ...draft, completedAt: action.now, updatedAt: action.now }, draft.inputs)
      return {
        ...state,
        gaudiDraft: null,
        gaudiGames: [...state.gaudiGames.filter((g) => g.id !== game.id), game],
      }
    }
    case 'updateGaudiGame':
      return {
        ...state,
        gaudiGames: state.gaudiGames.map((g) =>
          g.id === action.id
            ? buildGaudiGame({ ...g, expert: action.expert, updatedAt: action.now }, action.inputs)
            : g,
        ),
      }
    case 'startRivers':
      return {
        ...state,
        riversDraft: { id: action.id, startedAt: action.now, playerIds: action.playerIds, tribes: {}, goals: noGoals() },
        preferences: { ...state.preferences, lastRiversPlayerIds: action.playerIds, lastGame: 'rivers' },
      }
    case 'setRiversDraft':
      if (state.riversDraft?.id !== action.draft.id) return state
      return {
        ...state,
        riversDraft: action.draft,
        preferences: { ...state.preferences, lastRiversPlayerIds: action.draft.playerIds },
      }
    case 'discardRivers':
      return { ...state, riversDraft: null }
    case 'saveRivers': {
      const draft = state.riversDraft
      if (!draft) return state
      const game = buildRiversGame({ ...draft, completedAt: action.now, updatedAt: action.now }, draft.tribes)
      return {
        ...state,
        riversDraft: null,
        riversGames: [...state.riversGames.filter((g) => g.id !== game.id), game],
      }
    }
    case 'updateRiversGame':
      return {
        ...state,
        riversGames: state.riversGames.map((g) =>
          g.id === action.id ? buildRiversGame({ ...g, goals: action.goals, updatedAt: action.now }, action.tribes) : g,
        ),
      }
    case 'startPoints':
      return {
        ...state,
        pointsDraft: {
          id: action.id,
          setId: action.setId ?? null,
          startedAt: action.now,
          playerIds: action.playerIds,
          teams: action.teams ?? null,
          ...action.rules,
          rounds: [],
          entry: {},
        },
        preferences: { ...state.preferences, lastPointsPlayerIds: action.playerIds, lastGame: 'points' },
      }
    case 'setPointsDraft': {
      if (state.pointsDraft?.id !== action.draft.id) return state
      const { playerIds, rounds } = action.draft
      const teams = action.draft.teams && fitTeams(action.draft.teams, playerIds)
      return {
        ...state,
        pointsDraft: {
          ...action.draft,
          teams,
          // Points of players who left stay in the rounds, so adding them again restores them.
          rounds: rounds.map((round) => ({ ...round, ...finalizeRound(sidesOf({ playerIds, teams }), round) })),
        },
        preferences: { ...state.preferences, lastPointsPlayerIds: playerIds },
      }
    }
    case 'addPointsRound': {
      // Adding clears the entry, so a second press finds nothing to add.
      const draft = state.pointsDraft
      if (!draft) return state
      // Nobody has to score in a part, but there is an end to them.
      if (draft.parts ? isPointsOver(draft) : isBlankRound(sidesOf(draft), draft.entry)) return state
      const rounds = [...draft.rounds, finalizeRound(sidesOf(draft), draft.entry)]
      return { ...state, pointsDraft: { ...draft, rounds, entry: {} } }
    }
    case 'discardPoints':
      return { ...state, pointsDraft: null }
    case 'savePoints': {
      const draft = state.pointsDraft
      if (!draft || draft.rounds.length === 0) return state
      const game = buildPointsGame({ ...draft, completedAt: action.now, updatedAt: action.now }, draft.rounds)
      return {
        ...state,
        pointsDraft: null,
        pointsGames: [...state.pointsGames.filter((g) => g.id !== game.id), game],
      }
    }
    case 'updatePointsGame':
      return {
        ...state,
        pointsGames: state.pointsGames.map((g) =>
          g.id === action.id ? buildPointsGame({ ...g, ...action.rules, updatedAt: action.now }, action.rounds) : g,
        ),
      }
    case 'startWinner':
      return {
        ...state,
        winnerDraft: {
          id: action.id,
          setId: action.setId ?? null,
          startedAt: action.now,
          playerIds: action.playerIds,
          teams: action.teams ?? null,
          title: action.title,
          winnerIds: [],
        },
        preferences: { ...state.preferences, lastWinnerPlayerIds: action.playerIds, lastGame: 'winner' },
      }
    case 'setWinnerDraft': {
      if (state.winnerDraft?.id !== action.draft.id) return state
      const { playerIds, winnerIds } = action.draft
      const teams = action.draft.teams && fitTeams(action.draft.teams, playerIds)
      const sides = sidesOf({ playerIds, teams })
      return {
        ...state,
        winnerDraft: { ...action.draft, teams, winnerIds: winnerIds.filter((id) => sides.includes(id)) },
        preferences: { ...state.preferences, lastWinnerPlayerIds: playerIds },
      }
    }
    case 'discardWinner':
      return { ...state, winnerDraft: null }
    case 'saveWinner': {
      const draft = state.winnerDraft
      if (!draft || draft.winnerIds.length === 0) return state
      const game = buildWinnerGame({ ...draft, completedAt: action.now, updatedAt: action.now }, draft.winnerIds)
      return {
        ...state,
        winnerDraft: null,
        winnerGames: [...state.winnerGames.filter((g) => g.id !== game.id), game],
      }
    }
    case 'updateWinnerGame':
      return {
        ...state,
        winnerGames: state.winnerGames.map((g) =>
          g.id === action.id
            ? buildWinnerGame({ ...g, title: action.title, updatedAt: action.now }, action.winnerIds)
            : g,
        ),
      }
    case 'startSet': {
      const { id, title, playerIds, now } = action
      const set: GameSet = { id, title, startedAt: now, updatedAt: now, completedAt: null, playerIds }
      return { ...state, sets: [...state.sets, set] }
    }
    case 'updateSet':
      return {
        ...state,
        sets: state.sets.map((s) => (s.id === action.id ? { ...s, ...action.patch, updatedAt: action.now } : s)),
      }
    case 'deleteSet': {
      // The games stay in the history, on their own.
      const release = <T extends { setId: string | null; updatedAt: string }>(game: T): T =>
        game.setId === action.id ? { ...game, setId: null, updatedAt: action.now } : game
      const { pointsDraft, winnerDraft } = state
      return {
        ...state,
        sets: state.sets.filter((s) => s.id !== action.id),
        pointsGames: state.pointsGames.map(release),
        winnerGames: state.winnerGames.map(release),
        pointsDraft: pointsDraft?.setId === action.id ? { ...pointsDraft, setId: null } : pointsDraft,
        winnerDraft: winnerDraft?.setId === action.id ? { ...winnerDraft, setId: null } : winnerDraft,
      }
    }
    case 'addToLibrary': {
      const known = new Set(state.library.map((entry) => entry.id))
      const added = newTitles(action.titles, known).map((title) => ({
        id: titleKey(title), title, how: action.how, createdAt: action.now, updatedAt: action.now,
      }))
      return { ...state, library: [...state.library, ...added].slice(0, MAX_LIBRARY) }
    }
    case 'updateLibrary': {
      const { key, title, how, now } = action
      const id = titleKey(title)
      const retitled = <T extends { title: string }>(x: T): T => (titleKey(x.title) === key ? { ...x, title } : x)
      const saved = <T extends { title: string; updatedAt: string }>(x: T): T =>
        titleKey(x.title) === key && x.title !== title ? { ...x, title, updatedAt: now } : x
      const createdAt = state.library.find((entry) => entry.id === key)?.createdAt ?? now
      return {
        ...state,
        library: [
          ...state.library.filter((entry) => entry.id !== key && entry.id !== id),
          { id, title, how, createdAt, updatedAt: now },
        ],
        favorites: [...new Set(state.favorites.map((favorite) => (favorite === key ? id : favorite)))],
        pointsGames: state.pointsGames.map(saved),
        winnerGames: state.winnerGames.map(saved),
        pointsDraft: state.pointsDraft && retitled(state.pointsDraft),
        winnerDraft: state.winnerDraft && retitled(state.winnerDraft),
      }
    }
    case 'removeFromLibrary':
      return {
        ...state,
        library: state.library.filter((entry) => entry.id !== action.key),
        favorites: state.favorites.filter((key) => key !== action.key),
      }
    case 'toggleFavorite':
      return {
        ...state,
        favorites: state.favorites.includes(action.key)
          ? state.favorites.filter((key) => key !== action.key)
          : [action.key, ...state.favorites],
      }
    case 'setPreferences':
      return { ...state, preferences: { ...state.preferences, ...action.patch } }
    case 'replaceData':
      return action.data
  }
}

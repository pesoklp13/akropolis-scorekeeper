import { useState } from 'react'
import { Avatar } from '../components/Avatar'
import { GroupForm } from '../components/GroupForm'
import { Icon, type IconName } from '../components/icons'
import { LimitField } from '../components/LimitField'
import { Choice } from '../components/Choice'
import { Cover } from '../components/Cover'
import { Segments } from '../components/Segments'
import { PlayerPicker } from '../components/PlayerPicker'
import { GaudiRules } from '../components/GaudiEntry'
import { TeamsField } from '../components/TeamsField'
import { PointsRulesField, TitleField } from '../components/PointsRulesField'
import { byNewest } from '../domain/games'
import { EVERYONE, groupFor } from '../domain/groups'
import { joinFewNames, joinNames, plural } from '../domain/format'
import { defaultMode } from '../domain/hot'
import { GAME_NAMES, isPointsGame, kindOf, lastPlayersOf, MOST_PLAYERS } from '../domain/kinds'
import { findItem, isOwnKind } from '../domain/library'
import { newId } from '../domain/players'
import { DEFAULT_RULES, rulesOf } from '../domain/points'
import { gamesInSet, setName } from '../domain/sets'
import { fitTeams } from '../domain/teams'
import {
  DEFAULT_BERE_LIMIT,
  MAX_TICKET_PLAYERS,
  MIN_PLAYERS,
  type GameKind,
  type HotMode,
  type Team,
} from '../domain/types'
import { useApp } from '../state/context'
import { HOW } from './AddGamesScreen'
import { useStartBere, useStartGame, useStartGaudi, useStartHot, useStartPoints, useStartRivers, useStartWinner } from '../state/useStartGame'
import { choices, t, type Key } from '../i18n'

const GAMES: { kind: GameKind; icon: IconName }[] = [
  { kind: 'akropolis', icon: 'temples' },
  { kind: 'bere', icon: 'bere' },
  { kind: 'hot', icon: 'hot' },
  { kind: 'gaudi', icon: 'gaudi' },
  { kind: 'rivers', icon: 'rivers' },
  { kind: 'points', icon: 'points' },
  { kind: 'winner', icon: 'winner' },
]

const MODES: { mode: HotMode; label: Key; hint: Key }[] = [
  { mode: 'tickets', label: 'Tickets', hint: 'Real tickets, {min} to {max} players' },
  { mode: 'pots', label: 'Shared pots', hint: 'No tickets, any number' },
]

const LINEUPS = choices([
  ['alone', 'Everyone alone'],
  ['teams', 'In teams'],
])

const LENGTHS = choices([
  ['one', 'One game'],
  ['set', 'A set of games'],
])

/** With `setId`, the new game joins that set. `gameKey` is a game of the library, or `points` or `winner`. */
export function NewGameScreen({ setId, gameKey = '' }: { setId?: string; gameKey?: string }) {
  const { data, dispatch, playerById } = useApp()
  const item = gameKey ? findItem(data, gameKey) : undefined
  const fixed = item && isOwnKind(item.key)
  const lastPlayed = item?.games.find(isPointsGame)
  const set = data.sets.find((s) => s.id === setId)
  const previous = set && gamesInSet(data, set.id).at(-1)
  const startGame = useStartGame()
  const startBere = useStartBere()
  const startHot = useStartHot()
  const startGaudi = useStartGaudi()
  const startRivers = useStartRivers()
  const startPoints = useStartPoints()
  const startWinner = useStartWinner()
  const [game, setGame] = useState<GameKind>(() => {
    const { lastGame } = data.preferences
    if (item) return item.kind
    if (gameKey === 'points' || gameKey === 'winner') return gameKey
    if (!set) return lastGame
    return previous ? kindOf(previous) : lastGame === 'winner' ? 'winner' : 'points'
  })
  const [chosen, setSelected] = useState<string[]>(previous?.playerIds ?? set?.playerIds ?? [])
  // Someone can be removed after they were chosen.
  const selected = chosen.filter((id) => !playerById(id).archived)
  const [limit, setLimit] = useState(DEFAULT_BERE_LIMIT)
  const [chosenTeams, setTeams] = useState<Team[] | null>(previous?.teams ?? null)

  const [expert, setExpert] = useState(false)
  const [rules, setRules] = useState(() => ({ ...(lastPlayed ? rulesOf(lastPlayed) : DEFAULT_RULES), title: item?.title ?? '' }))
  const [title, setTitle] = useState(item?.title ?? '')
  const [length, setLength] = useState<'one' | 'set'>('one')
  const [setTitleText, setSetTitleText] = useState('')
  const [chosenMode, setMode] = useState<HotMode>('tickets')

  const max = MOST_PLAYERS[game]
  const lastOf = (kind: GameKind) =>
    (item?.games[0]?.playerIds ?? lastPlayersOf(data.preferences, kind)).filter((id) => !playerById(id).archived)
  const last = lastOf(game)
  // Opens on the group that last played this.
  const [viewId, setViewId] = useState(() => groupFor(selected.length > 0 ? selected : last, data.groups))
  const [savingGroup, setSavingGroup] = useState(false)
  // People from several groups, or from none, can become a group of their own.
  const newGroup = selected.length > MIN_PLAYERS && groupFor(selected, data.groups) === EVERYONE
  const inProgress = {
    akropolis: data.draft && '#/game',
    bere: data.bereDraft && '#/bere',
    hot: data.hotDraft && '#/hot',
    gaudi: data.gaudiDraft && '#/gaudi',
    rivers: data.riversDraft && '#/rivers',
    points: data.pointsDraft && '#/points',
    winner: data.winnerDraft && '#/winner',
  }[game]
  // There are not enough tickets for a bigger group.
  const tooMany = selected.length > MAX_TICKET_PLAYERS
  const mode = tooMany ? defaultMode(selected.length) : chosenMode
  const enough = selected.length >= MIN_PLAYERS
  const needsParts = game === 'points' && rules.parts?.length === 0
  const label = game === 'akropolis' ? t('Score {n} players', { n: selected.length }) : t('Start game')
  const anyGame = game === 'points' || game === 'winner'
  const teams = anyGame && enough && chosenTeams ? fitTeams(chosenTeams, selected) : null
  const lineup = { playerIds: selected, teams }
  const lastInTeams = [...data.pointsGames, ...data.winnerGames].sort(byNewest).find((g) => g.teams)
  const lastTeams = lastInTeams?.playerIds.some((id) => playerById(id).archived) ? null : lastInTeams?.teams
  const start = () => {
    // The next game starts with the scorecard chosen now.
    if (item?.entry && anyGame && item.entry.how !== game) {
      dispatch({ type: 'updateLibrary', key: item.key, title: item.title, how: game, now: new Date().toISOString() })
    }
    const choice = set ? { id: set.id } : length === 'set' ? { id: newId(), title: setTitleText.trim() } : undefined
    if (game === 'bere') return startBere(selected, limit)
    if (game === 'hot') return startHot(selected, mode)
    if (game === 'gaudi') return startGaudi(selected, expert)
    if (game === 'rivers') return startRivers(selected)
    if (game === 'points') return startPoints(lineup, rules, choice)
    if (game === 'winner') return startWinner(lineup, title, choice)
    return startGame(selected)
  }

  return (
    <div className="mx-auto max-w-xl space-y-5 pb-36">
      <section>
        {item ? (
          <div className="flex items-center gap-4">
            <Cover game={item} className="size-18 rounded-xl" />
            <h1 className="min-w-0">{item.title}</h1>
          </div>
        ) : (
          <h1 className="mb-3">{set ? t('Next game in {name}', { name: setName(set) }) : t('What are you playing?')}</h1>
        )}
        {item && !fixed && (
          <div className="mt-4 space-y-2">
            <h2>{t('Score it by')}</h2>
            <Segments label={t('Score by')} options={HOW} value={game === 'winner' ? 'winner' : 'points'} onChange={setGame} />
          </div>
        )}
        {!item && <div className="grid grid-cols-3 gap-2">
          {GAMES.filter(({ kind }) => !set || kind === 'points' || kind === 'winner').map(({ kind, icon }) => (
            <button
              key={kind}
              aria-pressed={game === kind}
              className="btn min-h-19 flex-col gap-1 px-1 leading-tight"
              onClick={() => {
                setGame(kind)
                if (selected.length === 0) setViewId(groupFor(lastOf(kind), data.groups))
                setSelected(selected.slice(0, MOST_PLAYERS[kind]))
              }}
            >
              <Icon name={icon} className="size-7" />
              {GAME_NAMES[kind]}
            </button>
          ))}
        </div>}
        {!item && game === 'points' && <p className="mt-2 text-ink-soft">{t('For any game with points, counted in rounds or in named parts.')}</p>}
        {!item && game === 'winner' && <p className="mt-2 text-ink-soft">{t('For any game. You only mark who won.')}</p>}
      </section>
      {inProgress && (
        <a href={inProgress} className="btn w-full">{t('Resume the game in progress')}</a>
      )}
      <section>
        <h2>{t('Who is playing?')}</h2>
        <p className="mb-2 text-ink-soft">
          {t('Choose {min} to {max} players.', { min: MIN_PLAYERS, max })}
          {selected.length > 0 && ` ${t('{n} chosen.', { n: selected.length })}`}
        </p>
        {last.length >= MIN_PLAYERS && selected.length === 0 && (
          <button className="btn mb-2 w-full" onClick={() => setSelected(last)}>
            {t('Same as last time: {names}', { names: joinFewNames(last.map((id) => playerById(id).name)) })}
          </button>
        )}
        {anyGame && lastTeams && selected.length === 0 && (
          <button
            className="btn mb-2 h-auto w-full py-2"
            onClick={() => {
              setSelected(lastTeams.flatMap((team) => team.playerIds))
              setTeams(lastTeams)
            }}
          >
            {t('Same teams as last time:')}{' '}
            {lastTeams.flatMap((team) => team.playerIds).length > 6
              ? `${plural(lastTeams.length, 'team')}, ${plural(lastTeams.flatMap((team) => team.playerIds).length, 'player')}`
              : lastTeams.map((team) => joinNames(team.playerIds.map((id) => playerById(id).name))).join(` ${t('against')} `)}
          </button>
        )}
        <PlayerPicker selected={selected} onChange={setSelected} max={max} setup={{ viewId, onView: setViewId }} />
      </section>
      {anyGame && (
        <section>
          <h2 className="mb-2">{t('Alone or in teams?')}</h2>
          <Choice
            label={t('Alone or in teams?')}
            options={LINEUPS}
            value={chosenTeams ? 'teams' : 'alone'}
            onChange={(choice) =>
              setTeams(choice === 'alone' ? null : (chosenTeams ?? [newId(), newId()].map((id) => ({ id, name: '', playerIds: [] }))))
            }
          />
          {chosenTeams && (
            <div className="mt-3 space-y-3">
              <p className="text-ink-soft">
                {teams
                  ? t('A team scores and wins together. In the statistics, a win counts for everyone in the team.')
                  : t('Choose who is playing first.')}
              </p>
              {teams && <TeamsField playerIds={selected} teams={teams} onChange={setTeams} />}
            </div>
          )}
        </section>
      )}
      {game === 'hot' && (
        <section>
          <h2 className="mb-2">{t('How do you bet?')}</h2>
          <div className="grid grid-cols-2 gap-2">
            {MODES.map((m) => (
              <button
                key={m.mode}
                aria-pressed={mode === m.mode}
                disabled={m.mode === 'tickets' && tooMany}
                className="btn flex-col items-start justify-start gap-0 px-3 py-2 text-left"
                onClick={() => setMode(m.mode)}
              >
                {t(m.label)}
                <span className="text-sm font-normal text-ink-soft">{t(m.hint, { min: MIN_PLAYERS, max: MAX_TICKET_PLAYERS })}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {game === 'gaudi' && <GaudiRules expert={expert} onChange={setExpert} />}
      {game === 'points' && (
        <PointsRulesField
          named={item !== undefined}
          rules={rules}
          onChange={setRules}
          earlier={[...data.pointsGames].sort(byNewest).map(rulesOf)}
        />
      )}
      {game === 'winner' && !item && (
        <TitleField
          value={title}
          onChange={setTitle}
          earlier={[...data.winnerGames].sort(byNewest).map((g) => g.title)}
        />
      )}
      {game === 'bere' && (
        <section>
          <h2>{t('When does it end?')}</h2>
          <p className="mb-2 text-ink-soft">{t('When someone reaches this many points.')}</p>
          <LimitField value={limit} onChange={setLimit} />
        </section>
      )}
      {anyGame && !set && (
        <section>
          <h2 className="mb-2">{t('How many games?')}</h2>
          <Choice label={t('How many games?')} options={LENGTHS} value={length} onChange={setLength} />
          {length === 'set' && (
            <div className="mt-3 space-y-3">
              <p className="text-ink-soft">{t('Play as many games as you like, and mix Points and Winner. Whoever wins the most games wins the set.')}</p>
              <TitleField label={t('Name of the set')} example={t('Friday night')} value={setTitleText} onChange={setSetTitleText} />
            </div>
          )}
        </section>
      )}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-marble px-4 pt-2.5 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-xl space-y-2">
          {selected.length > 0 && (
            <div className="flex items-center gap-2 sm:gap-3">
              {/* As many as there is room for. */}
              <span className="flex h-7.5 min-w-0 flex-wrap overflow-hidden pr-1.5">
                {selected.slice(0, 4).map((id) => (
                  <Avatar key={id} player={playerById(id)} className="-mr-1.5 size-7.5 text-[0.9375rem]" />
                ))}
              </span>
              <p className="flex-1 text-[0.9375rem] whitespace-nowrap">{t('{n} chosen', { n: selected.length })}</p>
              {newGroup && <button className="link shrink-0 font-semibold whitespace-nowrap" onClick={() => setSavingGroup(true)}>{t('Save group')}</button>}
              <button className="link shrink-0 whitespace-nowrap" aria-label={t('Clear the chosen players')} onClick={() => setSelected([])}>{t('Clear')}</button>
            </div>
          )}
          <button
            className="btn btn-primary min-h-14 w-full text-lg"
            disabled={!enough || needsParts}
            onClick={start}
          >
            {!enough ? t('Select {n} more', { n: MIN_PLAYERS - selected.length }) : needsParts ? t('Name a part of the score') : label}
          </button>
        </div>
      </div>
      {savingGroup && <GroupForm playerIds={selected} onSaved={setViewId} onClose={() => setSavingGroup(false)} />}
    </div>
  )
}

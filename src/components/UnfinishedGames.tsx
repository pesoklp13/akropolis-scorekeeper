import { unfinishedGames } from '../domain/drafts'
import { joinFewNames } from '../domain/format'
import { sidesOf } from '../domain/teams'
import { useApp } from '../state/context'
import { sideNamer } from '../state/TeamScope'
import { useDiscard } from '../state/useDiscard'
import { Cover } from './Cover'
import { t } from '../i18n'

/** Games that were started and not saved. With `only`, just the one of that library game. */
export function UnfinishedGames({ only }: { only?: string }) {
  const { data, playerById } = useApp()
  const discard = useDiscard()
  const games = unfinishedGames(data).filter((game) => only === undefined || game.key === only)
  return games.map((game) => {
    const players = joinFewNames(sidesOf(game.lineup).map(sideNamer(playerById, game.lineup.teams)))
    const button = 'flex min-h-12 items-center justify-center rounded-xl border-2 border-white px-2 font-bold'
    return (
      <section key={game.kind} aria-label={t('{name} in progress', { name: game.name })} className="space-y-3 rounded-2xl bg-[#a82059] p-3 text-white [--ink:#fff]">
        <div className="flex items-center gap-3">
          {only === undefined && <Cover game={{ key: game.key, title: game.name }} className="size-13 rounded-lg" />}
          <div className="min-w-0">
            <h2>{t('{name} in progress', { name: game.name })}</h2>
            <p className="text-sm">{[players, game.progress].filter(Boolean).join(', ')}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button className={button} aria-label={t('Discard {name}', { name: game.name })} onClick={() => void discard(game)}>{t('Discard')}</button>
          <a href={`#${game.path}`} aria-label={t('Resume {name}', { name: game.name })} className={`${button} bg-white text-[#7d1440]`}>{t('Resume')}</a>
        </div>
      </section>
    )
  })
}

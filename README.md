# Game Scorecards

A mobile-first library and scorekeeper for board games, made to be passed around the table. It has scorecards for
Akropolis, Take 5 (6 nimmt!), Hot Streak, Gaudí and 12 Rivers, plus two that work for any other game you own. It keeps
your game history and statistics, and works offline.

> **Unofficial.** This is a fan-made utility. It is not affiliated with or endorsed by Gigamic.
> Akropolis was designed by Jules Messaud and is published by Gigamic. Take 5 (6 nimmt!) was
> designed by Wolfgang Kramer and is published by AMIGO. Hot Streak was designed by Jon Perry and is
> published by CMYK. Gaudí was designed by Dani Garcia and is published by Devir. 12 Rivers
> is published by Good Games Publishing. None of these publishers is affiliated with this app. No official artwork is used.

**App:** https://scorecards.soleware.eu/

## Features

- A library of every game you own: search, an A to Z list, favorites and recent games on top
- Add one game, paste a whole list, or read a CSV file such as a BoardGameGeek collection
- A page for each game with its wins, history, statistics and a quick rematch
- Akropolis for 2 to 4 players: an eight-step scoring wizard, an overview of all categories on one
  page, a counter that works out district values, and the official tie-breaker
- Take 5 for 2 to 10 players: points per round, running totals, and an end limit you can change
  (60 by default)
- Hot Streak for 2 to 20 players: everyone's bets and payouts over three races, with the real tickets
  (up to 8 players) or with shared pots for bigger groups
- Gaudí for 2 to 4 players: the tracks and color groups that count are picked for you, with casual and
  expert rules and the tie-break
- 12 Rivers for 2 to 4 players: pick the exact villager tiles, tap their pearls and hand out the goal
  cards, and the app recalculates every reward as you go
- Points for any game with 2 to 20 players: points per round or per named part of the
  score, the highest or lowest total wins, and an optional limit that ends a game in rounds
- Winner for any game with 2 to 20 players: only marks who won, shared wins included
- Teams in Points and Winner games: a team scores and wins together, and its members share the result
- Sets: several Points and Winner games that count towards one overall winner
- Unfinished games are saved after every change and can be resumed or discarded
- Groups of players and favorite players: choose a whole group for a game, or mix people from several.
  New games open on your favorite group
- Player profiles that keep their results when renamed, recolored or removed
- Game history with filtering, editing, notes, sharing and rematches
- Leaderboard across all games: wins, places, winning streaks and sets
- Leaderboard and records for each game: most wins, best score, biggest and closest win
- Player statistics for one game or all of them: streaks, places, favourite game and head to head
- JSON backup with merge or replace, and CSV export
- English and Slovak: follows the device until you choose in Settings. Games have the names they have on
  BoardGameGeek, so Take 5 is 6 bere! in Slovak
- Installable, works offline, light and dark themes
- Privacy, terms, credits and licenses inside the app

Game data stays in your browser's localStorage. Optional sign-in does not sync games between devices.

## Development

Requires Node.js 22 or later.

```sh
npm install
npm run dev          # http://localhost:5173/
npm test             # unit tests (Vitest)
npx playwright install chromium
npm run test:e2e     # end-to-end tests against the production build
```

Set `CHROMIUM_PATH` to run the end-to-end tests with a browser you already have.

## Languages

Every text is written in English where it is used, as `t('Save game')`. Its Slovak version is in `src/i18n/sk.ts`, and the
type check fails when one is missing. Counts use the nouns in `src/i18n/nouns.ts`, as `{n:game}`.

## Who runs the app

The name, address and email on the Privacy, Terms and About pages are in `src/domain/operator.ts`. Change them, and the
date next to them, when you host your own copy.

## Production build

```sh
npm run build        # type-checks, then writes dist/
npm run preview      # serves dist/ locally
```

The app expects to be served from the root of its address. Set `BASE_PATH` to host it in a folder,
for example `BASE_PATH=/scorecards/ npm run build`.

## Deployment

Every push to `main` runs the tests, builds the app and publishes it to GitHub Pages
(`.github/workflows/deploy.yml`). Pull requests run the tests only (`ci.yml`).

One-time setup: in **Settings > Pages**, set **Source** to **GitHub Actions**, set the **Custom domain** and turn on
**Enforce HTTPS**. Without a custom domain, build with `BASE_PATH=/<repository>/`. On the GitHub Free
plan, Pages needs a public repository.

## Sign-in

The frontend uses the same-origin Soleware authentication API when available. See [docs/sign-in.md](docs/sign-in.md).

## API

A small API for saving data online is in `server/`. The app does not use it yet. See [docs/api.md](docs/api.md).

## Project structure

| Folder | Contents |
| --- | --- |
| `src/domain` | Scoring, ranking, statistics and formatting. Pure functions, no React. |
| `src/storage` | Schema validation, migrations, localStorage, import and export |
| `src/state` | Reducer, app provider and hash router |
| `src/components` | Reusable interface parts |
| `src/screens` | One component per page |
| `server` | The API, released separately from the app |
| `tests` | Unit and end-to-end tests |

To change the stored data format, raise `SCHEMA_VERSION` in `src/storage/schema.ts` and add a step
to `MIGRATIONS`. Old backups are upgraded the same way on import.

## Scoring rules

See [docs/scoring-rules.md](docs/scoring-rules.md) for the rules and their sources.

## License

[MIT](LICENSE) for the application code. The bundled fonts, Commissioner and GFS Neohellenic, are
under the SIL Open Font License.

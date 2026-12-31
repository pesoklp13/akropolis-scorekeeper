# Scoring rules

How the app scores the base game of Akropolis (2 to 4 players), and where each rule comes from.
This is a summary in our own words. The printed rulebook always takes precedence.

## Formula

For each of the five district types:

    category score = plaza stars × height-weighted district value

- **Plaza stars**: the stars on all of the player's plazas of that color, added together. The house
  plaza on the starting tile counts. A plaza's height does not matter.
- **Height-weighted value**: each qualifying district is worth the level it stands on (level 1 = 1,
  level 2 = 2, and so on). Add them up.
- No plaza of a color means zero points for that color, however many districts qualify.

Each stone left in the player's supply adds 1 point. The total is the five categories plus stones.

| District | Color | Which districts qualify |
| --- | --- | --- |
| Houses | Blue | Only those in the largest connected group |
| Markets | Yellow | Those not adjacent to another market |
| Barracks | Red | Those on the edge of the city |
| Temples | Purple | Those completely surrounded |
| Gardens | Green | All of them |

**Rulebook example**: 5 houses on level 1 and 2 on level 2 are worth 5×1 + 2×2 = 9. With 3 stars,
that is 27 points. `tests/unit/scoring.test.ts` checks this case.

## Ranking and ties

1. The highest total wins.
2. On a tie, the player with the most stones wins.
3. The rulebook has no further tie-breaker. Players level on both points and stones share the rank,
   and the next rank is skipped (1, 1, 3).

## Not covered

- **Variant scoring** from the rulebook, where some districts count double. The app does not
  calculate it. You can enter the doubled district value by hand.
- **The Athena expansion** and the solo mode.

## 6 bere (6 nimmt!)

1. After each round, every player adds the bull heads they collected to their total.
2. The game ends after the round in which someone reaches the limit. The app starts at 60, and the
   limit can be changed before and during a game. The printed rules use 66.
3. The lowest total wins. Players with equal totals share the rank.

The app takes 2 to 10 players, as the printed rules do.

## Sources

- [Gigamic Adds score calculator](https://www.en.gigamic-adds.com/game/akropolis/points-calculation),
  the official calculator: category workflow, placement conditions and stones.
- Akropolis English rulebook, © Gigamic 2022
  ([copy hosted by a retailer](https://reglur.spilavinir.is/akropolis-english_rules.pdf)): height
  values, plaza stars, the worked example and the tie-breaker.
- [6 bere rules](https://www.ihrysko.sk/files/product_pdf/6-bere.pdf) in Czech, hosted by a retailer: number
  of players, limit and winner.
- [6 nimmt! rules summary](https://officialgamerules.org/game-rules/6-nimmt-rules/): shared wins.

Checked on 31 December 2026.

# Scoring rules

How the app scores each game, and where each rule comes from. It starts with the base game of
Akropolis (2 to 4 players). This is a summary in our own words. The printed rulebook always takes precedence.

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

## Take 5 (6 nimmt!, in Slovak 6 bere!)

1. After each round, every player adds the bull heads they collected to their total.
2. The game ends after the round in which someone reaches the limit. The app starts at 60, and the
   limit can be changed before and during a game. The printed rules use 66.
3. The lowest total wins. Players with equal totals share the rank.

The app takes 2 to 10 players, as the printed rules do.

## Hot Streak

A game is three races between four mascots: Gobbler, Hurley, Dangle and Mum. The first three to finish
pay. Every race also has a side bet, a statement that turns out to be true (Yes) or not (No). In the
third race, each player chooses one of their bets to pay double. The most money after three races wins.
The rules have no tie-breaker, so equal amounts share the rank.

**Tickets** (2 to 8 players): everyone starts with $10 and takes two tickets per race, or three when
two people play. The amounts are printed on the tickets, so you type in what each one pays:

- A ticket for a mascot in the first three places pays the amount for that place. Fourth place pays
  nothing.
- A right side bet pays the amount on the ticket, and a wrong one loses it. Doubling also doubles a loss.
- Nobody can owe money: a total never goes below $0.

**Shared pots** (no tickets, for bigger groups): everyone starts with $0 and picks one mascot and one
side of the side bet. Several players can make the same bet. Its pot is split equally between them,
rounded down:

| Bet | Pot |
| --- | --- |
| 1st place | $18 |
| 2nd place | $12 |
| 3rd place | $6 |
| Side bet | $18 |

In the third race the app doubles the player's own share of the pot, not the pot. That is our reading of
the rule. The limit of 20 players is the app's own.

## Gaudí

Scored once, at the end of a game with 2 to 4 players. The solo mode is not covered.

1. Each player enters their points on the Nature, Catalonia and Religion tracks, and the number of tiles
   in their three biggest groups of one color. The app sorts the groups by size.
2. Casual rules: the total is the two least advanced tracks, plus the tiles in the second and third
   biggest groups.
3. Expert rules: the least advanced track and the third biggest group count double.
4. The highest total wins. On a tie, the most advanced single track wins, and players level on that too
   share the rank.

The rules summary does not say what happens with fewer than three groups. The app counts a missing group as 0.

## 12 Rivers

Scored once, after the fifth round of a game with 2 to 4 players, by the rules of the 2025 edition.

1. Pearls on villagers score by color: green 1, blue 2, pink 3, purple 4, white 5. Pearls left on the
   alpaca score nothing, so they are not entered.
2. Every villager tile has its own spaces, and its reward is added when it is met. The app knows all 30
   tiles, listed below, and each can be in a game once.
3. A Mushroom fairy lets one pearl of any color go on one empty space. The pearl scores and counts as its own
   color. The rules set no limit for one villager, so the app allows one on each space that asks for a color.
4. Each alpaca goal card is worth 4 and goes to one player or nobody. White and purple needed 3 pearls on
   an alpaca, the others 4.
5. The highest total wins. Players with equal totals share the victory.

W is white, P purple, K pink, B blue, G green, and * takes any color.

| Type | Tiles |
| --- | --- |
| All 5 colors on this villager | 3, 4, 5 and 6 points, each `*****` |
| 4 of the same color on this villager | 3, 4, 5 and 6 points, each `****` |
| This villager is full | 5 `WKBGG`, 6 `PKBBG`, 7 `PPBGG`, 8 `WKKGG` |
| For each, on all villagers or left over | white 2 `BG*`, purple 2 `BB*`, pink 2 `WG*`, blue 1 `PG*`, green 1 `KB*`, unused fairy 2 `PPB`, camp card 1 `PKB` |
| Most, where a tie gives nobody the points | white 5 `PPK*`, purple 6 `WKB*`, pink 6 `WBB*`, blue 7 `WPG*`, green 8 `PKK*`, fairies 6 `WWPG`, camp cards 5 `WWKG` |
| Starting villagers, 3 for each full villager | 1 `WPGG`, 2 `WKBB`, 3 `WKKG`, 4 `PPKB` |

The tiles and pearl values were read from a photo of the game. Games saved before the app knew the tiles
keep their totals: their villagers show the reward as typed points. The 2022 edition is not covered.

## Points

For any game with 2 to 20 players that counts points in rounds, or in named parts such as Color or Village.

1. Each round adds every player's points to their total. Points can be negative, and blanks count as 0.
2. You choose whether the highest or the lowest total wins. Players with equal totals share the rank.
3. The game ends when you end it, or after the round in which someone reaches a limit you set.
4. A game in parts has no rounds and no limit. You count every part once, in order, and the total is their sum.

## Winner

For any game with 2 to 20 players. There are no scores: you mark one winner, or several for a shared win.

## Sets of games

Any number of Points and Winner games can form a set. Whoever wins the most games wins the set. A shared
win counts for everyone who shares it, and players with equally many wins share the rank.

## Sources

- [Gigamic Adds score calculator](https://www.en.gigamic-adds.com/game/akropolis/points-calculation),
  the official calculator: category workflow, placement conditions and stones.
- Akropolis English rulebook, © Gigamic 2022
  ([copy hosted by a retailer](https://reglur.spilavinir.is/akropolis-english_rules.pdf)): height
  values, plaza stars, the worked example and the tie-breaker.
- [6 bere rules](https://www.ihrysko.sk/files/product_pdf/6-bere.pdf) in Czech, hosted by a retailer: number
  of players, limit and winner.
- [6 nimmt! rules summary](https://officialgamerules.org/game-rules/6-nimmt-rules/): shared wins.
- [Hot Streak rulebook, second printing](https://gamers-hq.de/media/pdf/dc/37/cf/Hot_Streak_rulebook_2nd_printing.pdf),
  hosted by a retailer: betting, payouts, doubling and the big group variant.
- [Hot Streak rules and questions](https://www.rulespal.com/hot-streak/rulebook): splitting a pot, ticket
  combinations and ties.

- [Gaudi rulebook summary](https://rulespal.com/gaudi/rulebook): final scoring, expert rules and ties.
- [Gaudi on Board Game Arena](https://en.boardgamearena.com/gamepanel?game=gaudi): the two lowest tracks,
  number of players, designer and publisher.
- [12 Rivers rulebook, 2025 edition](https://prd.goodgamespublishing.com/wp-content/uploads/2025/08/12Rivers.pdf),
  Good Games Publishing: villager rewards, goal cards, end of the game and ties.

Checked on 1 January 2027.

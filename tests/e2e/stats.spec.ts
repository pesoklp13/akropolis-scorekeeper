import { expect, test, type Page } from '@playwright/test'
import { emptyData } from '../../src/storage/schema'
import { STORAGE_KEY } from '../../src/storage/store'

const TITLES = ['Azul', 'Cascadia', 'Catan', 'Chess', 'Dixit', 'Root', 'Splendor', 'Ticket to Ride: Europe', 'Wingspan']

/** Saves winner games: one of each title for two, and two more of Dixit for four. */
async function seed(page: Page) {
  const at = (day: number) => new Date(Date.UTC(2026, 0, day)).toISOString()
  const ids = ['Anna', 'Ben', 'Cleo', 'Dana']
  const game = (title: string, n: number, day: number) => ({
    id: `game-${day}`, title, setId: null, teams: null, completedAt: at(day), updatedAt: at(day), winnerIds: ['Anna'],
    playerIds: ids.slice(0, n), results: ids.slice(0, n).map((playerId, i) => ({ playerId, total: i ? 0 : 1, rank: i ? 2 : 1 })),
  })
  await page.goto('./')
  await page.evaluate(
    ([key, data]) => localStorage.setItem(key, data),
    [STORAGE_KEY, JSON.stringify({
      ...emptyData(),
      players: ids.map((name, i) => ({
        id: name, name, color: ['#2063ae', '#bd322b', '#2b7a3f', '#713c9b'][i], symbol: null, favorite: false, archived: false, createdAt: at(1), updatedAt: at(1),
      })),
      winnerGames: [...TITLES.map((title, i) => game(title, 2, i + 1)), game('Dixit', 4, 20), game('Dixit', 4, 21)],
    })],
  )
  await page.goto('./#/stats')
  await page.reload()
}

const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

test('finds a game in the panel and narrows it down to a number of players', async ({ page }) => {
  await seed(page)
  const game = page.getByRole('button', { name: /^Game: / })
  const panel = page.getByRole('dialog')
  await expect(game).toContainText('11 games')
  await expect(page.getByRole('button', { name: /^Players in the game/ })).toHaveCount(0)

  await game.click()
  await panel.getByLabel('Search your games').fill('nothing')
  await expect(panel.getByText('No played game has this name.')).toBeVisible()
  await panel.getByLabel('Search your games').fill('dix')
  await panel.getByRole('button', { name: 'Dixit' }).click()
  await expect(panel).toHaveCount(0)
  await expect(game).toHaveAccessibleName('Game: Dixit')
  await expect(game).toContainText('3 games')

  // Only the numbers that were played.
  const players = page.getByRole('button', { name: /^Players in the game/ })
  await players.click()
  await expect(panel.getByRole('listitem')).toHaveText(['All 3 games', '2 players 1 game', '4 players 2 games'])
  await panel.getByRole('button', { name: '4 players' }).click()
  await expect(players).toContainText('4')
  await expect(page.getByRole('row', { name: /Dana/ })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Records' })).toContainText('Played2 games')
  expect(await sideways(page)).toBeLessThanOrEqual(0)

  // The number belongs to this game only.
  await game.click()
  await panel.getByRole('button', { name: /^Ticket to Ride/ }).last().click()
  await expect(players).toContainText('All')
  expect(await sideways(page)).toBeLessThanOrEqual(0)
})

test('closes the panel with the cross, Escape or a tap next to it', async ({ page }) => {
  await seed(page)
  const game = page.getByRole('button', { name: /^Game: / })
  const panel = page.getByRole('dialog')
  await game.click()
  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(panel).toHaveCount(0)
  await game.click()
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  await expect(game).toBeFocused()
  await game.click()
  await panel.getByRole('heading', { name: 'Choose a game' }).click()
  await expect(panel).toBeVisible()
  await page.mouse.click(5, 5)
  await expect(panel).toHaveCount(0)
})

test('counts only the games a player was in on their page', async ({ page }) => {
  await seed(page)
  await page.goto('./#/stats/Dana')
  const game = page.getByRole('button', { name: /^Game: / })
  await expect(game).toContainText('2 games')
  await game.click()
  await expect(page.getByRole('dialog').getByRole('listitem')).toHaveText([/^All games/, /Dixit 2 games$/])
  await page.getByRole('dialog').getByRole('button', { name: 'Dixit' }).click()
  await page.getByRole('button', { name: /^Players in the game/ }).click()
  await expect(page.getByRole('dialog').getByRole('listitem')).toHaveText(['All 2 games', '4 players 2 games'])
})

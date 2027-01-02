import { expect, test, type Page } from '@playwright/test'
import { emptyData } from '../../src/storage/schema'
import { STORAGE_KEY } from '../../src/storage/store'

const NOW = '2027-01-01T12:00:00.000Z'
const NAMES = ['Anna', 'Ben', 'Cleo', 'Dana', 'Emil', 'Filip', 'Hana', 'Igor', 'Katka', 'Marek']
const COLORS = ['#2563a8', '#b8342d', '#2c7a40', '#73409a', '#f4bd1e', '#a35c00', '#0c7580', '#b02e72', '#55606a', '#6b6a12']

async function seed(page: Page, path: string) {
  const group = (name: string, playerIds: string[], color: string) => ({ id: name, name, color, playerIds, createdAt: NOW, updatedAt: NOW })
  const data = emptyData()
  await page.goto('./')
  await page.evaluate(
    ([key, value]) => localStorage.setItem(key, value),
    [STORAGE_KEY, JSON.stringify({
      ...data,
      players: NAMES.map((name, i) => ({
        id: name, name, color: COLORS[i], symbol: null, favorite: i === 3, archived: false, createdAt: NOW, updatedAt: NOW,
      })),
      groups: [
        group('Family', ['Anna', 'Ben', 'Cleo', 'Dana', 'Emil'], '#a82059'),
        group('Gloomhaven', ['Anna', 'Hana', 'Marek'], '#1a6e47'),
      ],
      preferences: { ...data.preferences, lastBerePlayerIds: ['Hana', 'Marek'], lastPlayerIds: ['Ben', 'Dana'] },
    })],
  )
  await page.goto(path)
  await page.reload()
}

const card = (page: Page) => page.getByRole('button', { name: /^Group: / })
const player = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
async function open(page: Page, name: string) {
  await card(page).click()
  await page.getByRole('dialog').getByRole('button', { name: new RegExp(`^${name}`) }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}
async function expectNoSidewaysScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
}

test('starts a game with a whole group, and saves a mix of people as a new one', async ({ page }) => {
  await seed(page, './#/new/bere')
  // The group that last played this game.
  await expect(card(page)).toHaveAccessibleName('Group: Gloomhaven')
  await expect(player(page, 'Ben')).toHaveCount(0)
  await page.getByRole('button', { name: /^Choose all/ }).click()
  await expect(page.getByRole('button', { name: /^All are playing/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: 'Save group' })).toHaveCount(0)
  await open(page, 'Family')
  await expect(player(page, 'Anna')).toHaveAttribute('aria-pressed', 'true')
  await player(page, 'Ben').click()
  await expect(page.getByText('4 chosen', { exact: true })).toBeVisible()
  await expectNoSidewaysScroll(page)

  await page.getByRole('button', { name: 'Save group' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('4 players')).toBeVisible()
  await expectNoSidewaysScroll(page)
  await dialog.getByRole('button', { name: 'Save group' }).click()
  await expect(dialog.getByRole('alert')).toHaveText('Enter a name.')
  await dialog.getByLabel('Name', { exact: true }).fill('New Year')
  await dialog.getByRole('button', { name: 'Save group' }).click()
  await expect(card(page)).toHaveAccessibleName('Group: New Year')
  await expect(page.getByRole('button', { name: /^All are playing/ })).toBeVisible()
  await page.getByRole('button', { name: 'Start game' }).click()
  for (const name of ['Anna', 'Ben', 'Hana', 'Marek']) await expect(page.getByLabel(`${name} points in round 1`)).toBeVisible()

  // During the game, whoever plays is shown whichever group is open.
  await page.getByRole('button', { name: 'Change the limit or players' }).click()
  await open(page, 'Family')
  await expect(player(page, 'Marek')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: /^Choose all/ })).toHaveCount(0)
})

test('opens new games on the favorite group', async ({ page }) => {
  await seed(page, './#/new/bere')
  await expect(card(page)).toHaveAccessibleName('Group: Gloomhaven')
  await card(page).click()
  const dialog = page.getByRole('dialog')
  const star = (name: string) => dialog.getByRole('button', { name: `Favorite group: ${name}` })
  await expectNoSidewaysScroll(page)
  await star('Gloomhaven').click()
  await star('Family').click()
  // There is one favorite at most.
  await expect(star('Family')).toHaveAttribute('aria-pressed', 'true')
  await expect(star('Gloomhaven')).toHaveAttribute('aria-pressed', 'false')
  await page.reload()
  await expect(card(page)).toHaveAccessibleName('Group: Family')
  // People who played last are still one tap away.
  await expect(page.getByRole('button', { name: /^Same as last time/ })).toBeVisible()

  await page.goto('./#/players')
  await open(page, 'Family')
  await page.getByRole('button', { name: 'Edit group' }).click()
  await dialog.getByRole('button', { name: /^Favorite group/ }).click()
  await dialog.getByRole('button', { name: 'Save group' }).click()
  await page.goto('./#/new/bere')
  await expect(card(page)).toHaveAccessibleName('Group: Gloomhaven')
})

test('offers a whole group only when the game has room for it', async ({ page }) => {
  await seed(page, './#/new/akropolis')
  await expect(card(page)).toHaveAccessibleName('Group: Family')
  await expect(page.getByRole('button', { name: /^Choose all/ })).toHaveCount(0)
  await open(page, 'Gloomhaven')
  await page.getByRole('button', { name: /^Choose all/ }).click()
  await page.getByRole('button', { name: 'Score 3 players' }).click()
  await expect(page.getByRole('heading', { name: 'Houses' })).toBeVisible()
})

test('shows favorites first among everyone, and finds a player by name', async ({ page }) => {
  await seed(page, './#/new/bere')
  await open(page, 'Everyone')
  await expect(page.getByRole('heading', { name: 'Favorites' })).toBeVisible()
  await expect(page.getByRole('main').getByRole('listitem').first()).toHaveText(/Dana/)
  await page.getByLabel('Search players').fill('kat')
  await expect(page.getByRole('button', { name: 'Dana' })).toHaveCount(0)
  await player(page, 'Katka').click()
  await expect(page.getByText('1 chosen', { exact: true })).toBeVisible()
  await expectNoSidewaysScroll(page)
})

test('manages groups and favorites on the Players page', async ({ page }) => {
  await seed(page, './#/players')
  await page.getByRole('button', { name: 'Ben is a favorite' }).click()
  await open(page, 'Favorites')
  await expect(page.getByRole('button', { name: /^Edit / })).toHaveCount(2)
  await expectNoSidewaysScroll(page)

  // A new player joins the group that is open.
  await open(page, 'Family')
  await page.getByRole('button', { name: 'Add player' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Name', { exact: true }).fill('Zuzana')
  await expect(dialog.getByRole('button', { name: 'Family' })).toHaveAttribute('aria-pressed', 'true')
  await dialog.getByRole('button', { name: 'Gloomhaven' }).click()
  await expectNoSidewaysScroll(page)
  await dialog.getByRole('button', { name: 'Add player' }).click()
  await expect(page.getByRole('button', { name: 'Edit Zuzana' })).toContainText('0 games, Family, Gloomhaven')

  await page.getByRole('button', { name: 'Edit group' }).click()
  await dialog.getByRole('button', { name: 'Zuzana' }).click()
  await dialog.getByRole('button', { name: 'Save group' }).click()
  await expect(page.getByRole('button', { name: 'Edit Zuzana' })).toHaveCount(0)
  await page.reload()
  await open(page, 'Family')
  await expect(page.getByRole('button', { name: /^Edit / })).toHaveCount(6)

  // Deleting a group keeps its players.
  await page.getByRole('button', { name: 'Edit group' }).click()
  await dialog.getByRole('button', { name: 'Delete group' }).click()
  await dialog.getByRole('button', { name: 'Delete group' }).click()
  await expect(card(page)).toHaveAccessibleName('Group: Everyone')
  await expect(card(page)).toContainText('11 players')
})

import { expect, test, type Page } from '@playwright/test'

async function addMany(page: Page, text: string) {
  await page.goto('./#/add')
  await page.getByRole('button', { name: 'Many games' }).click()
  await page.getByLabel('Paste your list, one game per line').fill(text)
  await page.getByRole('button', { name: /^Add \d+ games?$/ }).click()
}

const star = (page: Page, title: string) => page.getByRole('button', { name: `Add ${title} to favorites` }).first().click()

async function expectNoSidewaysScroll(page: Page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBeLessThanOrEqual(0)
}

const COLLECTION = Array.from({ length: 250 }, (_, i) => `${String.fromCharCode(65 + (i % 26))}game ${i}`).join('\n')

test('finds a game in a collection of hundreds', async ({ page }) => {
  await addMany(page, `${COLLECTION}\nAzul\nazul\nAkropolis\nCastle Combo\nTerraforming Mars`)
  await expect(page.getByText('253 games added')).toBeVisible()
  await expectNoSidewaysScroll(page)
  await page.goto('./#/')
  await expect(page.getByRole('heading', { name: 'All 258 games' })).toBeVisible()
  await page.getByLabel('Search your games').fill('ma')
  await expect(page.getByText('1 game found')).toBeVisible()
  await star(page, 'Terraforming Mars')
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(page.getByRole('list', { name: 'Favorites' })).toContainText('Terraforming Mars')
  await page.getByRole('link', { name: 'Games starting with C' }).click()
  await expect(page.getByRole('link', { name: 'Castle Combo' })).toBeInViewport()
  await page.getByRole('button', { name: 'Z', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Zgame 25 ' })).toBeInViewport()
  // Coming back from a game keeps the place in the list.
  await page.getByRole('link', { name: 'Zgame 25 ' }).click()
  await expect(page.getByRole('heading', { name: 'Zgame 25' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('link', { name: 'Zgame 25 ' })).toBeInViewport()
  await page.getByRole('button', { name: 'Own scorecard' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(5)
  await expectNoSidewaysScroll(page)
})

test('adds a game from the search, plays it and repeats it', async ({ page }) => {
  await page.goto('./#/')
  await page.getByLabel('Search your games').fill('Just One: 2nd / Edition?')
  await page.getByRole('link', { name: /^Add / }).click()
  await page.getByRole('button', { name: 'Add 1 game' }).click()
  await expect(page.getByRole('heading', { name: 'Just One: 2nd / Edition?' })).toBeVisible()
  await page.reload()
  await page.getByRole('link', { name: 'New game' }).click()
  await page.getByRole('button', { name: 'Only who won' }).click()
  for (const name of ['Anna', 'Ben']) {
    await page.getByRole('button', { name: '+ New player' }).click()
    await page.getByLabel('Name', { exact: true }).fill(name)
    await page.getByRole('button', { name: 'Add player' }).click()
  }
  await page.getByRole('button', { name: 'Start game' }).click()
  await page.getByRole('link', { name: 'Back to Games' }).click()
  await page.getByRole('link', { name: 'Resume Just One: 2nd / Edition?' }).click()
  await page.getByRole('button', { name: 'Ben', exact: true }).click()
  await page.getByRole('button', { name: 'Save game' }).click()
  await page.goto('./#/')
  await page.getByRole('list', { name: 'Recent games' }).getByRole('link', { name: /Ben won/ }).click()
  await expect(page.getByRole('list', { name: 'Wins' })).toHaveText('BBen1AAnna0')
  await expect(page.getByText('Only the winner is recorded')).toBeVisible()
  await expectNoSidewaysScroll(page)
  await page.getByRole('link', { name: 'Statistics' }).first().click()
  await expect(page.getByRole('row', { name: /Ben/ })).toContainText('100%')
  await page.goBack()
  await page.getByRole('button', { name: 'Edit this game' }).click()
  await page.getByLabel('Name of the game').fill('Akropolis')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('alert')).toHaveText('There is already a game with this name.')
  await page.getByLabel('Name of the game').fill('Just One')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('heading', { name: 'Just One' })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Wins' })).toBeVisible()
  await page.getByRole('button', { name: 'Again with the same 2 players' }).click()
  await expect(page.getByRole('heading', { name: 'Who won?' })).toBeVisible()
})

test('chooses what the top shows, and removes a star', async ({ page }) => {
  await page.goto('./#/')
  await star(page, 'Gaudí')
  await star(page, 'Hot Streak')
  await expect(page.getByRole('list', { name: 'Favorites' }).getByRole('listitem')).toHaveText([/Hot Streak/, /Gaudí/])
  await page.getByRole('button', { name: 'Recent' }).click()
  await expect(page.getByText('Games you finish appear here.')).toBeVisible()
  await page.getByRole('link', { name: 'Change what the top shows' }).click()
  await page.getByRole('radio', { name: 'Favorites' }).check()
  await expect(page.getByRole('group', { name: 'Open with' })).toHaveCount(0)
  await page.getByRole('link', { name: 'Done' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Recent' })).toHaveCount(0)
  const favorites = page.getByRole('list', { name: 'Favorites' })
  await favorites.getByRole('button', { name: 'Remove Gaudí from favorites' }).click()
  await expect(favorites.getByRole('listitem')).toHaveCount(1)
})

test('imports an exported collection file', async ({ page }) => {
  await page.goto('./#/add')
  await page.getByRole('button', { name: 'Many games' }).click()
  await page.locator('input[type=file]').setInputFiles({
    name: 'collection.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('objectname,own\n"Brass: Birmingham",1\nWished,0\n6 nimmt!,1\n'),
  })
  await expect(page.getByText('1 line skipped')).toBeVisible()
  await page.getByRole('button', { name: 'Add 1 game' }).click()
  await expect(page.getByRole('link', { name: 'Brass: Birmingham' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Wished' })).toHaveCount(0)
})

test('removes an added game and offers a discard on the library', async ({ page }) => {
  await addMany(page, 'Azul')
  await page.getByRole('link', { name: /^Azul/ }).click()
  await page.getByRole('button', { name: 'Edit this game' }).click()
  await page.getByRole('button', { name: 'Remove from the library' }).click()
  await expect(page.getByRole('heading', { name: 'All 5 games' })).toBeVisible()
  await page.goto('./#/new/gaudi')
  for (const name of ['Anna', 'Ben']) {
    await page.getByRole('button', { name: '+ New player' }).click()
    await page.getByLabel('Name', { exact: true }).fill(name)
    await page.getByRole('button', { name: 'Add player' }).click()
  }
  await page.getByRole('button', { name: 'Start game' }).click()
  await page.getByRole('link', { name: 'Back to Games' }).click()
  await page.getByRole('button', { name: 'Discard Gaudí' }).click()
  await expect(page.getByRole('heading', { name: 'Discard this Gaudí game?' })).toBeVisible()
  await page.getByRole('button', { name: 'Keep it' }).click()
  await expect(page.getByRole('link', { name: 'Resume Gaudí' })).toBeVisible()
  await page.getByRole('button', { name: 'Discard Gaudí' }).click()
  await page.getByRole('button', { name: 'Discard game' }).click()
  await expect(page.getByRole('link', { name: 'Resume Gaudí' })).toHaveCount(0)
})

test('has privacy, terms, credits and licenses, also in the light theme', async ({ page }) => {
  await page.goto('./#/')
  await page.getByRole('navigation', { name: 'Legal' }).getByRole('link', { name: 'Privacy' }).click()
  await expect(page.getByText('no advertising and no tracking')).toBeVisible()
  for (const path of ['settings', 'terms', 'about']) {
    await page.goto(`./#/${path}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expectNoSidewaysScroll(page)
  }
  await page.getByRole('button', { name: /^Lexend/ }).click()
  await expect(page.getByRole('dialog')).toContainText('SIL Open Font License')
  await expectNoSidewaysScroll(page)
  await page.getByRole('button', { name: 'Close' }).click()
  await page.goto('./#/settings')
  await page.getByRole('button', { name: 'Light' }).click()
  await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', '#f5f1fa')
})

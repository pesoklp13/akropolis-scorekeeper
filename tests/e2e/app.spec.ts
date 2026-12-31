import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

async function addPlayer(page: Page, name: string) {
  await page.getByRole('button', { name: '+ New player' }).click()
  await page.getByLabel('Name', { exact: true }).fill(name)
  await page.getByRole('button', { name: 'Add player' }).click()
}

async function startGame(page: Page, names = ['Anna', 'Ben']) {
  await page.goto('./#/new')
  for (const name of names) await addPlayer(page, name)
  await page.getByRole('button', { name: `Score ${names.length} players` }).click()
  await expect(page.getByRole('heading', { name: 'Houses' })).toBeVisible()
}

const next = (page: Page) => page.getByRole('button', { name: 'Next' }).click()

/** Anna: 27 for houses and 1 stone. Ben: 10 for markets and 3 stones. */
async function scoreAll(page: Page) {
  await page.getByLabel('Anna Houses plaza stars', { exact: true }).fill('3')
  await page.getByLabel('Anna Houses district value', { exact: true }).fill('9')
  await next(page)
  await page.getByLabel('Ben Markets plaza stars', { exact: true }).fill('2')
  await page.getByLabel('Ben Markets district value', { exact: true }).fill('5')
  for (let i = 0; i < 4; i += 1) await next(page)
  await page.getByLabel('Anna stones', { exact: true }).fill('1')
  await page.getByLabel('Ben stones', { exact: true }).fill('3')
  await next(page)
}

async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
}

test('scores, saves once and keeps the game after a reload', async ({ page }) => {
  await startGame(page)
  await scoreAll(page)
  await expect(page.getByTestId('winner')).toHaveText('Anna wins')
  await page.getByRole('button', { name: 'Save game' }).dblclick()
  await expect(page.getByRole('button', { name: 'Rematch' })).toBeVisible()
  await page.goto('./#/history')
  await page.reload()
  await expect(page.getByText('1 game', { exact: true })).toBeVisible()
  await expect(page.getByText('Anna 28, Ben 13')).toBeVisible()
})

test('resumes an unfinished game after a reload', async ({ page }) => {
  await startGame(page)
  await page.getByLabel('Anna Houses plaza stars', { exact: true }).fill('2')
  await page.getByRole('button', { name: 'By level' }).first().click()
  await page.getByLabel('Anna Houses level 1 districts', { exact: true }).fill('5')
  await page.getByLabel('Anna Houses level 2 districts', { exact: true }).fill('2')
  await expect(page.getByLabel('Anna Houses points')).toHaveText('18')
  await next(page)
  await page.goto('./#/')
  await page.reload()
  await page.getByRole('link', { name: 'Resume game' }).click()
  await expect(page.getByRole('heading', { name: 'Markets' })).toBeVisible()
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByLabel('Anna Houses district value', { exact: true })).toHaveValue('9')
  await page.goto('./#/stats')
  await expect(page.getByText('Statistics appear once')).toBeVisible()
})

test('edits all categories from the overview', async ({ page }) => {
  await startGame(page)
  await page.getByRole('button', { name: 'All scores' }).click()
  await page.getByLabel('Ben Temples plaza stars').fill('4')
  await page.getByLabel('Ben Temples district value').fill('6')
  await expect(page.getByTestId('total-Ben')).toHaveText('24')
  await expectNoSidewaysScroll(page)
  await page.getByRole('button', { name: 'Results' }).click()
  await expect(page.getByTestId('winner')).toHaveText('Ben wins')
})

test('editing a saved game updates the ranking and statistics', async ({ page }) => {
  await startGame(page)
  await scoreAll(page)
  await page.getByRole('button', { name: 'Save game' }).click()
  await page.getByRole('link', { name: 'Edit scores' }).click()
  await page.getByLabel('Ben Gardens plaza stars').fill('5')
  await page.getByLabel('Ben Gardens district value').fill('10')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByTestId('winner')).toHaveText('Ben wins')
  await page.goto('./#/stats')
  await expect(page.getByRole('row', { name: /Ben/ })).toContainText('100%')
  await expect(page.getByRole('row', { name: /Anna/ })).toContainText('0%')
  await page.getByRole('link', { name: 'Ben' }).click()
  await expect(page.getByText('Score over time')).toBeVisible()
})

test('deletes a game after confirmation and starts a rematch', async ({ page }) => {
  await startGame(page)
  await scoreAll(page)
  await page.getByRole('button', { name: 'Save game' }).click()
  await page.getByRole('button', { name: 'Rematch' }).click()
  await expect(page.getByRole('heading', { name: 'Houses' })).toBeVisible()
  await expect(page.getByLabel('Anna Houses plaza stars', { exact: true })).toHaveValue('')
  await page.goto('./#/history')
  await page.getByRole('link', { name: /Anna won/ }).click()
  await page.getByRole('button', { name: 'Delete game' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete game' }).click()
  await expect(page.getByText('No saved games yet.')).toBeVisible()
})

test('exports, resets and imports without duplicates', async ({ page }) => {
  await startGame(page)
  await scoreAll(page)
  await page.getByRole('button', { name: 'Save game' }).click()
  await page.goto('./#/settings')
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export backup (JSON)' }).click()
  const path = await (await downloading).path()
  const backup = { name: 'backup.json', mimeType: 'application/json', buffer: await readFile(path) }

  await page.getByRole('button', { name: 'Delete all data' }).click()
  await page.getByRole('button', { name: 'Delete everything' }).click()
  await expect(page.getByText('All data deleted')).toBeVisible()

  const file = page.locator('input[type=file]')
  await file.setInputFiles({ ...backup, buffer: Buffer.from('{}') })
  await expect(page.getByRole('alert')).toContainText('Nothing was changed')
  await file.setInputFiles(backup)
  await page.getByRole('button', { name: 'Merge' }).click()
  await expect(page.getByText('Added 2 players and 1 game')).toBeVisible()
  await file.setInputFiles(backup)
  await page.getByRole('button', { name: 'Merge' }).click()
  await expect(page.getByText('already here')).toBeVisible()
  await page.goto('./#/history')
  await expect(page.getByText('1 game', { exact: true })).toBeVisible()
})

test('works offline after the first visit', async ({ page, context }) => {
  await page.goto('./')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await context.setOffline(true)
  await page.reload()
  await startGame(page)
  await scoreAll(page)
  await page.getByRole('button', { name: 'Save game' }).click()
  await page.reload()
  await expect(page.getByTestId('winner')).toHaveText('Anna wins')
  await page.goto('./#/settings')
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export backup (JSON)' }).click()
  await downloading
})

test('four players with long names fit on every screen', async ({ page }) => {
  await startGame(page, ['Maximiliana Konstantinou', 'Bartholomew the Builder', 'Cy', 'Désirée Čapková'])
  await expectNoSidewaysScroll(page)
  await expect(page.getByRole('button', { name: 'Next' })).toBeInViewport()
  for (let i = 0; i < 6; i += 1) {
    await next(page)
    await expectNoSidewaysScroll(page)
  }
  await page.getByRole('button', { name: 'Save game' }).click()
  await expect(page.getByTestId('winner')).toContainText('share the win')
  for (const path of ['', 'new', 'players', 'history', 'stats', 'settings']) {
    await page.goto(`./#/${path}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expectNoSidewaysScroll(page)
  }
})

test('changes a player to yellow while choosing players and mid-game', async ({ page }) => {
  await startGame(page)
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Change names or colors' }).click()
  await page.getByRole('button', { name: 'Edit Anna' }).click()
  await page.getByRole('button', { name: 'Yellow' }).click()
  await page.getByRole('button', { name: 'Save player' }).click()
  await page.getByRole('button', { name: 'Done editing' }).click()
  await expect(page.getByRole('button', { name: 'Anna' })).toHaveAttribute('aria-pressed', 'true')
  await page.goto('./#/players')
  await page.reload()
  await page.getByRole('button', { name: 'Edit Anna' }).click()
  await expect(page.getByRole('button', { name: 'Yellow' })).toHaveAttribute('aria-pressed', 'true')
  await expectNoSidewaysScroll(page)
})

test('removes players and keeps the results of those who played', async ({ page }) => {
  await startGame(page)
  await scoreAll(page)
  await page.getByRole('button', { name: 'Save game' }).click()
  await page.goto('./#/new')
  await addPlayer(page, 'Cleo')
  await page.goto('./#/players')
  const remove = async (name: string) => {
    await page.getByRole('button', { name: `Remove ${name}` }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Remove player' }).click()
  }
  await page.getByRole('button', { name: 'Remove Cleo' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByRole('button', { name: 'Edit Cleo' })).toBeVisible()
  await remove('Cleo')
  await expect(page.getByText('Cleo', { exact: true })).toHaveCount(0)
  // Tapping the player opens the same choice.
  await page.getByRole('button', { name: 'Edit Anna' }).click()
  await page.getByRole('button', { name: 'Remove player' }).click()
  await expect(page.getByRole('heading', { name: 'Remove Anna?' })).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: 'Remove player' }).click()
  await expect(page.getByText('Anna', { exact: true })).toHaveCount(0)
  await page.goto('./#/new')
  await expect(page.getByRole('button', { name: 'Ben' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Anna' })).toHaveCount(0)
  await page.goto('./#/history')
  await page.reload()
  await expect(page.getByText('Anna 28, Ben 13')).toBeVisible()
  // Adding the name again brings the same player back.
  await page.goto('./#/players')
  await page.getByRole('button', { name: 'Add player' }).click()
  await page.getByLabel('Name').fill('anna')
  await page.getByRole('dialog').getByRole('button', { name: 'Add player' }).click()
  await expect(page.getByRole('button', { name: 'Edit anna' })).toContainText('1 game')
})

async function startBere(page: Page, names = ['Anna', 'Ben']) {
  await page.goto('./#/new')
  await page.getByRole('button', { name: '6 bere' }).click()
  for (const name of names) await addPlayer(page, name)
  await expect(page.getByLabel('Points that end the game', { exact: true })).toHaveValue('60')
}

async function playRound(page: Page, number: number, points: Record<string, string>) {
  for (const [name, value] of Object.entries(points)) {
    await page.getByLabel(`${name} points in round ${number}`).fill(value)
  }
  await page.getByRole('button', { name: `Save round ${number}` }).click()
}

test('plays 6 bere until someone reaches 60, and the lowest total wins', async ({ page }) => {
  await startBere(page)
  await page.getByRole('button', { name: 'Start game' }).click()
  await playRound(page, 1, { Anna: '5', Ben: '40' })
  await playRound(page, 2, { Ben: '19' })
  await page.getByLabel('Ben points in round 3').fill('1')
  await expect(page.getByLabel('Ben total')).toHaveText('60')
  await page.goto('./#/')
  await page.reload()
  await page.getByRole('link', { name: 'Resume 6 bere' }).click()
  await page.getByRole('button', { name: 'Save round 3' }).click()
  await expect(page.getByTestId('winner')).toHaveText('Anna wins')
  await expect(page.getByText('5 points. Ben reached 60.')).toBeVisible()

  // Correcting a round can bring the game back below the limit.
  await page.getByRole('button', { name: 'Edit round 1' }).click()
  await page.getByLabel('Ben points in round 1').fill('30')
  await page.getByRole('button', { name: 'Update round 1' }).click()
  await expect(page.getByRole('heading', { name: 'Round 4' })).toBeVisible()
  await playRound(page, 4, { Ben: '10' })
  await page.getByRole('button', { name: 'Save game' }).dblclick()
  await expect(page.getByRole('button', { name: 'Rematch' })).toBeVisible()

  await page.getByRole('link', { name: 'Edit scores' }).click()
  await page.getByLabel('Anna points in round 4').fill('70')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByTestId('winner')).toHaveText('Ben wins')

  await page.goto('./#/history')
  await page.reload()
  await expect(page.getByText('Ben 60, Anna 75')).toBeVisible()
  await page.getByRole('button', { name: 'Akropolis', exact: true }).click()
  await expect(page.getByText('0 games')).toBeVisible()
  await page.goto('./#/stats')
  await expect(page.getByRole('row', { name: /Ben/ })).toContainText('100%')
  await page.getByRole('link', { name: 'Ben' }).click()
  await expect(page.getByText('Score over time')).toBeVisible()
  await expect(page.getByText('Average points by district')).toHaveCount(0)
})

test('changes the 6 bere limit before and during a game', async ({ page }) => {
  await startBere(page)
  await page.getByLabel('Points that end the game', { exact: true }).fill('30')
  await page.getByRole('button', { name: 'Start game' }).click()
  await expect(page.getByText('Ends at 30.')).toBeVisible()
  await playRound(page, 1, { Anna: '20' })
  await page.getByRole('button', { name: 'Change the limit or players' }).click()
  const limit = page.getByLabel('Points that end the game', { exact: true })
  // Passing through "1" while typing must not end the game.
  await limit.fill('1')
  await expect(page.getByRole('heading', { name: 'Round 2' })).toBeVisible()
  await limit.fill('100')
  await limit.press('Enter')
  await expect(page.getByText('Ends at 100.')).toBeVisible()
  await page.getByRole('button', { name: 'Done changing the game' }).click()
  await playRound(page, 2, { Anna: '20' })
  await expect(page.getByRole('heading', { name: 'Round 3' })).toBeVisible()
  await page.getByLabel('Ben points in round 3').fill('6')
  await page.getByRole('button', { name: 'End game now' }).click()
  await expect(page.getByText('6 points. Ended before anyone reached 100.')).toBeVisible()
  await page.getByRole('button', { name: 'Discard game' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Discard game' }).click()
  await expect(page.getByRole('heading', { name: 'Recent results' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'New game', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Resume 6 bere' })).toHaveCount(0)
})

test('ten players fit on every 6 bere screen', async ({ page }) => {
  const names = ['Maximiliana Konstantinou', 'Bartholomew the Builder', 'Cy', 'Dana', 'Emil', 'Filip', 'Gita', 'Hana', 'Ivo', 'Jana']
  await startBere(page, names)
  await expectNoSidewaysScroll(page)
  await page.getByRole('button', { name: 'Start game' }).click()
  await playRound(page, 1, { Dana: '12' })
  await expectNoSidewaysScroll(page)
  await playRound(page, 2, { Dana: '60', Cy: '1' })
  await expectNoSidewaysScroll(page)
  await page.getByRole('button', { name: 'Save game' }).click()
  await expect(page.getByRole('button', { name: 'Rematch' })).toBeVisible()
  await expectNoSidewaysScroll(page)
  for (const path of ['', 'new', 'history', 'stats', 'settings']) {
    await page.goto(`./#/${path}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expectNoSidewaysScroll(page)
  }
})

test('removes a player while choosing who plays', async ({ page }) => {
  await startBere(page, ['Anna', 'Ben', 'Cleo'])
  await page.getByRole('button', { name: 'Edit or remove players' }).click()
  await page.getByRole('button', { name: 'Edit Cleo' }).click()
  await page.getByRole('button', { name: 'Remove player' }).click()
  await expect(page.getByRole('heading', { name: 'Remove Cleo?' })).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: 'Remove player' }).click()
  await page.getByRole('button', { name: 'Done editing' }).click()
  await expect(page.getByRole('button', { name: 'Cleo' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Start game' }).click()
  await expect(page.getByLabel('Ben points in round 1')).toBeVisible()
  await expect(page.getByLabel('Cleo points in round 1')).toHaveCount(0)
})

test('takes a player out of a 6 bere game and back in', async ({ page }) => {
  await startBere(page, ['Anna', 'Ben', 'Cleo'])
  await page.getByRole('button', { name: 'Start game' }).click()
  await playRound(page, 1, { Anna: '5', Cleo: '12' })
  await page.getByRole('button', { name: 'Change the limit or players' }).click()
  await page.getByRole('button', { name: 'Cleo', exact: true }).click()
  await expect(page.getByLabel('Cleo points in round 2')).toHaveCount(0)
  await page.getByRole('button', { name: 'Ben', exact: true }).click()
  await expect(page.getByText('A game needs at least 2 players')).toBeVisible()
  await expectNoSidewaysScroll(page)
  await page.reload()
  await page.getByRole('button', { name: 'Change the limit or players' }).click()
  await page.getByRole('button', { name: 'Cleo', exact: true }).click()
  await expect(page.getByLabel('Cleo total')).toHaveText('12')
})

test('counts points in rounds until the lowest total wins', async ({ page }) => {
  await page.goto('./#/new')
  await page.getByRole('button', { name: 'Points', exact: true }).click()
  for (const name of ['Anna', 'Ben']) await addPlayer(page, name)
  await page.getByLabel('Name of the game').fill('Golf')
  await page.getByRole('button', { name: 'Lowest total' }).click()
  await page.getByRole('button', { name: 'Start game' }).click()
  await expect(page.getByText('Golf. Lowest wins.')).toBeVisible()
  await page.getByLabel('Anna points in round 1', { exact: true }).fill('12')
  await page.getByRole('button', { name: 'Ben points in round 1: below zero' }).click()
  await page.getByLabel('Ben points in round 1', { exact: true }).fill('3')
  await expect(page.getByLabel('Ben total')).toHaveText('-3')
  await page.getByRole('button', { name: 'Save round 1' }).click()
  await page.getByLabel('Ben points in round 2', { exact: true }).fill('5')
  await page.goto('./#/')
  await page.reload()
  await page.getByRole('link', { name: 'Resume points game' }).click()
  await page.getByRole('button', { name: 'End game' }).click()
  await expect(page.getByTestId('winner')).toHaveText('Ben wins')
  await expect(page.getByText('2 points after 2 rounds. Lowest total wins.')).toBeVisible()
  await page.getByRole('button', { name: 'Save and play again' }).click()

  // Changing the rules mid-game: a limit that ends it, and the highest total wins.
  await page.getByRole('button', { name: 'Change the rules or players' }).click()
  await page.getByRole('button', { name: 'Highest total' }).click()
  await page.getByRole('button', { name: 'At a limit' }).click()
  await page.getByRole('button', { name: '50 points' }).click()
  await page.getByRole('button', { name: 'Done changing the game' }).click()
  await expect(page.getByText('Golf. Highest wins. Ends at 50.')).toBeVisible()
  await expectNoSidewaysScroll(page)
  await page.getByLabel('Anna points in round 1', { exact: true }).fill('50')
  await page.getByRole('button', { name: 'Save round 1' }).click()
  await expect(page.getByTestId('winner')).toHaveText('Anna wins')
  await page.getByRole('button', { name: 'Edit round 1' }).click()
  await page.getByLabel('Anna points in round 1', { exact: true }).fill('40')
  await page.getByRole('button', { name: 'Update round 1' }).click()
  await expect(page.getByRole('heading', { name: 'Round 2' })).toBeVisible()
  await page.getByRole('button', { name: 'End game' }).click()
  await page.getByRole('button', { name: 'Save game' }).click()
  await page.getByRole('link', { name: 'Edit scores' }).click()
  await page.getByRole('button', { name: 'Lowest total' }).click()
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByTestId('winner')).toHaveText('Ben wins')

  await page.goto('./#/history')
  await page.reload()
  await page.getByRole('button', { name: 'Points', exact: true }).click()
  await expect(page.getByText('2 games', { exact: true })).toBeVisible()
  await expect(page.getByText('Ben 2, Anna 12')).toBeVisible()
  await page.goto('./#/stats')
  await expect(page.getByRole('row', { name: /Ben/ })).toContainText('100%')
  await expect(page.getByRole('columnheader', { name: 'Average' })).toBeVisible()
  // An earlier name brings its rules back.
  await page.goto('./#/new')
  await page.getByRole('group', { name: 'Played before' }).getByRole('button', { name: 'Golf' }).click()
  await expect(page.getByRole('button', { name: 'Lowest total' })).toHaveAttribute('aria-pressed', 'true')
})

test('marks only the winner of a game', async ({ page }) => {
  await page.goto('./#/new')
  await page.getByRole('button', { name: 'Winner', exact: true }).click()
  for (const name of ['Anna', 'Ben', 'Cleo']) await addPlayer(page, name)
  await page.getByLabel('Name of the game').fill('Chess')
  await page.getByRole('button', { name: 'Start game' }).click()
  await expect(page.getByRole('button', { name: 'Save game' })).toBeDisabled()
  await page.goto('./#/')
  await page.reload()
  await page.getByRole('link', { name: 'Choose the winner' }).click()
  await page.getByRole('button', { name: 'Ben', exact: true }).click()
  await page.getByRole('button', { name: 'Save and play again' }).click()
  await expect(page.getByRole('button', { name: 'Save game' })).toBeDisabled()
  await page.getByRole('button', { name: 'Change the name or players' }).click()
  await page.getByLabel('Name of the game').fill('Darts')
  await page.getByRole('button', { name: 'Cleo', exact: true }).click()
  await page.getByRole('button', { name: 'Done changing the game' }).click()
  await page.getByRole('button', { name: 'Anna', exact: true }).click()
  await page.getByRole('button', { name: 'Ben', exact: true }).click()
  await expectNoSidewaysScroll(page)
  await page.getByRole('button', { name: 'Save game' }).click()
  await expect(page.getByRole('heading', { name: 'Darts' })).toBeVisible()
  await expect(page.getByTestId('winner')).toHaveText('Anna and Ben share the win')
  await page.getByRole('link', { name: 'Edit game' }).click()
  await page.getByRole('button', { name: 'Ben', exact: true }).click()
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByTestId('winner')).toHaveText('Anna wins')
  await page.goto('./#/stats')
  await expect(page.getByRole('row', { name: /Cleo/ })).toContainText('0%')
  await expect(page.getByRole('columnheader', { name: 'Average' })).toHaveCount(0)
  await page.getByLabel('Name of the game').selectOption({ label: 'Darts' })
  await expect(page.getByRole('row', { name: /Cleo/ })).toHaveCount(0)
  await page.getByRole('link', { name: 'Anna' }).click()
  await expect(page.getByText('did not win, 3 players')).toBeVisible()
  await expect(page.getByText('Score over time')).toHaveCount(0)
  await page.goto('./#/settings')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export Winner results (CSV)' }).click()
  expect(await readFile((await (await download).path())!, 'utf8')).toContain('Darts,2,Anna,yes')
})

test('twenty players fit on the scorecards for any game', async ({ page }) => {
  test.setTimeout(60_000)
  const names = ['Maximiliana Konstantinou', ...Array.from({ length: 19 }, (_, i) => `Player ${i + 1}`)]
  await page.goto('./#/new')
  await page.getByRole('button', { name: 'Points', exact: true }).click()
  for (const name of names) await addPlayer(page, name)
  await expectNoSidewaysScroll(page)
  await page.getByRole('button', { name: 'Start game' }).click()
  await page.getByLabel('Maximiliana Konstantinou points in round 1', { exact: true }).fill('99999')
  await expectNoSidewaysScroll(page)
  await page.getByRole('button', { name: 'End game' }).click()
  await expect(page.getByTestId('winner')).toHaveText('Maximiliana Konstantinou wins')
  await expectNoSidewaysScroll(page)
  await page.getByRole('button', { name: 'Save game' }).click()
  await expect(page.getByRole('button', { name: 'Rematch' })).toBeVisible()
  await page.goto('./#/new')
  await page.getByRole('button', { name: /^Same as last time/ }).click()
  await page.getByRole('button', { name: 'Winner', exact: true }).click()
  await page.getByRole('button', { name: 'Start game' }).click()
  await page.getByRole('button', { name: 'Maximiliana Konstantinou' }).click()
  await expectNoSidewaysScroll(page)
  for (const path of ['', 'history', 'stats', 'settings']) {
    await page.goto(`./#/${path}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expectNoSidewaysScroll(page)
  }
})

async function startHot(page: Page, names: string[]) {
  await page.goto('./#/new')
  await page.getByRole('button', { name: 'Hot Streak', exact: true }).click()
  for (const name of names) await addPlayer(page, name)
}

/** Places bets in the order the screen asks for them. The next player opens by themselves. */
async function placeBets(page: Page, bets: [name: string, mascot: string, side: string, double?: string][]) {
  for (const [name, mascot, side, double] of bets) {
    await page.getByRole('group', { name: `${name}: Mascot` }).getByRole('button', { name: mascot }).click()
    await page.getByRole('group', { name: `${name}: Side bet` }).getByRole('button', { name: side, exact: true }).click()
    if (double) await page.getByRole('group', { name: `${name}: Pays double` }).getByRole('button', { name: double }).click()
  }
}

async function finishRace(page: Page, order: string[], side: string) {
  await page.getByRole('button', { name: 'Enter the result' }).click()
  await expect(page.getByRole('button', { name: /^(Save race|Finish game)/ })).toBeDisabled()
  for (const mascot of order) await page.getByRole('button', { name: `${mascot}, not placed` }).click()
  await page.getByRole('group', { name: 'Side bet came true?' }).getByRole('button', { name: side, exact: true }).click()
}

test('plays Hot Streak with shared pots and corrects it later', async ({ page }) => {
  await startHot(page, ['Anna', 'Ben', 'Cleo'])
  await page.getByRole('button', { name: 'Shared pots' }).click()
  await page.getByRole('button', { name: 'Start game' }).click()
  await expect(page.getByRole('button', { name: '3 players still to bet' })).toBeDisabled()
  await placeBets(page, [['Anna', 'Dangle', 'Yes'], ['Ben', 'Dangle', 'No']])
  await page.goto('./#/')
  await page.reload()
  await page.getByRole('link', { name: 'Resume Hot Streak' }).click()
  await expect(page.getByRole('button', { name: '1 player still to bet' })).toBeDisabled()
  await placeBets(page, [['Cleo', 'Hurley', 'Yes']])
  await finishRace(page, ['Dangle', 'Gobbler', 'Mum'], 'Yes')
  await expect(page.getByRole('button', { name: 'Hurley, 4th' })).toBeVisible()
  await expect(page.getByLabel('Anna money')).toHaveText('$18')
  await expect(page.getByLabel('Ben money')).toHaveText('$9')
  await expect(page.getByLabel('Cleo money')).toHaveText('$9')
  await page.getByRole('button', { name: 'Save race 1' }).click()

  await expect(page.getByRole('heading', { name: 'Race 2 of 3' })).toBeVisible()
  await placeBets(page, [['Anna', 'Mum', 'No'], ['Ben', 'Mum', 'No'], ['Cleo', 'Mum', 'No']])
  await finishRace(page, ['Hurley', 'Dangle', 'Gobbler'], 'Yes')
  await page.getByRole('button', { name: 'Save race 2' }).click()

  await placeBets(page, [
    ['Anna', 'Gobbler', 'No', 'Side bet: No'], ['Ben', 'Gobbler', 'No', 'Gobbler'], ['Cleo', 'Mum', 'No', 'Mum'],
  ])
  await finishRace(page, ['Gobbler', 'Hurley', 'Dangle'], 'Yes')
  await page.getByRole('button', { name: 'Finish game' }).click()
  await expect(page.getByTestId('winner')).toHaveText('Anna and Ben share the win')
  await expect(page.getByText('$27 each after three races.')).toBeVisible()

  await page.getByRole('button', { name: 'Edit races' }).click()
  await page.getByRole('button', { name: 'Race 2', exact: true }).click()
  await page.getByRole('button', { name: 'Bets', exact: true }).click()
  await page.getByRole('list', { name: 'Bets' }).getByRole('button', { name: 'Ben' }).click()
  await page.getByRole('group', { name: 'Ben: Mascot' }).getByRole('button', { name: 'Hurley' }).click()
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByTestId('winner')).toHaveText('Ben wins')
  await page.getByRole('button', { name: 'Save game' }).click()
  await expect(page.getByRole('button', { name: 'Rematch' })).toBeVisible()

  await page.getByRole('link', { name: 'Edit scores' }).click()
  await page.getByRole('button', { name: 'Gobbler, 1st' }).click()
  await expect(page.getByRole('button', { name: 'Save changes' })).toBeDisabled()
  await expect(page.getByText('Race 3 is missing a bet or a result.')).toBeVisible()
  await page.getByRole('button', { name: 'Mum, not placed' }).click()
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByTestId('winner')).toHaveText('Ben wins')

  await page.goto('./#/history')
  await page.reload()
  await page.getByRole('button', { name: 'Hot Streak', exact: true }).click()
  await expect(page.getByText('1 game', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: '6 bere', exact: true }).click()
  await expect(page.getByText('0 games')).toBeVisible()
  await page.goto('./#/stats')
  await expect(page.getByRole('row', { name: /Ben/ })).toContainText('100%')
  await page.getByRole('link', { name: 'Ben' }).click()
  await expect(page.getByText('Score over time')).toBeVisible()
  await page.goto('./#/settings')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export Hot Streak results (CSV)' }).click()
  expect(await readFile((await (await download).path())!, 'utf8')).toContain('Race 3 money')
})

test('plays Hot Streak with real tickets', async ({ page }) => {
  await startHot(page, ['Anna', 'Ben'])
  await page.getByRole('button', { name: 'Start game' }).click()
  // Two players take three tickets each.
  for (const [name, bets] of [['Anna', ['Dangle', 'Dangle', 'Side: No']], ['Ben', ['Hurley', 'Side: Yes', 'Mum']]] as const) {
    for (const [index, bet] of bets.entries()) {
      await page.getByRole('group', { name: `${name}: Ticket ${index + 1}` }).getByRole('button', { name: bet }).click()
    }
  }
  await finishRace(page, ['Dangle', 'Gobbler', 'Mum'], 'Yes')
  await expect(page.getByLabel('Anna money')).toHaveText('$10')
  await page.getByLabel('Anna ticket 1 pays $').fill('11')
  await page.getByLabel('Anna ticket 3 loses $').fill('4')
  await expect(page.getByLabel('Anna money')).toHaveText('$17')
  await expect(page.getByLabel(/Ben ticket 1/)).toHaveCount(0)
  await expectNoSidewaysScroll(page)
  await page.getByRole('button', { name: 'Back to bets' }).click()
  await page.getByRole('button', { name: 'Change players' }).click()
  await addPlayer(page, 'Cleo')
  await expect(page.getByRole('button', { name: '1 player still to bet' })).toBeDisabled()
  await page.goto('./#/')
  await page.getByRole('button', { name: 'Play Hot Streak again with Anna, Ben and Cleo' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Discard and start new' }).click()
  await expect(page.getByText('No bets yet')).toHaveCount(3)
})

test('twenty players fit on every Hot Streak screen', async ({ page }) => {
  test.setTimeout(60_000)
  const names = ['Maximiliana Konstantinou', 'Bartholomew the Builder', ...Array.from({ length: 18 }, (_, i) => `Player ${i + 1}`)]
  await startHot(page, names)
  await expect(page.getByRole('button', { name: 'Real tickets' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Shared pots' })).toHaveAttribute('aria-pressed', 'true')
  await expectNoSidewaysScroll(page)
  await page.getByRole('button', { name: 'Start game' }).click()
  for (const [index, name] of names.entries()) {
    await placeBets(page, [[name, index % 2 ? 'Mum' : 'Dangle', index % 3 ? 'Yes' : 'No']])
  }
  await expectNoSidewaysScroll(page)
  await finishRace(page, ['Dangle', 'Gobbler', 'Hurley'], 'Yes')
  await expect(page.getByLabel('Maximiliana Konstantinou money')).toHaveText('$1')
  await expectNoSidewaysScroll(page)
  await page.getByRole('button', { name: 'Save race 1' }).click()
  await expect(page.getByText('No bets yet')).toHaveCount(20)
  await page.getByRole('link', { name: 'Correct race 1' }).click()
  await expect(page.getByRole('heading', { name: 'Edit races' })).toBeVisible()
  await expectNoSidewaysScroll(page)
  for (const path of ['', 'new']) {
    await page.goto(`./#/${path}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expectNoSidewaysScroll(page)
  }
})

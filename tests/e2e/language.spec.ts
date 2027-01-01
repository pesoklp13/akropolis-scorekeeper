import { expect, test, type Page } from '@playwright/test'

async function expectNoSidewaysScroll(page: Page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBeLessThanOrEqual(0)
}

/** Goes to a game with two players and checks that its first screen fits. */
async function start(page: Page, game: string, button: string, isFirst = false) {
  await page.goto(`./#/new/${game}`)
  for (const name of ['Anna', 'Ben']) {
    if (isFirst) {
      await page.getByRole('button', { name: '+ Nový hráč' }).click()
      await page.getByLabel('Meno', { exact: true }).fill(name)
      await page.getByRole('button', { name: 'Pridať hráča' }).click()
    } else await page.getByRole('button', { name, exact: true }).click()
  }
  await expectNoSidewaysScroll(page)
  await page.getByRole('button', { name: button }).click()
}

test('changes the whole app and the names of games in Settings, and remembers it', async ({ page }) => {
  await page.goto('./#/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('link', { name: /Take 5/ }).first()).toBeVisible()
  await page.goto('./#/settings')
  await page.getByRole('group', { name: 'Language' }).getByText('Slovenčina').click()
  await expect(page.getByRole('heading', { name: 'Nastavenia' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'sk')
  await expectNoSidewaysScroll(page)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Jazyk' })).toBeVisible()
  await page.goto('./#/')
  await expect(page.getByRole('heading', { name: 'Čo si zahráme?' })).toBeVisible()
  await expect(page.getByRole('link', { name: /6 bere!/ }).first()).toBeVisible()
  await expect(page.getByText('Take 5')).toHaveCount(0)
  await page.getByLabel('Hľadať v hrách').fill('take 5')
  await expect(page.getByRole('list', { name: 'Nájdené hry' }).getByRole('listitem')).toHaveText([/6 bere!/])
  await page.goto('./#/settings')
  await page.getByRole('group', { name: 'Jazyk' }).getByText('English').click()
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
})

test.describe('on a Slovak device', () => {
  test.use({ locale: 'sk-SK' })

  test('starts in Slovak, and every game can be played and saved', async ({ page }) => {
    const done = async () => {
      await expect(page.getByTestId('winner')).toHaveText(/^Víťaz(i)?: /)
      await expectNoSidewaysScroll(page)
      await page.getByRole('button', { name: 'Uložiť hru' }).click()
      await expect(page.getByRole('button', { name: 'Odveta' })).toBeVisible()
      await expectNoSidewaysScroll(page)
    }
    await page.goto('./#/')
    await expect(page.getByRole('heading', { name: 'Čo si zahráme?' })).toBeVisible()

    await start(page, 'akropolis', 'Spočítať skóre', true)
    for (const name of ['Domy', 'Trhy', 'Kasárne', 'Chrámy', 'Záhrady', 'Kamene']) {
      await expect(page.getByRole('heading', { name })).toBeVisible()
      await expectNoSidewaysScroll(page)
      await page.getByRole('button', { name: 'Ďalej' }).click()
    }
    await done()

    await start(page, 'bere', 'Začať hru')
    await page.getByLabel('Anna: body, 1. kolo', { exact: true }).fill('12')
    await expectNoSidewaysScroll(page)
    await page.getByRole('button', { name: 'Uložiť 1. kolo' }).click()
    await page.getByRole('button', { name: 'Ukončiť hru' }).click()
    await done()

    await start(page, 'gaudi', 'Začať hru')
    await page.getByLabel('Anna Príroda', { exact: true }).fill('12')
    await expectNoSidewaysScroll(page)
    await page.getByRole('button', { name: 'Výsledky' }).click()
    await done()

    await start(page, 'rivers', 'Začať hru')
    await page.getByRole('button', { name: '+ Pridať dedinčana' }).click()
    await expectNoSidewaysScroll(page)
    await page.getByRole('button', { name: 'Všetkých 5 farieb', exact: true }).click()
    await page.getByRole('button', { name: /3 za všetkých 5 farieb/ }).click()
    await page.getByRole('button', { name: /^Pridať perlu: biela/ }).click()
    await expectNoSidewaysScroll(page)
    await page.getByRole('button', { name: 'Hotovo' }).click()
    await page.getByRole('button', { name: 'Ďalej: karty cieľov' }).click()
    await expectNoSidewaysScroll(page)
    await page.getByRole('button', { name: 'Výsledky' }).click()
    await done()

    await start(page, 'points', 'Začať hru')
    await page.getByLabel('Ben: body, 1. kolo', { exact: true }).fill('7')
    await expectNoSidewaysScroll(page)
    await page.getByRole('button', { name: 'Uložiť 1. kolo' }).click()
    await page.getByRole('button', { name: 'Ukončiť hru' }).click()
    await done()

    await start(page, 'winner', 'Začať hru')
    await page.getByRole('button', { name: 'Anna' }).click()
    await page.getByRole('button', { name: 'Uložiť hru' }).click()
    await expect(page.getByRole('button', { name: 'Odveta' })).toBeVisible()

    await start(page, 'hot', 'Začať hru')
    await expectNoSidewaysScroll(page)
    for (const path of ['', 'games', 'add', 'history', 'stats', 'stats/game/bere', 'players', 'settings', 'settings/top', 'privacy', 'terms', 'about', 'g/rivers', 'g/bere']) {
      await page.goto(`./#/${path}`)
      await expect(page.getByRole('heading').first()).toBeVisible()
      await expectNoSidewaysScroll(page)
    }
  })
})

import { expect, test, type Page } from '@playwright/test'

const providers = [{ id: 'google', name: 'Google' }]
const ana = { id: 'google:42', provider: 'google', name: 'Ana Kováčová', email: 'ana@example.com' }

/** Plays the sign-in server, which the test build doesn't have. */
async function serve(page: Page, account: typeof ana | null) {
  const server = { account }
  await page.route('**/api/auth/session', (route) => route.fulfill({ json: { providers, account: server.account } }))
  await page.route('**/api/auth/logout', (route) => {
    server.account = null
    return route.fulfill({ status: 204 })
  })
}

test('offers no sign-in where there is no server for it', async ({ page }) => {
  const asked = page.waitForResponse('**/api/auth/session')
  await page.goto('./#/settings')
  await asked
  await expect(page.getByRole('heading', { name: 'Language' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Account' })).toHaveCount(0)
})

test('offers Google, and says when signing in was cancelled', async ({ page }) => {
  await serve(page, null)
  await page.goto('./#/settings/sign-in/cancelled')
  await expect(page.getByRole('link', { name: 'Sign in with Google' })).toHaveAttribute('href', '/api/auth/login/google')
  await expect(page.getByRole('alert')).toHaveText('Signing in was cancelled.')
  await page.getByRole('link', { name: 'Back to Games' }).click()
  await expect(page.getByRole('heading', { name: 'Language' })).toHaveCount(0)
})

test('shows who is signed in, and signs out', async ({ page }) => {
  await serve(page, ana)
  await page.goto('./#/settings')
  await expect(page.getByText('Ana Kováčová')).toBeVisible()
  await expect(page.getByText('ana@example.com')).toBeVisible()
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBeLessThanOrEqual(0)
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('link', { name: 'Sign in with Google' })).toBeVisible()
  await expect(page.getByText('Ana Kováčová')).toHaveCount(0)
})

test('leaves the sign-in addresses to the server, also when the app is installed', async ({ page }) => {
  await page.goto('./#/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  expect(await page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true)
  const response = await page.goto('./api/auth/login/google')
  expect(response!.fromServiceWorker()).toBe(false)
})

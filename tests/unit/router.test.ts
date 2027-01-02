// @vitest-environment node
import { expect, it } from 'vitest'
import worker from '../../server'

const env = { APP_ORIGIN: 'https://scorecards.example' }
const send = (path: string) => worker.fetch(new Request(env.APP_ORIGIN + path), env)

it('serves the session endpoint before secrets are configured', async () => {
  const response = await send('/api/auth/session?check=1')
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({ providers: [], account: null })
})

it.each(['/api/games', '/api/authentication/session', '/api/', '/'])('rejects unknown path %s', async (path) => {
  const response = await send(path)
  expect(response.status).toBe(404)
  expect(response.headers.get('cache-control')).toBe('no-store')
  expect(await response.json()).toEqual({ error: 'not_found' })
})

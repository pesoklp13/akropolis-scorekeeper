// @vitest-environment node
import { exportJWK, generateKeyPair, SignJWT, type JWK } from 'jose'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { createHandler, type Env } from '../../server/auth'

const APP = 'https://scorecards.example'
const GOOGLE = 'https://accounts.google.com'
const env: Env = {
  APP_ORIGIN: APP,
  SESSION_SECRET: 'a long random text',
  GOOGLE_CLIENT_ID: 'client',
  GOOGLE_CLIENT_SECRET: 'secret',
}

type Keys = Awaited<ReturnType<typeof generateKeyPair>>
let keys: Keys
let stranger: Keys
let publicKey: JWK
beforeAll(async () => {
  keys = await generateKeyPair('RS256')
  stranger = await generateKeyPair('RS256')
  publicKey = { ...(await exportJWK(keys.publicKey)), kid: 'one', alg: 'RS256', use: 'sig' }
})

/** Plays Google: remembers what it was asked, and signs a token with the given claims. */
function fakeGoogle() {
  const google = {
    claims: {} as Record<string, unknown>,
    signedBy: keys,
    exchange: null as URLSearchParams | null,
    nonce: '',
    fetch: (async (input: string, init?: RequestInit) => {
      switch (String(input)) {
        case `${GOOGLE}/.well-known/openid-configuration`:
          return Response.json({
            issuer: GOOGLE,
            authorization_endpoint: `${GOOGLE}/o/oauth2/v2/auth`,
            token_endpoint: 'https://oauth2.googleapis.com/token',
            jwks_uri: 'https://www.googleapis.com/oauth2/v3/certs',
            id_token_signing_alg_values_supported: ['RS256'],
          })
        case 'https://www.googleapis.com/oauth2/v3/certs':
          return Response.json({ keys: [publicKey] })
        case 'https://oauth2.googleapis.com/token': {
          google.exchange = new URLSearchParams(String(init?.body))
          const token = await new SignJWT({
            iss: GOOGLE, aud: 'client', sub: '42', nonce: google.nonce,
            name: 'Ana Kováčová', email: 'ana@example.com', email_verified: true,
            ...google.claims,
          })
            .setProtectedHeader({ alg: 'RS256', kid: 'one' })
            .setIssuedAt()
            .setExpirationTime('1h')
            .sign(google.signedBy.privateKey)
          return Response.json({ access_token: 'x', token_type: 'Bearer', expires_in: 3600, id_token: token })
        }
      }
      throw new Error(`Unexpected request to ${input}`)
    }) as unknown as typeof fetch,
  }
  return google
}

const cookieOf = (response: Response, name: string) =>
  response.headers.getSetCookie().find((cookie) => cookie.startsWith(`${name}=`))?.split(';')[0]

function setup(settings = env) {
  const google = fakeGoogle()
  const handle = createHandler(google.fetch)
  const call = (path: string, init?: RequestInit) => handle(new Request(`${APP}${path}`, init), settings)
  const start = async () => {
    const response = await call('/api/auth/login/google')
    const sent = new URL(response.headers.get('location')!)
    google.nonce = sent.searchParams.get('nonce')!
    return { sent, state: sent.searchParams.get('state')!, cookie: cookieOf(response, '__Host-signin')! }
  }
  const finish = (query: string, cookie = '') => call(`/api/auth/callback/google?${query}`, { headers: { cookie } })
  return { google, call, start, finish }
}

describe('signing in', () => {
  it('sends people to Google and recognizes them when they come back', async () => {
    const { google, call, start, finish } = setup()
    const { sent, state, cookie } = await start()
    expect(sent.origin + sent.pathname).toBe(`${GOOGLE}/o/oauth2/v2/auth`)
    expect(Object.fromEntries(sent.searchParams)).toMatchObject({
      client_id: 'client',
      redirect_uri: `${APP}/api/auth/callback/google`,
      response_type: 'code',
      scope: 'openid profile email',
      code_challenge_method: 'S256',
    })

    const back = await finish(`code=abc&state=${state}`, cookie)
    expect(back.headers.get('location')).toBe(`${APP}/#/settings`)
    expect(Object.fromEntries(google.exchange!)).toMatchObject({ code: 'abc', client_secret: 'secret' })
    expect(google.exchange!.get('code_verifier')).toBeTruthy()
    const session = cookieOf(back, '__Host-session')!
    expect(session).not.toContain('ana')
    expect(back.headers.getSetCookie().every((one) => /Path=\/; Secure; HttpOnly; SameSite=Lax$/.test(one))).toBe(true)

    const response = await call('/api/auth/session', { headers: { cookie: `other=1; ${session}` } })
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(await response.json()).toEqual({
      providers: [{ id: 'google', name: 'Google' }],
      account: { id: 'google:42', provider: 'google', name: 'Ana Kováčová', email: 'ana@example.com' },
    })
  })

  it('leaves out an email that Google has not checked', async () => {
    const { google, call, start, finish } = setup()
    google.claims = { email_verified: false }
    const { state, cookie } = await start()
    const session = cookieOf(await finish(`code=abc&state=${state}`, cookie), '__Host-session')!
    const info = await (await call('/api/auth/session', { headers: { cookie: session } })).json()
    expect(info.account).toMatchObject({ id: 'google:42', email: null })
  })

  it('tells a cancelled sign-in from one that expired', async () => {
    const { start, finish } = setup()
    const { state, cookie } = await start()
    const cancelled = await finish(`error=access_denied&state=${state}`, cookie)
    expect(cancelled.headers.get('location')).toBe(`${APP}/#/settings/sign-in/cancelled`)
    const expired = await finish(`code=abc&state=${state}`)
    expect(expired.headers.get('location')).toBe(`${APP}/#/settings/sign-in/expired`)
  })

  it.each<[string, (google: ReturnType<typeof fakeGoogle>) => void]>([
    ['another app', (google) => (google.claims = { aud: 'someone-else' })],
    ['another issuer', (google) => (google.claims = { iss: 'https://evil.example' })],
    ['another sign-in', (google) => (google.nonce = 'replayed')],
    ['someone else’s key', (google) => (google.signedBy = stranger)],
  ])('refuses a token made for or by %s', async (_, tamper) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { google, start, finish } = setup()
    const { state, cookie } = await start()
    tamper(google)
    const back = await finish(`code=abc&state=${state}`, cookie)
    expect(back.headers.get('location')).toBe(`${APP}/#/settings/sign-in/failed`)
    expect(cookieOf(back, '__Host-session')).toBeUndefined()
    log.mockRestore()
  })

  it('refuses an answer that this browser did not ask for', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { google, start, finish } = setup()
    const { cookie } = await start()
    const back = await finish('code=abc&state=forged', cookie)
    expect(back.headers.get('location')).toBe(`${APP}/#/settings/sign-in/failed`)
    expect(google.exchange).toBeNull()
    log.mockRestore()
  })
})

describe('the session', () => {
  it('ignores cookies that are forged, or that belong to an unfinished sign-in', async () => {
    const { call, start } = setup()
    const { cookie } = await start()
    for (const forged of ['__Host-session=abc', cookie.replace('__Host-signin', '__Host-session')]) {
      expect((await (await call('/api/auth/session', { headers: { cookie: forged } })).json()).account).toBeNull()
    }
  })
  it('ends only when the app itself asks', async () => {
    const { call } = setup()
    const ask = (origin: string) => call('/api/auth/logout', { method: 'POST', headers: { origin } })
    expect((await ask('https://evil.example')).status).toBe(403)
    const response = await ask(APP)
    expect(response.status).toBe(204)
    expect(response.headers.get('set-cookie')).toMatch(/^__Host-session=; Max-Age=0/)
    expect((await call('/api/auth/logout')).status).toBe(405)
  })
  it('offers nothing until the provider is set up', async () => {
    const { call } = setup({ APP_ORIGIN: APP, GOOGLE_CLIENT_ID: 'client' })
    expect(await (await call('/api/auth/session')).json()).toEqual({ providers: [], account: null })
    expect((await call('/api/auth/login/google')).status).toBe(404)
  })
  it('knows no other addresses', async () => {
    const { call } = setup()
    for (const path of ['/api', '/api/auth', '/api/auth/login/other', '/api/auth/session/x', '/api/games']) {
      expect((await call(path)).status).toBe(404)
    }
  })
})

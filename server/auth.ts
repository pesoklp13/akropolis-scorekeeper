import * as oauth from 'oauth4webapi'
import type { Account, SessionInfo, SignInProblem } from '../src/domain/account'
import { clearCookie, FLOW, openCookie, sealCookie, SESSION } from './cookies'
import { PROVIDERS, type Provider } from './providers'

/** The settings of the Worker. `GOOGLE_CLIENT_ID` and the like are looked up by the id of the provider. */
export interface Env {
  /** Where the app is, such as `https://scorecards.soleware.eu`. */
  APP_ORIGIN: string
  /** Any long random text. Changing it signs everyone out. */
  SESSION_SECRET?: string
  [setting: string]: unknown
}

export const SESSION_SECONDS = 30 * 24 * 60 * 60
const FLOW_SECONDS = 10 * 60

const setting = (env: Env, name: string): string | null => {
  const value = env[name]
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null
}

function credentials(env: Env, provider: Provider) {
  const clientId = setting(env, `${provider.id.toUpperCase()}_CLIENT_ID`)
  const clientSecret = setting(env, `${provider.id.toUpperCase()}_CLIENT_SECRET`)
  const sessionSecret = setting(env, 'SESSION_SECRET')
  return clientId && clientSecret && sessionSecret ? { clientId, clientSecret, sessionSecret } : null
}

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

function redirect(to: string, cookies: string[] = []): Response {
  const headers = new Headers({ Location: to, 'Cache-Control': 'no-store' })
  for (const cookie of cookies) headers.append('Set-Cookie', cookie)
  return new Response(null, { status: 302, headers })
}

const text = (value: unknown): string | null => (typeof value === 'string' && value !== '' ? value.slice(0, 200) : null)

async function currentAccount(request: Request, env: Env): Promise<Account | null> {
  const secret = setting(env, 'SESSION_SECRET')
  const session = secret ? await openCookie(request, SESSION, secret) : null
  const id = text(session?.sub)
  const provider = text(session?.provider)
  return id && provider ? { id, provider, name: text(session?.name), email: text(session?.email) } : null
}

/** `fetcher` reaches the providers. Tests replace it. */
export function createHandler(fetcher: typeof fetch = (input, init) => fetch(input, init)) {
  const options = { [oauth.customFetch]: fetcher as never }
  /** Kept for as long as the Worker stays in memory. */
  const discovered = new Map<string, oauth.AuthorizationServer>()

  async function discover(provider: Provider): Promise<oauth.AuthorizationServer> {
    const known = discovered.get(provider.issuer)
    if (known) return known
    const issuer = new URL(provider.issuer)
    const server = await oauth.processDiscoveryResponse(issuer, await oauth.discoveryRequest(issuer, options))
    discovered.set(provider.issuer, server)
    return server
  }

  const callbackUrl = (env: Env, provider: Provider) => `${env.APP_ORIGIN}/api/auth/callback/${provider.id}`

  async function signIn(env: Env, provider: Provider): Promise<Response> {
    const keys = credentials(env, provider)!
    const server = await discover(provider)
    const verifier = oauth.generateRandomCodeVerifier()
    const state = oauth.generateRandomState()
    const nonce = oauth.generateRandomNonce()
    const url = new URL(server.authorization_endpoint!)
    url.search = new URLSearchParams({
      client_id: keys.clientId,
      redirect_uri: callbackUrl(env, provider),
      response_type: 'code',
      scope: 'openid profile email',
      code_challenge: await oauth.calculatePKCECodeChallenge(verifier),
      code_challenge_method: 'S256',
      state,
      nonce,
      // The phone goes around the table, so always ask whose account it is.
      prompt: 'select_account',
    }).toString()
    const flow = { provider: provider.id, verifier, state, nonce }
    return redirect(url.href, [await sealCookie(FLOW, flow, FLOW_SECONDS, keys.sessionSecret)])
  }

  /** Throws when anything about the answer of the provider is not as it should be. */
  async function finish(request: Request, env: Env, provider: Provider): Promise<string | SignInProblem> {
    const keys = credentials(env, provider)!
    const flow = await openCookie(request, FLOW, keys.sessionSecret)
    if (flow?.provider !== provider.id) return 'expired'
    const server = await discover(provider)
    const client: oauth.Client = { client_id: keys.clientId }
    let answer: URLSearchParams
    try {
      answer = oauth.validateAuthResponse(server, client, new URL(request.url), flow.state as string)
    } catch (error) {
      if (error instanceof oauth.AuthorizationResponseError && error.error === 'access_denied') return 'cancelled'
      throw error
    }
    const response = await oauth.authorizationCodeGrantRequest(
      server,
      client,
      oauth.ClientSecretPost(keys.clientSecret),
      answer,
      callbackUrl(env, provider),
      flow.verifier as string,
      options,
    )
    const tokens = await oauth.processAuthorizationCodeResponse(server, client, response, {
      expectedNonce: flow.nonce as string,
      requireIdToken: true,
    })
    await oauth.validateApplicationLevelSignature(server, response, options)
    const claims = oauth.getValidatedIdTokenClaims(tokens)!
    const session = {
      sub: `${provider.id}:${claims.sub}`,
      provider: provider.id,
      name: text(claims.name),
      // An address the provider has not checked could be anyone's.
      email: claims.email_verified === true ? text(claims.email) : null,
    }
    return sealCookie(SESSION, session, SESSION_SECONDS, keys.sessionSecret)
  }

  return async function handle(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const [, api, auth, action, id, ...rest] = url.pathname.split('/')
    if (api !== 'api' || auth !== 'auth' || rest.length > 0) return json({ error: 'not_found' }, 404)

    if (action === 'session' && id === undefined) {
      if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405)
      const info: SessionInfo = {
        providers: PROVIDERS.filter((provider) => credentials(env, provider)).map(({ id, name }) => ({ id, name })),
        account: await currentAccount(request, env),
      }
      return json(info)
    }

    if (action === 'logout' && id === undefined) {
      if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)
      // Other websites must not be able to sign people out.
      if (request.headers.get('origin') !== env.APP_ORIGIN) return json({ error: 'forbidden' }, 403)
      return new Response(null, {
        status: 204,
        headers: { 'Set-Cookie': clearCookie(SESSION), 'Cache-Control': 'no-store' },
      })
    }

    const provider = PROVIDERS.find((one) => one.id === id)
    if ((action !== 'login' && action !== 'callback') || !provider || !credentials(env, provider)) {
      return json({ error: 'not_found' }, 404)
    }
    if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405)
    // Secure cookies don't work without HTTPS, so start from the right address.
    if (action === 'login' && url.protocol === 'http:' && env.APP_ORIGIN.startsWith('https:')) {
      return redirect(`${env.APP_ORIGIN}${url.pathname}`)
    }

    const settings = `${env.APP_ORIGIN}/#/settings`
    try {
      if (action === 'login') return await signIn(env, provider)
      const result = await finish(request, env, provider)
      const done = result.startsWith(`${SESSION}=`)
      return redirect(done ? settings : `${settings}/sign-in/${result}`, [clearCookie(FLOW), ...(done ? [result] : [])])
    } catch (error) {
      // Says what went wrong, such as a wrong client secret, without anything about the person.
      const { name, code, error: reason } = error as { name?: string; code?: string; error?: string }
      console.error('Sign-in failed', { provider: provider.id, step: action, name, code, reason })
      return redirect(`${settings}/sign-in/failed`, [clearCookie(FLOW)])
    }
  }
}

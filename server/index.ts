import type { D1Database } from '@cloudflare/workers-types'
import type { Account } from '../src/domain/account'
import { migrate } from './migrations'
import { version } from './release.json'

export interface Env { DB: D1Database }

// A flag and not a shared promise, because a Worker request cannot wait for the database call of another one.
let migrated = false

const json = (body: unknown, status = 200, headers?: HeadersInit) => Response.json(body, { status, headers })

/** The signed-in person. The gateway removes this header from what browsers send, so it can be trusted. */
function accountOf(request: Request): Account | null {
  const header = request.headers.get('Soleware-Account')
  return header ? (JSON.parse(decodeURIComponent(header)) as Account) : null
}

/** When this account first saved something, or null if it has nothing here. */
async function showAccount(request: Request, env: Env): Promise<Response> {
  const account = accountOf(request)
  if (!account) return json({ error: 'sign_in_required' }, 401)
  const row = await env.DB.prepare('SELECT created_at FROM accounts WHERE id = ?').bind(account.id).first<{ created_at: number }>()
  return json({ id: account.id, createdAt: row ? new Date(row.created_at).toISOString() : null })
}

const ROUTES: Record<string, (request: Request, env: Env) => Response | Promise<Response>> = {
  '/api/health': () => json({ version }),
  '/api/account': showAccount,
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (!migrated) {
      try {
        await migrate(env.DB)
        migrated = true
      } catch (error) {
        console.error('Migration failed', error)
        return json({ error: 'migration_failed' }, 503)
      }
    }
    const { pathname } = new URL(request.url)
    if (!Object.hasOwn(ROUTES, pathname)) return json({ error: 'not_found' }, 404)
    if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405, { Allow: 'GET' })
    return ROUTES[pathname](request, env)
  },
}

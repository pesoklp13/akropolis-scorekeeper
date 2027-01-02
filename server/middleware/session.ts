import type { Account } from '../../src/domain/account'
import { openCookie, SESSION } from '../cookies'
import { setting, type Env } from '../env'

export const text = (value: unknown): string | null => (typeof value === 'string' && value !== '' ? value.slice(0, 200) : null)

export async function currentAccount(request: Request, env: Env): Promise<Account | null> {
  const secret = setting(env, 'SESSION_SECRET')
  const session = secret ? await openCookie(request, SESSION, secret) : null
  const id = text(session?.sub)
  const provider = text(session?.provider)
  return id && provider ? { id, provider, name: text(session?.name), email: text(session?.email) } : null
}

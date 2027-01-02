import { createHandler } from './auth'
import type { Env } from './env'

const auth = createHandler()

export async function route(request: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(request.url)
  if (pathname.startsWith('/api/auth/')) return auth(request, env)

  return Response.json({ error: 'not_found' }, { status: 404, headers: { 'Cache-Control': 'no-store' } })
}

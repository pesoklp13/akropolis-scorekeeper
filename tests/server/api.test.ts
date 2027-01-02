// @vitest-environment node
import type { D1Database } from '@cloudflare/workers-types'
import { convertV4MiniflareOptions, Miniflare } from 'miniflare'
import { build } from 'vite'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { migrate } from '../../server/migrations'
import { version } from '../../server/release.json'

// The released file itself, running in Cloudflare's own runtime with a real D1 database.
let code = ''
let worker: Miniflare | undefined

beforeAll(async () => {
  const output = await build({ configFile: 'vite.api.config.ts', logLevel: 'error', build: { write: false } })
  const files = (Array.isArray(output) ? output : [output]).flatMap((o) => ('output' in o ? o.output : []))
  expect(files.map((f) => f.fileName)).toEqual(['app.mjs'])
  const [app] = files
  if (app.type !== 'chunk') throw new Error('Expected code')
  expect([...app.imports, ...app.dynamicImports]).toEqual([])
  code = app.code
})

afterEach(async () => {
  await worker?.dispose()
  worker = undefined
})

async function start() {
  worker = new Miniflare(convertV4MiniflareOptions({
    modules: [{ type: 'ESModule', path: 'index.js', contents: code }],
    compatibilityDate: '2026-12-01',
    d1Databases: ['DB'],
  }))
  const db = (await worker.getD1Database('DB')) as unknown as D1Database
  const call = async (path: string, init: { method?: string; headers?: Record<string, string> } = {}) => {
    const response = await worker!.dispatchFetch(`https://scorecards.soleware.eu${path}`, init)
    return { status: response.status, body: await response.json() }
  }
  return { db, call }
}

const as = (id: string) => ({
  headers: { 'Soleware-Account': encodeURIComponent(JSON.stringify({ id, provider: 'google', name: 'Žofia', email: null })) },
})
const names = async (db: D1Database) =>
  (await db.prepare('SELECT name FROM migrations ORDER BY name').all<{ name: string }>()).results.map((r) => r.name)

describe('the API', () => {
  it('reports its version once the empty database is set up', async () => {
    const { db, call } = await start()
    expect(await call('/api/health')).toEqual({ status: 200, body: { version } })
    expect(await names(db)).toEqual(['0001_accounts'])
  })

  it('sets the database up once when the first requests come together', async () => {
    const { db, call } = await start()
    const answers = await Promise.all(Array.from({ length: 10 }, () => call('/api/health')))
    expect(answers.every((a) => a.status === 200)).toBe(true)
    expect(await names(db)).toEqual(['0001_accounts'])
  })

  it('answers 503 everywhere while a migration fails, and recovers', async () => {
    const { db, call } = await start()
    await db.prepare('CREATE TABLE accounts (other TEXT)').run()
    for (const path of ['/api/health', '/api/account', '/api/nothing']) expect((await call(path)).status).toBe(503)
    expect(await names(db)).toEqual([])
    await db.prepare('DROP TABLE accounts').run()
    expect((await call('/api/health')).status).toBe(200)
  })

  it('shows an account only to the person signed in to it, and saves nothing', async () => {
    const { db, call } = await start()
    expect(await call('/api/account')).toEqual({ status: 401, body: { error: 'sign_in_required' } })
    expect(await call('/api/account', as('google:1'))).toEqual({ status: 200, body: { id: 'google:1', createdAt: null } })
    expect(await db.prepare('SELECT COUNT(*) AS n FROM accounts').first('n')).toBe(0)

    await db.prepare('INSERT INTO accounts VALUES (?, ?)').bind('google:1', 0).run()
    expect((await call('/api/account', as('google:1'))).body).toEqual({ id: 'google:1', createdAt: '1970-01-01T00:00:00.000Z' })
    expect((await call('/api/account', as('google:2'))).body).toEqual({ id: 'google:2', createdAt: null })
  })

  it('refuses unknown addresses and methods', async () => {
    const { call } = await start()
    expect((await call('/api/nothing')).status).toBe(404)
    expect((await call('/api/constructor')).status).toBe(404)
    expect((await call('/api/health', { method: 'POST' })).status).toBe(405)
  })
})

describe('migrations', () => {
  const first = { name: '1', statements: ['CREATE TABLE a (x TEXT)'] }

  it('leaves nothing behind when one fails halfway, and keeps the ones before it', async () => {
    const { db } = await start()
    const broken = { name: '2', statements: ['CREATE TABLE b (x TEXT)', 'INSERT INTO missing VALUES (1)'] }
    await expect(migrate(db, [first, broken])).rejects.toThrow()
    expect(await names(db)).toEqual(['1'])
    await migrate(db, [first, { ...broken, statements: ['CREATE TABLE b (x TEXT)'] }])
    expect(await names(db)).toEqual(['1', '2'])
  })

  it('ignores migrations of a newer release after a rollback', async () => {
    const { db } = await start()
    await migrate(db, [first, { name: '2', statements: ['CREATE TABLE b (x TEXT)'] }])
    await migrate(db, [first])
    expect(await names(db)).toEqual(['1', '2'])
  })
})

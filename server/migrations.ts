import type { D1Database } from '@cloudflare/workers-types'

export interface Migration { name: string; statements: string[] }

/** Applied in this order. Never edit one that was released: add another that the previous release can live with. */
export const MIGRATIONS: Migration[] = [
  {
    name: '0001_accounts',
    // Everything that people save will belong to an account. Nothing writes here yet: the privacy page
    // promises that there is no list of accounts, so it has to change in the release that starts one.
    statements: ['CREATE TABLE accounts (id TEXT NOT NULL PRIMARY KEY, created_at INTEGER NOT NULL) STRICT'],
  },
]

const applied = async (db: D1Database) =>
  new Set((await db.prepare('SELECT name FROM migrations').all<{ name: string }>()).results.map((row) => row.name))

/** Brings the database up to date. Safe to run from several requests at once. */
export async function migrate(db: D1Database, migrations: Migration[] = MIGRATIONS): Promise<void> {
  await db.prepare('CREATE TABLE IF NOT EXISTS migrations (name TEXT NOT NULL PRIMARY KEY, applied_at INTEGER NOT NULL) STRICT').run()
  const done = await applied(db)
  for (const { name, statements } of migrations) {
    if (done.has(name)) continue
    try {
      // One transaction. Recording the name first makes a second attempt fail before it changes anything.
      await db.batch([
        db.prepare('INSERT INTO migrations (name, applied_at) VALUES (?, ?)').bind(name, Date.now()),
        ...statements.map((sql) => db.prepare(sql)),
      ])
    } catch (error) {
      if (!(await applied(db)).has(name)) throw error
    }
  }
}

import { drizzle } from 'drizzle-orm/node-postgres'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import * as schema from './schema.ts'

/** Any Postgres driver, so tests can run on an in-process database. */
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>

/** Call `db.$client.end()` when done. */
export function connect(url = process.env.DATABASE_URL) {
  if (!url) throw new Error('DATABASE_URL is not set. Copy .env.example to .env.')
  return drizzle(url, { schema })
}

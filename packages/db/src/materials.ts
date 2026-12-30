import { MATERIALS } from '@label-lens/composition'
import { sql } from 'drizzle-orm'
import type { Database } from './client.ts'
import { materials } from './schema.ts'

/** Copies the parser dictionary into the materials table. Safe to run repeatedly. */
export async function syncMaterials(db: Database): Promise<void> {
  await db
    .insert(materials)
    .values(Object.entries(MATERIALS).map(([slug, { family }]) => ({ slug, family })))
    .onConflictDoUpdate({ target: materials.slug, set: { family: sql`excluded.family` } })
}

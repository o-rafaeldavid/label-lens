import type { CompositionWarning } from '@label-lens/composition'
import { sql } from 'drizzle-orm'
import {
  boolean, index, integer, jsonb, numeric, pgEnum, pgTable, text, timestamp, unique,
} from 'drizzle-orm/pg-core'

export const partType = pgEnum('part_type', ['main', 'lining', 'filling', 'trim', 'other'])
export const materialFamily = pgEnum('material_family', ['natural', 'artificial', 'synthetic', 'other'])

const id = () => integer().primaryKey().generatedAlwaysAsIdentity()

export const brands = pgTable('brands', {
  id: id(),
  slug: text().notNull().unique(),
  name: text().notNull(),
})

export const products = pgTable(
  'products',
  {
    id: id(),
    brandId: integer('brand_id').notNull().references(() => brands.id),
    externalId: text('external_id').notNull(),
    name: text().notNull(),
    url: text().notNull(),
    category: text(),
    imageUrl: text('image_url'),
    /** Original text, kept so it can be parsed again without another crawl. */
    rawComposition: text('raw_composition'),
    /** Not empty means the stored composition may be incomplete. */
    compositionWarnings: jsonb('composition_warnings')
      .$type<CompositionWarning[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull(),
  },
  (t) => [unique().on(t.brandId, t.externalId)],
)

export const productParts = pgTable(
  'product_parts',
  {
    id: id(),
    productId: integer('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    type: partType().notNull(),
    /** Label as written by the brand, e.g. "Forro da manga". */
    label: text(),
  },
  (t) => [index().on(t.productId)],
)

/** Filled from the dictionary in @label-lens/composition by syncMaterials. */
export const materials = pgTable('materials', {
  id: id(),
  slug: text().notNull().unique(),
  family: materialFamily().notNull(),
})

export const partMaterials = pgTable(
  'part_materials',
  {
    id: id(),
    partId: integer('part_id').notNull().references(() => productParts.id, { onDelete: 'cascade' }),
    materialId: integer('material_id').notNull().references(() => materials.id),
    percentage: numeric({ precision: 5, scale: 2, mode: 'number' }).notNull(),
    isRecycled: boolean('is_recycled').notNull(),
  },
  (t) => [
    unique().on(t.partId, t.materialId, t.isRecycled),
    index().on(t.materialId, t.percentage),
  ],
)

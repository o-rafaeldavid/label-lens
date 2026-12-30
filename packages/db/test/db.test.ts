import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import { MATERIALS, parseComposition } from '@label-lens/composition'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'
import { saveProduct, schema, syncMaterials } from '../src/index.ts'

// PGlite is Postgres compiled to WebAssembly: real migrations, no server needed.
const client = new PGlite()
const db = drizzle(client, { schema })
let brandId: number

beforeAll(async () => {
  await migrate(db, { migrationsFolder: fileURLToPath(new URL('../migrations', import.meta.url)) })
  await syncMaterials(db)
})
beforeEach(async () => {
  await db.delete(schema.products)
  await db.delete(schema.brands)
  const [brand] = await db.insert(schema.brands).values({ slug: 'test', name: 'Test' }).returning()
  brandId = brand!.id
})
afterAll(() => client.close())

function save(rawComposition: string, name = 'Shirt') {
  return saveProduct(db, {
    brandId,
    externalId: 'sku-1',
    name,
    url: 'https://example.com/sku-1',
    category: null,
    imageUrl: null,
    rawComposition,
    composition: parseComposition(rawComposition),
  })
}

async function storedMaterials() {
  const { rows } = await client.query(`
    select p.type, p.label, m.slug, pm.percentage::float as percentage, pm.is_recycled
    from part_materials pm
    join product_parts p on p.id = pm.part_id
    join materials m on m.id = pm.material_id
    order by pm.id`)
  return rows
}

test('syncMaterials can run repeatedly', async () => {
  await syncMaterials(db)
  expect(await db.$count(schema.materials)).toBe(Object.keys(MATERIALS).length)
})

test('stores every part of the composition', async () => {
  await save('Exterior: 97,5% algodão, 2,5% poliéster reciclado. Forro: 100% poliéster')
  expect(await storedMaterials()).toEqual([
    { type: 'main', label: 'Exterior', slug: 'cotton', percentage: 97.5, is_recycled: false },
    { type: 'main', label: 'Exterior', slug: 'polyester', percentage: 2.5, is_recycled: true },
    { type: 'lining', label: 'Forro', slug: 'polyester', percentage: 100, is_recycled: false },
  ])
})

test('saving again updates the product and replaces its composition', async () => {
  const first = await save('100% cotton')
  const second = await save('100% linen', 'New name')
  expect(second).toBe(first)
  expect(await db.query.products.findMany()).toMatchObject([{ name: 'New name', rawComposition: '100% linen' }])
  expect(await storedMaterials()).toMatchObject([{ slug: 'linen' }])
})

test('stores warnings and clears them once the text parses cleanly', async () => {
  await save('90% cotton, 10% mystery')
  expect((await db.query.products.findFirst())?.compositionWarnings).toMatchObject([{ code: 'unknown-material' }])
  await save('100% cotton')
  expect((await db.query.products.findFirst())?.compositionWarnings).toEqual([])
})

test('a failed save leaves the previous data untouched', async () => {
  await save('100% cotton')
  const broken = { parts: [{ type: 'main' as const, label: null, materials: [{ material: 'cotton' as const, percentage: 99999, isRecycled: false }] }], warnings: [] }
  await expect(
    saveProduct(db, { brandId, externalId: 'sku-1', name: 'Broken', url: '', category: null, imageUrl: null, rawComposition: null, composition: broken }),
  ).rejects.toThrow()
  expect(await db.query.products.findFirst()).toMatchObject({ name: 'Shirt' })
  expect(await storedMaterials()).toMatchObject([{ slug: 'cotton', percentage: 100 }])
})

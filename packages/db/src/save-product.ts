import type { Composition } from '@label-lens/composition'
import { eq } from 'drizzle-orm'
import type { Database } from './client.ts'
import { materials, partMaterials, productParts, products } from './schema.ts'

export interface ProductInput {
  brandId: number
  externalId: string
  name: string
  url: string
  category: string | null
  imageUrl: string | null
  rawComposition: string | null
  composition: Composition
}

/** Creates or updates a product, replacing its composition. Returns the product id. */
export async function saveProduct(db: Database, input: ProductInput): Promise<number> {
  const { composition, brandId, externalId, ...details } = input
  const values = { ...details, compositionWarnings: composition.warnings, lastSeenAt: new Date() }

  return db.transaction(async (tx) => {
    const [product] = await tx
      .insert(products)
      .values({ brandId, externalId, ...values })
      .onConflictDoUpdate({ target: [products.brandId, products.externalId], set: values })
      .returning({ id: products.id })
    const productId = product!.id

    await tx.delete(productParts).where(eq(productParts.productId, productId))

    const rows = await tx.select({ id: materials.id, slug: materials.slug }).from(materials)
    const materialIds = new Map(rows.map((row) => [row.slug, row.id]))

    for (const { type, label, materials: entries } of composition.parts) {
      const [part] = await tx
        .insert(productParts)
        .values({ productId, type, label })
        .returning({ id: productParts.id })
      if (entries.length === 0) continue
      await tx.insert(partMaterials).values(
        entries.map(({ material, percentage, isRecycled }) => {
          const materialId = materialIds.get(material)
          if (!materialId) throw new Error(`Material "${material}" is not in the database. Run the migrate script.`)
          return { partId: part!.id, materialId, percentage, isRecycled }
        }),
      )
    }
    return productId
  })
}

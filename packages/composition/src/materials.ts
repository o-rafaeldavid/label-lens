import { normalize } from './normalize.ts'

/** "artificial" means regenerated from a natural polymer (viscose, lyocell...). */
export type MaterialFamily = 'natural' | 'artificial' | 'synthetic' | 'other'

interface Material {
  family: MaterialFamily
  aliases: { pt?: string[]; en?: string[]; es?: string[] }
}

export const MATERIALS = {
  cotton: { family: 'natural', aliases: { pt: ['algodão'], en: ['cotton'], es: ['algodón'] } },
  linen: { family: 'natural', aliases: { pt: ['linho'], en: ['linen', 'flax'], es: ['lino'] } },
  hemp: { family: 'natural', aliases: { pt: ['cânhamo'], en: ['hemp'], es: ['cáñamo'] } },
  jute: { family: 'natural', aliases: { pt: ['juta'], en: ['jute'], es: ['yute'] } },
  ramie: { family: 'natural', aliases: { pt: ['rami'], en: ['ramie'], es: ['ramio'] } },
  wool: {
    family: 'natural',
    aliases: {
      pt: ['lã', 'lã merino', 'lã virgem'],
      en: ['wool', 'merino wool', 'virgin wool'],
      es: ['lana', 'lana merino', 'lana virgen'],
    },
  },
  cashmere: { family: 'natural', aliases: { pt: ['caxemira'], en: ['cashmere'], es: ['cachemir', 'cachemira'] } },
  mohair: { family: 'natural', aliases: { en: ['mohair'] } },
  alpaca: { family: 'natural', aliases: { en: ['alpaca'] } },
  silk: { family: 'natural', aliases: { pt: ['seda'], en: ['silk'], es: ['seda'] } },
  down: { family: 'natural', aliases: { pt: ['penugem'], en: ['down'], es: ['plumón'] } },
  feather: { family: 'natural', aliases: { pt: ['penas'], en: ['feather', 'feathers'], es: ['plumas'] } },
  leather: { family: 'natural', aliases: { pt: ['couro'], en: ['leather'], es: ['cuero'] } },

  viscose: { family: 'artificial', aliases: { pt: ['viscose'], en: ['viscose', 'rayon'], es: ['viscosa'] } },
  modal: { family: 'artificial', aliases: { en: ['modal'] } },
  // Plain "Tencel" is left out on purpose: the brand covers both lyocell and modal.
  lyocell: { family: 'artificial', aliases: { pt: ['liocel'], en: ['lyocell', 'tencel lyocell'] } },
  cupro: { family: 'artificial', aliases: { en: ['cupro'] } },
  acetate: { family: 'artificial', aliases: { pt: ['acetato'], en: ['acetate'], es: ['acetato'] } },

  polyester: { family: 'synthetic', aliases: { pt: ['poliéster'], en: ['polyester'], es: ['poliéster'] } },
  polyamide: {
    family: 'synthetic',
    aliases: { pt: ['poliamida'], en: ['polyamide', 'nylon'], es: ['poliamida', 'nailon'] },
  },
  elastane: {
    family: 'synthetic',
    aliases: { pt: ['elastano'], en: ['elastane', 'spandex', 'lycra'], es: ['elastano'] },
  },
  acrylic: { family: 'synthetic', aliases: { pt: ['acrílico'], en: ['acrylic'], es: ['acrílico'] } },
  modacrylic: { family: 'synthetic', aliases: { pt: ['modacrílico'], en: ['modacrylic'], es: ['modacrílico'] } },
  polyurethane: { family: 'synthetic', aliases: { pt: ['poliuretano'], en: ['polyurethane'], es: ['poliuretano'] } },
  polypropylene: { family: 'synthetic', aliases: { pt: ['polipropileno'], en: ['polypropylene'], es: ['polipropileno'] } },
  polyethylene: { family: 'synthetic', aliases: { pt: ['polietileno'], en: ['polyethylene'], es: ['polietileno'] } },

  'metallised-fibre': {
    family: 'other',
    aliases: {
      pt: ['fibra metalizada', 'fibras metalizadas', 'fibra metálica', 'fibras metálicas'],
      en: ['metallised fibre', 'metallised fibres', 'metallic fibre', 'metallic fibres', 'metallic fiber', 'metallic fibers'],
      es: ['fibra metalizada', 'fibras metalizadas'],
    },
  },
  other: {
    family: 'other',
    aliases: {
      pt: ['outras fibras'],
      en: ['other fibres', 'other fibers'],
      es: ['otras fibras'],
    },
  },
} satisfies Record<string, Material>

export type MaterialSlug = keyof typeof MATERIALS

const SLUG_BY_ALIAS = new Map<string, MaterialSlug>()
for (const [slug, { aliases }] of Object.entries(MATERIALS)) {
  for (const alias of Object.values(aliases).flat()) {
    const key = normalize(alias)
    const existing = SLUG_BY_ALIAS.get(key)
    if (existing && existing !== slug) {
      throw new Error(`Alias "${alias}" maps to both ${existing} and ${slug}`)
    }
    SLUG_BY_ALIAS.set(key, slug as MaterialSlug)
  }
}

const RECYCLED = /^(recycled|reciclad[oa]s?)$/
const IGNORED = /^(organic|organic[oa]|biologic[oa]|ecologic[oa]|and|e|y)$/

/**
 * Requires an exact alias once qualifiers are removed. Matching on "contains"
 * would silently turn "imitation leather" into leather.
 */
export function matchMaterial(text: string): { material: MaterialSlug; isRecycled: boolean } | null {
  const words = normalize(text).split(' ')
  const name = words.filter((word) => !RECYCLED.test(word) && !IGNORED.test(word)).join(' ')
  const material = SLUG_BY_ALIAS.get(name)
  return material ? { material, isRecycled: words.some((word) => RECYCLED.test(word)) } : null
}
